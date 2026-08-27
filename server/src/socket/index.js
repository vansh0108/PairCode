import prisma from "../lib/prisma.js";
import { isAdminEmail } from "../lib/auth.js";
import { calculateEloResult } from "../lib/elo.js";
import { runCode } from "../lib/judge0.js";
import { rankedRoomConfigs } from "../routes/matchmaking.routes.js";
import {
  LANGUAGE_OPTIONS,
  MARKS_PER_TEST,
  getDefaultQuestion,
  getQuestionById,
  getQuestionList,
  serializeQuestion
} from "../lib/questions.js";

const rooms = {};
const socketRoomMap = {};
const PRACTICE_DUEL_DURATION = 600;
const RANKED_DUEL_DURATION = 600;
const MAX_CHAT_HISTORY = 100;

function normalizeEmail(value) {
  return String(value ?? "").trim().toLowerCase();
}

function normalizeOutput(value) {
  return (value ?? "").replace(/\r\n/g, "\n").trim();
}

function normalizeChatMessage(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

function getPartnerRole(role) {
  return role === "A" ? "B" : "A";
}

function createLanguageState() {
  return {
    A: "cpp",
    B: "cpp"
  };
}

function createEditState() {
  return {
    access: {
      A: false,
      B: false
    },
    pendingRequests: {
      A: false,
      B: false
    }
  };
}

function createCodeState(question) {
  return {
    A: {
      cpp: question.starterCode.cpp,
      java: question.starterCode.java
    },
    B: {
      cpp: question.starterCode.cpp,
      java: question.starterCode.java
    }
  };
}

function createRoomState(roomId) {
  const rankedConfig = rankedRoomConfigs.get(roomId);
  const defaultQuestion = rankedConfig?.questionId ? getQuestionById(rankedConfig.questionId) : getDefaultQuestion();

  return {
    ranked: Boolean(rankedConfig?.ranked),
    users: [],
    roles: {},
    ownerPlayerId: null,
    questionId: defaultQuestion.id,
    players: {
      A: null,
      B: null
    },
    languages: createLanguageState(),
    code: createCodeState(defaultQuestion),
    submissions: {
      A: null,
      B: null
    },
    timer: {
      isRunning: false,
      startTime: null,
      duration: rankedConfig?.duration ?? PRACTICE_DUEL_DURATION,
      timeoutId: null
    },
    edit: createEditState(),
    messages: [],
    awaitingTeardown: false,
    winner: null,
    ratingChanges: null
  };
}

function getOrCreateRoom(roomId) {
  if (!rooms[roomId]) {
    rooms[roomId] = createRoomState(roomId);
  }

  return rooms[roomId];
}

function findRoleForPlayer(room, playerId) {
  if (room.players.A?.id === playerId) {
    return "A";
  }

  if (room.players.B?.id === playerId) {
    return "B";
  }

  return null;
}

function getRoleForPlayer(room, playerId) {
  const existingRole = findRoleForPlayer(room, playerId);

  if (existingRole) {
    return existingRole;
  }

  if (room.ownerPlayerId === playerId && !room.players.A) {
    return "A";
  }

  if (!room.players.A) {
    return "A";
  }

  if (!room.players.B) {
    return "B";
  }

  return null;
}

function getSelectedQuestion(room) {
  return getQuestionById(room.questionId);
}

function getTimerPayload(room) {
  const { timer } = room;

  if (!timer.isRunning || !timer.startTime) {
    return null;
  }

  const serverNow = Date.now();
  const endTime = timer.startTime + timer.duration * 1000;

  if (serverNow >= endTime) {
    timer.isRunning = false;
    timer.startTime = null;
    timer.duration = 0;
    timer.timeoutId = null;
    return null;
  }

  return {
    isRunning: true,
    startTime: timer.startTime,
    duration: timer.duration,
    serverNow
  };
}

function emitTimerSync(socket, roomId, room) {
  const timerPayload = getTimerPayload(room);

  if (!timerPayload) {
    return;
  }

  socket.emit("sync_timer", {
    roomId,
    ...timerPayload
  });
}

function emitRoomError(socket, roomId, message) {
  socket.emit("room_error", {
    roomId,
    message
  });
}

async function findPlayerByEmail(email) {
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail) {
    return null;
  }

  return prisma.user.findUnique({
    where: { email: normalizedEmail }
  });
}

function getSocketRole(room, socket) {
  return room?.roles?.[socket.id] ?? null;
}

function isMatchComplete(room) {
  return Boolean(room && room.winner !== null);
}

function isRankedComplete(room) {
  return Boolean(room?.ranked && isMatchComplete(room));
}

function clearDuelExpiry(room) {
  if (room?.timer?.timeoutId) {
    clearTimeout(room.timer.timeoutId);
    room.timer.timeoutId = null;
  }
}

function resetRoomForQuestion(room, question) {
  clearDuelExpiry(room);
  room.questionId = question.id;
  room.languages = createLanguageState();
  room.code = createCodeState(question);
  room.submissions = {
    A: null,
    B: null
  };
  room.timer.isRunning = false;
  room.timer.startTime = null;
  room.timer.duration = room.ranked ? RANKED_DUEL_DURATION : PRACTICE_DUEL_DURATION;
  room.edit = createEditState();
  room.awaitingTeardown = false;
  room.winner = null;
  room.ratingChanges = null;
}

function resetDuelState(room) {
  clearDuelExpiry(room);
  room.submissions = {
    A: null,
    B: null
  };
  room.edit = createEditState();
  room.awaitingTeardown = false;
  room.winner = null;
  room.ratingChanges = null;
}

function pauseTimer(room) {
  clearDuelExpiry(room);
  if (room.timer.isRunning && room.timer.startTime) {
    const remainingSeconds = Math.max(
      0,
      Math.ceil((room.timer.startTime + room.timer.duration * 1000 - Date.now()) / 1000)
    );

    room.timer.isRunning = false;
    room.timer.startTime = null;
    room.timer.duration = remainingSeconds;
    return remainingSeconds;
  }

  return room.timer.duration;
}

function getRoleAssignedPayload(roomId, room, socketId) {
  const role = room.roles[socketId];
  const partnerRole = getPartnerRole(role);
  const code = {
    [role]: room.code[role],
    [partnerRole]: {}
  };
  const languages = {
    [role]: room.languages[role],
    [partnerRole]: "cpp"
  };

  return {
    roomId,
    role,
    isOwner: room.ownerPlayerId === room.players[role]?.id,
    canEditPartnerCode: false,
    totalUsers: room.users.length,
    languages,
    code,
    submissions: room.submissions,
    ratingChanges: room.ratingChanges,
    winner: room.winner,
    ranked: room.ranked,
    selectedQuestion: serializeQuestion(getSelectedQuestion(room)),
    questionList: getQuestionList(),
    players: room.players,
    messages: room.messages
  };
}

function getEditorAccess(room, actorRole, targetRole) {
  if (!room.timer.isRunning || room.awaitingTeardown) {
    return false;
  }

  return actorRole === targetRole;
}

function determineWinner(submissionA, submissionB) {
  if (submissionA.score > submissionB.score) {
    return "A";
  }

  if (submissionB.score > submissionA.score) {
    return "B";
  }

  if (submissionA.submittedAt < submissionB.submittedAt) {
    return "A";
  }

  if (submissionB.submittedAt < submissionA.submittedAt) {
    return "B";
  }

  if (submissionA.execTime < submissionB.execTime) {
    return "A";
  }

  if (submissionB.execTime < submissionA.execTime) {
    return "B";
  }

  return "none";
}

function determineWinnerOnTimerExpiry(room) {
  const submittedA = Boolean(room.submissions.A && !room.submissions.A.timedOut);
  const submittedB = Boolean(room.submissions.B && !room.submissions.B.timedOut);

  if (submittedA && !submittedB) {
    return "A";
  }

  if (submittedB && !submittedA) {
    return "B";
  }

  if (!submittedA && !submittedB) {
    return "none";
  }

  return determineWinner(room.submissions.A, room.submissions.B);
}

function buildTimedOutSubmission() {
  return {
    correct: false,
    passedCount: 0,
    visiblePassedCount: 0,
    hiddenPassedCount: 0,
    totalVisibleTests: 0,
    totalHiddenTests: 0,
    totalTests: 0,
    score: 0,
    execTime: 0,
    submittedAt: Date.now(),
    languageKey: "",
    timedOut: true,
    status: {
      description: "Timed out"
    },
    results: [],
    message: "No submission before timer expired."
  };
}

function fillTimedOutSubmissions(room) {
  if (!room.submissions.A) {
    room.submissions.A = buildTimedOutSubmission();
  }

  if (!room.submissions.B) {
    room.submissions.B = buildTimedOutSubmission();
  }
}

function scheduleDuelExpiry(io, roomId, room) {
  clearDuelExpiry(room);

  room.timer.timeoutId = setTimeout(() => {
    finalizeDuel(io, roomId, room, { expired: true }).catch((error) => {
      console.error("Failed to finalize expired duel", error);
    });
  }, Math.max(0, room.timer.duration * 1000));
}

async function saveQuestionProgress(room, role, submission, transaction = prisma) {
  const player = room.players[role];

  if (!player || submission?.timedOut) {
    return null;
  }

  const existingProgress = await transaction.userQuestionScore.findUnique({
    where: {
      userId_questionId: {
        userId: player.id,
        questionId: room.questionId
      }
    }
  });

  const previousScore = existingProgress?.score ?? 0;
  const nextStoredScore = Math.max(previousScore, submission.score);

  if (existingProgress) {
    return transaction.userQuestionScore.update({
      where: {
        userId_questionId: {
          userId: player.id,
          questionId: room.questionId
        }
      },
      data: {
        score: nextStoredScore
      }
    });
  }

  return transaction.userQuestionScore.create({
    data: {
      userId: player.id,
      questionId: room.questionId,
      score: nextStoredScore
    }
  });
}

async function persistMatchResult(room) {
  const playerA = room.players.A;
  const playerB = room.players.B;

  if (!playerA || !playerB || !room.submissions.A || !room.submissions.B) {
    return null;
  }

  const result = await prisma.$transaction(async (transaction) => {
    await saveQuestionProgress(room, "A", room.submissions.A, transaction);
    await saveQuestionProgress(room, "B", room.submissions.B, transaction);

    const freshPlayerA = await transaction.user.findUnique({ where: { id: playerA.id } });
    const freshPlayerB = await transaction.user.findUnique({ where: { id: playerB.id } });

    const playerAScore = room.winner === "A" ? 1 : room.winner === "none" ? 0.5 : 0;
    const eloResult = room.ranked
      ? calculateEloResult(freshPlayerA.rating, freshPlayerB.rating, playerAScore)
      : {
          playerARatingBefore: freshPlayerA.rating,
          playerBRatingBefore: freshPlayerB.rating,
          playerARatingAfter: freshPlayerA.rating,
          playerBRatingAfter: freshPlayerB.rating,
          ratingChangeA: 0,
          ratingChangeB: 0
        };

    await transaction.match.create({
      data: {
        questionId: room.questionId,
        playerAId: playerA.id,
        playerBId: playerB.id,
        playerAScore: room.submissions.A.score,
        playerBScore: room.submissions.B.score,
        ranked: room.ranked,
        playerARatingBefore: eloResult.playerARatingBefore,
        playerBRatingBefore: eloResult.playerBRatingBefore,
        playerARatingAfter: eloResult.playerARatingAfter,
        playerBRatingAfter: eloResult.playerBRatingAfter,
        ratingChangeA: eloResult.ratingChangeA,
        ratingChangeB: eloResult.ratingChangeB,
        winner: room.winner
      }
    });

    const updatedPlayerA = room.ranked
      ? await transaction.user.update({
          where: { id: playerA.id },
          data: {
            rating: eloResult.playerARatingAfter,
            rankedMatches: { increment: 1 },
            wins: { increment: room.winner === "A" ? 1 : 0 },
            losses: { increment: room.winner === "B" ? 1 : 0 },
            draws: { increment: room.winner === "none" ? 1 : 0 }
          }
        })
      : freshPlayerA;
    const updatedPlayerB = room.ranked
      ? await transaction.user.update({
          where: { id: playerB.id },
          data: {
            rating: eloResult.playerBRatingAfter,
            rankedMatches: { increment: 1 },
            wins: { increment: room.winner === "B" ? 1 : 0 },
            losses: { increment: room.winner === "A" ? 1 : 0 },
            draws: { increment: room.winner === "none" ? 1 : 0 }
          }
        })
      : freshPlayerB;

    return {
      players: {
        A: updatedPlayerA,
        B: updatedPlayerB
      },
      ratings: {
        A: {
          before: eloResult.playerARatingBefore,
          after: eloResult.playerARatingAfter,
          change: eloResult.ratingChangeA
        },
        B: {
          before: eloResult.playerBRatingBefore,
          after: eloResult.playerBRatingAfter,
          change: eloResult.ratingChangeB
        }
      }
    };
  });

  room.players.A = {
    id: result.players.A.id,
    name: result.players.A.name,
    email: result.players.A.email,
    rating: result.players.A.rating
  };
  room.players.B = {
    id: result.players.B.id,
    name: result.players.B.name,
    email: result.players.B.email,
    rating: result.players.B.rating
  };

  return {
    players: room.players,
    ratings: result.ratings
  };
}

function emitToRole(room, io, targetRole, eventName, payload) {
  Object.entries(room.roles).forEach(([socketId, role]) => {
    if (role === targetRole) {
      io.to(socketId).emit(eventName, payload);
    }
  });
}

function createChatMessage(room, role, text) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    role,
    senderName: room.players[role]?.name || room.players[role]?.email || "Unknown",
    text,
    createdAt: new Date().toISOString()
  };
}

function removeSocketFromRoom(io, socket) {
  const roomId = socketRoomMap[socket.id];

  if (!roomId) {
    return;
  }

  const room = rooms[roomId];
  delete socketRoomMap[socket.id];

  if (!room) {
    return;
  }

  const role = room.roles[socket.id];

  room.users = room.users.filter((userId) => userId !== socket.id);
  delete room.roles[socket.id];

  if (role) {
    room.players[role] = null;
    room.edit.access[role] = false;
    room.edit.pendingRequests[role] = false;
  }

  socket.leave(roomId);

  if (room.users.length === 0) {
    clearDuelExpiry(room);
    delete rooms[roomId];
    rankedRoomConfigs.delete(roomId);
    return;
  }

  if (isMatchComplete(room)) {
    io.to(roomId).emit("user_left", {
      roomId,
      totalUsers: room.users.length,
      players: room.players
    });
    return;
  }

  const pausedTimeLeft = pauseTimer(room);
  room.edit = createEditState();
  room.awaitingTeardown = true;

  io.to(roomId).emit("user_left", {
    roomId,
    totalUsers: room.users.length,
    players: room.players
  });

  io.to(roomId).emit("partner_left_room", {
    roomId,
    totalUsers: room.users.length,
    timeLeft: pausedTimeLeft,
    message: "Room not full. Your partner left and the duel timer has been paused. Leave this room to delete it.",
    players: room.players
  });
}

async function handleJoinRoom(io, socket, payload) {
  const roomId = payload?.roomId?.trim();
  const playerEmail = normalizeEmail(payload?.playerEmail ?? "");

  if (!roomId || !playerEmail) {
    return;
  }

  const currentRoomId = socketRoomMap[socket.id];

  if (currentRoomId && currentRoomId !== roomId) {
    removeSocketFromRoom(io, socket);
  }

  const room = getOrCreateRoom(roomId);

  if (room.awaitingTeardown) {
    emitRoomError(socket, roomId, "This room is closing because a player left. Create a new room instead.");
    return;
  }

  const player = await findPlayerByEmail(playerEmail);

  if (!player) {
    emitRoomError(socket, roomId, "Sign in again before joining a room.");
    return;
  }

  if (isAdminEmail(player.email)) {
    emitRoomError(socket, roomId, "Admin account cannot join coding rooms.");
    return;
  }

  const role = getRoleForPlayer(room, player.id);

  if (!role) {
    socket.emit("room_full", {
      roomId,
      totalUsers: room.users.length
    });
    return;
  }

  if (room.ownerPlayerId === null) {
    room.ownerPlayerId = player.id;
  }

  room.users = room.users.filter((userId) => userId !== socket.id);
  room.users.push(socket.id);
  room.roles[socket.id] = role;
  room.players[role] = {
    id: player.id,
    name: player.name,
    email: player.email,
    rating: player.rating
  };
  socketRoomMap[socket.id] = roomId;
  socket.join(roomId);

  socket.emit("role_assigned", getRoleAssignedPayload(roomId, room, socket.id));
  emitTimerSync(socket, roomId, room);

  io.to(roomId).emit("user_joined", {
    roomId,
    totalUsers: room.users.length,
    players: room.players
  });
}

function handleSelectQuestion(io, socket, payload) {
  const roomId = payload?.roomId?.trim();
  const questionId = payload?.questionId;

  if (!roomId || !questionId) {
    return;
  }

  const room = rooms[roomId];

  if (!room) {
    return;
  }

  if (room.ranked) {
    emitRoomError(socket, roomId, "Ranked match questions are selected automatically.");
    return;
  }

  const role = getSocketRole(room, socket);
  const player = role ? room.players[role] : null;

  if (!player || player.id !== room.ownerPlayerId) {
    emitRoomError(socket, roomId, "Only the room creator can change the question.");
    return;
  }

  if (room.timer.isRunning) {
    emitRoomError(socket, roomId, "Finish the active duel before switching questions.");
    return;
  }

  if (room.awaitingTeardown) {
    emitRoomError(socket, roomId, "This room is closing because a player left.");
    return;
  }

  const question = getQuestionById(questionId);
  resetRoomForQuestion(room, question);

  Object.entries(room.roles).forEach(([socketId, assignedRole]) => {
    const partnerRole = getPartnerRole(assignedRole);

    io.to(socketId).emit("question_selected", {
      roomId,
      selectedQuestion: serializeQuestion(question),
      questionList: getQuestionList(),
      languages: {
        [assignedRole]: room.languages[assignedRole],
        [partnerRole]: "cpp"
      },
      code: {
        [assignedRole]: room.code[assignedRole],
        [partnerRole]: {}
      },
      submissions: room.submissions,
      winner: room.winner,
      canEditPartnerCode: false
    });
  });
}

function handleLanguageChange(io, socket, payload) {
  const roomId = payload?.roomId?.trim();
  const languageKey = payload?.languageKey;

  if (!roomId || !LANGUAGE_OPTIONS[languageKey]) {
    return;
  }

  const room = rooms[roomId];

  if (!room) {
    return;
  }

  const role = getSocketRole(room, socket);

  if (!role) {
    return;
  }

  if (isMatchComplete(room)) {
    return;
  }

  const question = getSelectedQuestion(room);
  room.languages[role] = languageKey;
  room.code[role][languageKey] = room.code[role][languageKey] || question.starterCode[languageKey];

  socket.emit("language_changed", {
    roomId,
    role,
    languageKey,
    code: room.code[role][languageKey]
  });
}

function handleRequestPartnerEdit(io, socket, payload) {
  const roomId = payload?.roomId?.trim();
  const room = rooms[roomId];

  if (!room) {
    return;
  }

  const requesterRole = getSocketRole(room, socket);

  if (!requesterRole) {
    return;
  }

  emitRoomError(socket, roomId, "Partner editing is disabled for this match.");
}

function handleRespondPartnerEdit(io, socket, payload) {
  const roomId = payload?.roomId?.trim();
  const approved = Boolean(payload?.approved);
  const room = rooms[roomId];

  if (!room) {
    return;
  }

  const responderRole = getSocketRole(room, socket);

  if (!responderRole) {
    return;
  }

  socket.emit("partner_edit_permission_changed", {
    roomId,
    requesterRole: getPartnerRole(responderRole),
    approved: false,
    access: {
      A: false,
      B: false
    }
  });
}

function handleCodeChange(io, socket, payload) {
  const roomId = payload?.roomId?.trim();
  const targetRole = payload?.targetRole;
  const languageKey = payload?.languageKey;
  const code = typeof payload?.code === "string" ? payload.code : "";

  if (!roomId || !["A", "B"].includes(targetRole) || !LANGUAGE_OPTIONS[languageKey]) {
    return;
  }

  const room = rooms[roomId];

  if (!room) {
    return;
  }

  const actorRole = getSocketRole(room, socket);

  if (!actorRole) {
    return;
  }

  if (isMatchComplete(room)) {
    return;
  }

  if (targetRole !== actorRole) {
    return;
  }

  if (!getEditorAccess(room, actorRole, targetRole)) {
    return;
  }

  room.code[targetRole][languageKey] = code;

  socket.emit("code_update", {
    roomId,
    targetRole,
    editorRole: actorRole,
    languageKey,
    code
  });
}

function handleSendChatMessage(io, socket, payload) {
  const roomId = payload?.roomId?.trim();
  const messageText = normalizeChatMessage(payload?.message);

  if (!roomId || !messageText) {
    return;
  }

  const room = rooms[roomId];

  if (!room || room.awaitingTeardown || isMatchComplete(room)) {
    return;
  }

  const role = getSocketRole(room, socket);

  if (!role) {
    return;
  }

  const message = createChatMessage(room, role, messageText);
  room.messages.push(message);

  if (room.messages.length > MAX_CHAT_HISTORY) {
    room.messages = room.messages.slice(-MAX_CHAT_HISTORY);
  }

  io.to(roomId).emit("chat_message", {
    roomId,
    message
  });
}

function handleStartDuel(io, socket, payload) {
  const roomId = payload?.roomId?.trim();

  if (!roomId || socketRoomMap[socket.id] !== roomId) {
    return;
  }

  const room = rooms[roomId];

  if (!room || room.users.length !== 2 || room.awaitingTeardown) {
    return;
  }

  if (isMatchComplete(room)) {
    emitRoomError(socket, roomId, "This match is complete. Leave the room to continue.");
    return;
  }

  const activeTimer = getTimerPayload(room);

  if (activeTimer) {
    socket.emit("sync_timer", {
      roomId,
      ...activeTimer
    });
    return;
  }

  resetDuelState(room);
  room.timer.startTime = Date.now();
  room.timer.isRunning = true;
  scheduleDuelExpiry(io, roomId, room);

  io.to(roomId).emit("duel_started", {
    roomId,
    isRunning: true,
    startTime: room.timer.startTime,
    duration: room.timer.duration || (room.ranked ? RANKED_DUEL_DURATION : PRACTICE_DUEL_DURATION),
    serverNow: room.timer.startTime,
    canEditPartnerCode: false
  });
}

async function evaluateCode(sourceCode, languageKey, tests) {
  const language = LANGUAGE_OPTIONS[languageKey];

  if (!language) {
    throw new Error("Unsupported language selected.");
  }

  const results = [];
  let totalExecTime = 0;

  for (const testCase of tests) {
    const result = await runCode({
      source_code: sourceCode,
      language_id: language.judge0LanguageId,
      stdin: testCase.input
    });

    const execTime = Number(result.time ?? 0);
    const normalizedStdout = normalizeOutput(result.stdout);
    const expectedOutput = normalizeOutput(testCase.output);
    const passed = result.status?.description === "Accepted" && normalizedStdout === expectedOutput;
    const displayStatus = passed
      ? "Passed"
      : (result.status?.description === "Accepted" ? "Failed" : result.status?.description ?? "Failed");
    const failureMessage = result.compile_output ?? result.stderr ?? result.message ?? (passed ? "" : displayStatus);

    totalExecTime += execTime;

    results.push({
      input: testCase.input,
      expectedOutput: testCase.output,
      visibility: testCase.visibility ?? "visible",
      stdout: result.stdout ?? "",
      passed,
      displayStatus,
      status: result.status,
      execTime,
      memory: result.memory,
      stderr: result.stderr,
      compileOutput: result.compile_output,
      message: result.message,
      failureMessage
    });
  }

  const passedCount = results.filter((testCase) => testCase.passed).length;
  const visiblePassedCount = results.filter((testCase) => testCase.visibility === "visible" && testCase.passed).length;
  const hiddenPassedCount = results.filter((testCase) => testCase.visibility === "hidden" && testCase.passed).length;
  const totalVisibleTests = results.filter((testCase) => testCase.visibility === "visible").length;
  const totalHiddenTests = results.filter((testCase) => testCase.visibility === "hidden").length;

  return {
    passedAll: passedCount === tests.length,
    passedCount,
    visiblePassedCount,
    hiddenPassedCount,
    totalVisibleTests,
    totalHiddenTests,
    totalTests: tests.length,
    score: passedCount * MARKS_PER_TEST,
    execTime: Number(totalExecTime.toFixed(3)),
    results
  };
}

function getEvaluationMessage(evaluation) {
  const firstFailure = evaluation.results.find((testCase) => !testCase.passed);

  return firstFailure?.failureMessage ?? null;
}

function buildRunResult(roomId, role, languageKey, evaluation) {
  return {
    roomId,
    role,
    languageKey,
    passedAll: evaluation.passedAll,
    passedCount: evaluation.passedCount,
    visiblePassedCount: evaluation.visiblePassedCount,
    hiddenPassedCount: evaluation.hiddenPassedCount,
    totalVisibleTests: evaluation.totalVisibleTests,
    totalHiddenTests: evaluation.totalHiddenTests,
    totalTests: evaluation.totalTests,
    score: evaluation.score,
    results: evaluation.results,
    execTime: evaluation.execTime,
    message: getEvaluationMessage(evaluation)
  };
}

async function handleRunCode(socket, payload) {
  const roomId = payload?.roomId?.trim();
  const languageKey = payload?.languageKey;
  const sourceCode = typeof payload?.code === "string" ? payload.code : "";

  if (!roomId || !LANGUAGE_OPTIONS[languageKey]) {
    return;
  }

  const room = rooms[roomId];

  if (!room) {
    return;
  }

  const role = getSocketRole(room, socket);

  if (!role) {
    return;
  }

  if (isMatchComplete(room)) {
    return;
  }

  const question = getSelectedQuestion(room);
  const visibleTests = question.visibleTests.map((testCase) => ({
    ...testCase,
    visibility: "visible"
  }));

  if (!room.timer.isRunning || room.awaitingTeardown) {
    socket.emit("run_result", {
      roomId,
      role,
      languageKey,
      passedAll: false,
      passedCount: 0,
      visiblePassedCount: 0,
      hiddenPassedCount: 0,
      totalVisibleTests: visibleTests.length,
      totalHiddenTests: 0,
      totalTests: visibleTests.length,
      score: 0,
      results: [],
      execTime: 0,
      message: "Start the duel before running code."
    });
    return;
  }

  room.code[role][languageKey] = sourceCode;

  try {
    const evaluation = await evaluateCode(sourceCode, languageKey, visibleTests);
    socket.emit("run_result", buildRunResult(roomId, role, languageKey, evaluation));
  } catch (error) {
    socket.emit("run_result", {
      roomId,
      role,
      languageKey,
      passedAll: false,
      passedCount: 0,
      visiblePassedCount: 0,
      hiddenPassedCount: 0,
      totalVisibleTests: visibleTests.length,
      totalHiddenTests: 0,
      totalTests: visibleTests.length,
      score: 0,
      results: [],
      execTime: 0,
      message: error.message
    });
  }
}

function buildSubmissionFromEvaluation(evaluation, languageKey) {
  return {
    correct: evaluation.passedAll,
    passedCount: evaluation.passedCount,
    visiblePassedCount: evaluation.visiblePassedCount,
    hiddenPassedCount: evaluation.hiddenPassedCount,
    totalVisibleTests: evaluation.totalVisibleTests,
    totalHiddenTests: evaluation.totalHiddenTests,
    totalTests: evaluation.totalTests,
    score: evaluation.score,
    execTime: evaluation.execTime,
    submittedAt: Date.now(),
    languageKey,
    status: {
      description: evaluation.passedAll ? "Passed" : "Failed"
    },
    results: evaluation.results,
    message: getEvaluationMessage(evaluation)
  };
}

async function finalizeDuel(io, roomId, room, options = {}) {
  if (!room || room.winner !== null) {
    return;
  }

  clearDuelExpiry(room);
  fillTimedOutSubmissions(room);
  room.timer.isRunning = false;
  room.timer.startTime = null;
  room.timer.duration = room.ranked ? RANKED_DUEL_DURATION : PRACTICE_DUEL_DURATION;
  room.winner = options.expired ? determineWinnerOnTimerExpiry(room) : determineWinner(room.submissions.A, room.submissions.B);

  const persistedResult = await persistMatchResult(room);
  room.ratingChanges = persistedResult?.ratings ?? null;

  io.to(roomId).emit("duel_result", {
    roomId,
    winner: room.winner,
    submissions: room.submissions,
    players: persistedResult?.players ?? room.players,
    ratingChanges: room.ratingChanges
  });
}

async function handleSubmitCode(io, socket, payload) {
  const roomId = payload?.roomId?.trim();
  const languageKey = payload?.languageKey;
  const sourceCode = typeof payload?.code === "string" ? payload.code : "";

  if (!roomId || !LANGUAGE_OPTIONS[languageKey]) {
    return;
  }

  const room = rooms[roomId];

  if (!room || room.users.length !== 2 || room.awaitingTeardown) {
    return;
  }

  const role = getSocketRole(room, socket);

  if (!role) {
    return;
  }

  if (isMatchComplete(room)) {
    return;
  }

  if (!room.timer.isRunning) {
    emitRoomError(socket, roomId, "Start the duel before submitting code.");
    return;
  }

  if (room.submissions[role]) {
    socket.emit("submission_result", {
      roomId,
      role,
      submission: room.submissions[role],
      players: room.players
    });
    return;
  }

  const question = getSelectedQuestion(room);
  const judgeTests = [
    ...question.visibleTests.map((testCase) => ({
      ...testCase,
      visibility: "visible"
    })),
    ...question.hiddenTests.map((testCase) => ({
      ...testCase,
      visibility: "hidden"
    }))
  ];

  room.code[role][languageKey] = sourceCode;

  let submission;

  try {
    const evaluation = await evaluateCode(sourceCode, languageKey, judgeTests);
    submission = buildSubmissionFromEvaluation(evaluation, languageKey);
  } catch (error) {
    submission = {
      correct: false,
      passedCount: 0,
      visiblePassedCount: 0,
      hiddenPassedCount: 0,
      totalVisibleTests: question.visibleTests.length,
      totalHiddenTests: question.hiddenTests.length,
      totalTests: judgeTests.length,
      score: 0,
      execTime: 0,
      submittedAt: Date.now(),
      languageKey,
      status: {
        description: "Submission failed"
      },
      results: [],
      message: error.message
    };
  }

  room.submissions[role] = submission;

  io.to(roomId).emit("submission_result", {
    roomId,
    role,
    submission,
    players: room.players
  });

  if (room.submissions.A && room.submissions.B) {
    await finalizeDuel(io, roomId, room);
  }
}

function registerSocketHandlers(io) {
  io.on("connection", (socket) => {
    socket.on("join_room", (payload) => {
      handleJoinRoom(io, socket, payload).catch((error) => {
        emitRoomError(socket, payload?.roomId, error.message);
      });
    });

    socket.on("select_question", (payload) => {
      handleSelectQuestion(io, socket, payload);
    });

    socket.on("change_language", (payload) => {
      handleLanguageChange(io, socket, payload);
    });

    socket.on("request_partner_edit", (payload) => {
      handleRequestPartnerEdit(io, socket, payload);
    });

    socket.on("respond_partner_edit", (payload) => {
      handleRespondPartnerEdit(io, socket, payload);
    });

    socket.on("code_change", (payload) => {
      handleCodeChange(io, socket, payload);
    });

    socket.on("send_chat_message", (payload) => {
      handleSendChatMessage(io, socket, payload);
    });

    socket.on("run_code", (payload) => {
      handleRunCode(socket, payload).catch((error) => {
        socket.emit("run_result", {
          roomId: payload?.roomId,
          role: getSocketRole(rooms[payload?.roomId], socket),
          languageKey: payload?.languageKey,
          passedAll: false,
          passedCount: 0,
          visiblePassedCount: 0,
          hiddenPassedCount: 0,
          totalVisibleTests: 0,
          totalHiddenTests: 0,
          totalTests: 0,
          score: 0,
          execTime: 0,
          results: [],
          message: error.message
        });
      });
    });

    socket.on("start_duel", (payload) => {
      handleStartDuel(io, socket, payload);
    });

    socket.on("submit_code", (payload) => {
      handleSubmitCode(io, socket, payload).catch((error) => {
        socket.emit("submission_result", {
          roomId: payload?.roomId,
          role: getSocketRole(rooms[payload?.roomId], socket),
          submission: {
            correct: false,
            passedCount: 0,
            visiblePassedCount: 0,
            hiddenPassedCount: 0,
            totalVisibleTests: 0,
            totalHiddenTests: 0,
            totalTests: 0,
            score: 0,
            execTime: 0,
            submittedAt: Date.now(),
            languageKey: payload?.languageKey,
            status: {
              description: "Submission failed"
            },
            results: [],
            message: error.message
          },
          players: rooms[payload?.roomId]?.players ?? { A: null, B: null }
        });
      });
    });

    socket.on("leave_room", () => {
      removeSocketFromRoom(io, socket);
    });

    socket.on("disconnect", () => {
      removeSocketFromRoom(io, socket);
    });
  });
}

export default registerSocketHandlers;



