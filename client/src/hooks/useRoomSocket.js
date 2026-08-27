import { useEffect, useRef, useState } from "react";
import { getStoredAuthSession } from "../lib/auth";
import socket from "../lib/socket";

function getPartnerRole(role) {
  return role === "A" ? "B" : "A";
}

function getCodeForRole(codeState, role, languageKey, fallbackCode = "") {
  return codeState?.[role]?.[languageKey] ?? fallbackCode;
}

function useRoomSocket(roomId) {
  const [role, setRole] = useState(null);
  const [isOwner, setIsOwner] = useState(false);
  const [canEditPartnerCode, setCanEditPartnerCode] = useState(false);
  const [incomingEditRequest, setIncomingEditRequest] = useState(null);
  const [userCount, setUserCount] = useState(0);
  const [isRoomFull, setIsRoomFull] = useState(false);
  const [questionList, setQuestionList] = useState([]);
  const [selectedQuestion, setSelectedQuestion] = useState(null);
  const [ranked, setRanked] = useState(false);
  const [myLanguage, setMyLanguage] = useState("cpp");
  const [partnerLanguage, setPartnerLanguage] = useState("cpp");
  const [myCode, setMyCode] = useState("");
  const [partnerCode, setPartnerCode] = useState("");
  const [timeLeft, setTimeLeft] = useState(600);
  const [isRunning, setIsRunning] = useState(false);
  const [isRunningCode, setIsRunningCode] = useState(false);
  const [runResult, setRunResult] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mySubmission, setMySubmission] = useState(null);
  const [partnerSubmission, setPartnerSubmission] = useState(null);
  const [duelWinner, setDuelWinner] = useState(null);
  const [ratingChanges, setRatingChanges] = useState(null);
  const [players, setPlayers] = useState({ A: null, B: null });
  const [messages, setMessages] = useState([]);
  const [roomError, setRoomError] = useState("");
  const [roomNotice, setRoomNotice] = useState("");
  const [showLeavePrompt, setShowLeavePrompt] = useState(false);
  const roleRef = useRef(null);
  const rankedRef = useRef(false);
  const myLanguageRef = useRef("cpp");
  const partnerLanguageRef = useRef("cpp");
  const timerIntervalRef = useRef(null);
  const playerEmailRef = useRef("");

  const clearTimerInterval = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  };

  const syncTimerFromServer = (payload) => {
    const pausedTimeLeft = Number(payload?.timeLeft ?? payload?.remainingSeconds ?? 0);

    if (payload?.isRunning === false && pausedTimeLeft >= 0) {
      clearTimerInterval();
      setIsRunning(false);
      setTimeLeft(pausedTimeLeft);
      return;
    }

    const duration = Number(payload?.duration ?? 0);
    const startTime = Number(payload?.startTime ?? 0);
    const serverNow = Number(payload?.serverNow ?? 0);

    if (!duration || !startTime || !serverNow) {
      clearTimerInterval();
      setIsRunning(false);
      setTimeLeft(duration || 600);
      return;
    }

    const remainingMs = Math.max(0, startTime + duration * 1000 - serverNow);
    const localDeadline = Date.now() + remainingMs;
    const nextTimeLeft = Math.max(0, Math.ceil(remainingMs / 1000));

    clearTimerInterval();
    setTimeLeft(nextTimeLeft);
    setIsRunning(nextTimeLeft > 0 && payload.isRunning !== false);

    if (nextTimeLeft === 0 || payload.isRunning === false) {
      return;
    }

    timerIntervalRef.current = setInterval(() => {
      const remainingSeconds = Math.max(0, Math.ceil((localDeadline - Date.now()) / 1000));

      setTimeLeft(remainingSeconds);

      if (remainingSeconds === 0) {
        clearTimerInterval();
        setIsRunning(false);
      }
    }, 1000);
  };

  useEffect(() => {
    if (!roomId) {
      return undefined;
    }

    playerEmailRef.current = getStoredAuthSession()?.user?.email ?? "";
    roleRef.current = null;
    rankedRef.current = false;
    myLanguageRef.current = "cpp";
    partnerLanguageRef.current = "cpp";
    clearTimerInterval();
    setRole(null);
    setIsOwner(false);
    setCanEditPartnerCode(false);
    setIncomingEditRequest(null);
    setUserCount(0);
    setIsRoomFull(false);
    setQuestionList([]);
    setSelectedQuestion(null);
    setRanked(false);
    setMyLanguage("cpp");
    setPartnerLanguage("cpp");
    setMyCode("");
    setPartnerCode("");
    setTimeLeft(600);
    setIsRunning(false);
    setIsRunningCode(false);
    setRunResult(null);
    setIsSubmitting(false);
    setMySubmission(null);
    setPartnerSubmission(null);
    setDuelWinner(null);
    setRatingChanges(null);
    setPlayers({ A: null, B: null });
    setMessages([]);
    setRoomError("");
    setRoomNotice("");
    setShowLeavePrompt(false);

    const joinCurrentRoom = () => {
      if (!playerEmailRef.current) {
        setRoomError("Sign in before joining a room.");
        return;
      }

      socket.emit("join_room", {
        roomId,
        playerEmail: playerEmailRef.current
      });
    };

    const handleRoleAssigned = (payload) => {
      if (payload.roomId !== roomId) {
        return;
      }

      const assignedRole = payload.role;
      const nextPartnerRole = getPartnerRole(assignedRole);
      const nextMyLanguage = payload.languages?.[assignedRole] ?? "cpp";
      const nextPartnerLanguage = payload.languages?.[nextPartnerRole] ?? "cpp";
      const isRankedRoom = Boolean(payload.ranked);

      roleRef.current = assignedRole;
      rankedRef.current = isRankedRoom;
      myLanguageRef.current = nextMyLanguage;
      partnerLanguageRef.current = nextPartnerLanguage;
      setRole(assignedRole);
      setIsOwner(Boolean(payload.isOwner));
      setCanEditPartnerCode(false);
      setIncomingEditRequest(null);
      setUserCount(payload.totalUsers);
      setIsRoomFull(false);
      setQuestionList(payload.questionList ?? []);
      setSelectedQuestion(payload.selectedQuestion ?? null);
      setRanked(isRankedRoom);
      setMyLanguage(nextMyLanguage);
      setPartnerLanguage(nextPartnerLanguage);
      setMyCode(
        getCodeForRole(
          payload.code,
          assignedRole,
          nextMyLanguage,
          payload.selectedQuestion?.starterCode?.[nextMyLanguage] ?? ""
        )
      );
      setPartnerCode("");
      setMySubmission(payload.submissions?.[assignedRole] ?? null);
      setPartnerSubmission(payload.submissions?.[nextPartnerRole] ?? null);
      setDuelWinner(payload.winner ?? null);
      setRatingChanges(payload.ratingChanges ?? null);
      setPlayers(payload.players ?? { A: null, B: null });
      setMessages(payload.messages ?? []);
      setRoomError("");
      setRoomNotice("");
      setShowLeavePrompt(false);
    };

    const handleRoomFull = (payload) => {
      if (payload.roomId !== roomId) {
        return;
      }

      roleRef.current = null;
      clearTimerInterval();
      setRole(null);
      setUserCount(payload.totalUsers);
      setIsRoomFull(true);
      setIsRunning(false);
      setIsRunningCode(false);
      setIsSubmitting(false);
      socket.disconnect();
    };

    const handleUserJoined = (payload) => {
      if (payload.roomId !== roomId) {
        return;
      }

      setUserCount(payload.totalUsers);
      setPlayers(payload.players ?? { A: null, B: null });
    };

    const handleUserLeft = (payload) => {
      if (payload.roomId !== roomId) {
        return;
      }

      setUserCount(payload.totalUsers);
      setPlayers(payload.players ?? { A: null, B: null });
      setCanEditPartnerCode(false);
      setIncomingEditRequest(null);
    };

    const handlePartnerLeftRoom = (payload) => {
      if (payload.roomId !== roomId) {
        return;
      }

      clearTimerInterval();
      setIsRunning(false);
      setIsRunningCode(false);
      setIsSubmitting(false);
      setCanEditPartnerCode(false);
      setIncomingEditRequest(null);
      setTimeLeft(Number(payload.timeLeft ?? 0));
      setUserCount(payload.totalUsers ?? 1);
      setPlayers(payload.players ?? { A: null, B: null });
      setRoomNotice(payload.message ?? "Room not full. Your partner left.");
      setShowLeavePrompt(true);
    };

    const handleCodeUpdate = (payload) => {
      if (payload.roomId !== roomId || !roleRef.current) {
        return;
      }

      const myRole = roleRef.current;
      if (payload.targetRole === myRole) {
        if (payload.languageKey === myLanguageRef.current) {
          setMyCode(payload.code);
        }
      }
    };

    const handleLanguageChanged = (payload) => {
      if (payload.roomId !== roomId || !roleRef.current) {
        return;
      }

      if (payload.role === roleRef.current) {
        myLanguageRef.current = payload.languageKey;
        setMyLanguage(payload.languageKey);
        setMyCode(payload.code);
        return;
      }

    };

    const handleQuestionSelected = (payload) => {
      if (payload.roomId !== roomId || !roleRef.current) {
        return;
      }

      const assignedRole = roleRef.current;
      const nextPartnerRole = getPartnerRole(assignedRole);
      const nextMyLanguage = payload.languages?.[assignedRole] ?? "cpp";
      const nextPartnerLanguage = payload.languages?.[nextPartnerRole] ?? "cpp";
      myLanguageRef.current = nextMyLanguage;
      partnerLanguageRef.current = nextPartnerLanguage;
      clearTimerInterval();
      setSelectedQuestion(payload.selectedQuestion ?? null);
      setQuestionList(payload.questionList ?? []);
      setMyLanguage(nextMyLanguage);
      setPartnerLanguage(nextPartnerLanguage);
      setMyCode(
        getCodeForRole(
          payload.code,
          assignedRole,
          nextMyLanguage,
          payload.selectedQuestion?.starterCode?.[nextMyLanguage] ?? ""
        )
      );
      setPartnerCode("");
      setMySubmission(null);
      setPartnerSubmission(null);
      setDuelWinner(payload.winner ?? null);
      setRatingChanges(null);
      setCanEditPartnerCode(false);
      setIncomingEditRequest(null);
      setIsRunning(false);
      setIsRunningCode(false);
      setIsSubmitting(false);
      setRunResult(null);
      setRoomError("");
      setRoomNotice("");
      setShowLeavePrompt(false);
    };

    const handleTimerSync = (payload) => {
      if (payload.roomId !== roomId) {
        return;
      }

      syncTimerFromServer(payload);
    };

    const handleDuelStarted = (payload) => {
      if (payload.roomId !== roomId) {
        return;
      }

      setMySubmission(null);
      setPartnerSubmission(null);
      setDuelWinner(null);
      setRatingChanges(null);
      setCanEditPartnerCode(false);
      setIncomingEditRequest(null);
      setIsSubmitting(false);
      setRunResult(null);
      setRoomNotice("");
      setShowLeavePrompt(false);
      syncTimerFromServer(payload);
    };

    const handleRunResult = (payload) => {
      if (payload.roomId !== roomId || payload.role !== roleRef.current) {
        return;
      }

      setRunResult(payload);
      setIsRunningCode(false);
    };

    const handleSubmissionResult = (payload) => {
      if (payload.roomId !== roomId || !roleRef.current) {
        return;
      }

      setPlayers(payload.players ?? { A: null, B: null });

      if (payload.role === roleRef.current) {
        setMySubmission(payload.submission);
        setIsSubmitting(false);
        return;
      }

      setPartnerSubmission(payload.submission);
    };

    const handleDuelResult = (payload) => {
      if (payload.roomId !== roomId) {
        return;
      }

      clearTimerInterval();
      setIsRunning(false);
      setIsSubmitting(false);
      setDuelWinner(payload.winner);
      setRatingChanges(payload.ratingChanges ?? null);
      setPlayers(payload.players ?? { A: null, B: null });

      if (!roleRef.current) {
        return;
      }

      const partnerRole = getPartnerRole(roleRef.current);
      setMySubmission(payload.submissions?.[roleRef.current] ?? null);
      setPartnerSubmission(payload.submissions?.[partnerRole] ?? null);
    };

    const handlePartnerEditRequested = (payload) => {
      if (payload.roomId !== roomId || !roleRef.current) {
        return;
      }

      setIncomingEditRequest(null);
    };

    const handlePartnerEditPermissionChanged = (payload) => {
      if (payload.roomId !== roomId || !roleRef.current) {
        return;
      }

      setCanEditPartnerCode(false);
      setIncomingEditRequest(null);
    };

    const handleChatMessage = (payload) => {
      if (payload.roomId !== roomId || !payload.message) {
        return;
      }

      setMessages((currentMessages) => [...currentMessages, payload.message]);
    };

    const handleRoomError = (payload) => {
      if (payload.roomId !== roomId) {
        return;
      }

      setRoomError(payload.message ?? "Unable to join room.");
      setIsRunningCode(false);
      setIsSubmitting(false);
    };

    socket.on("connect", joinCurrentRoom);
    socket.on("role_assigned", handleRoleAssigned);
    socket.on("room_full", handleRoomFull);
    socket.on("user_joined", handleUserJoined);
    socket.on("user_left", handleUserLeft);
    socket.on("partner_left_room", handlePartnerLeftRoom);
    socket.on("code_update", handleCodeUpdate);
    socket.on("language_changed", handleLanguageChanged);
    socket.on("question_selected", handleQuestionSelected);
    socket.on("duel_started", handleDuelStarted);
    socket.on("sync_timer", handleTimerSync);
    socket.on("run_result", handleRunResult);
    socket.on("submission_result", handleSubmissionResult);
    socket.on("duel_result", handleDuelResult);
    socket.on("partner_edit_requested", handlePartnerEditRequested);
    socket.on("partner_edit_permission_changed", handlePartnerEditPermissionChanged);
    socket.on("chat_message", handleChatMessage);
    socket.on("room_error", handleRoomError);

    if (socket.connected) {
      joinCurrentRoom();
    } else {
      socket.connect();
    }

    return () => {
      socket.off("connect", joinCurrentRoom);
      socket.off("role_assigned", handleRoleAssigned);
      socket.off("room_full", handleRoomFull);
      socket.off("user_joined", handleUserJoined);
      socket.off("user_left", handleUserLeft);
      socket.off("partner_left_room", handlePartnerLeftRoom);
      socket.off("code_update", handleCodeUpdate);
      socket.off("language_changed", handleLanguageChanged);
      socket.off("question_selected", handleQuestionSelected);
      socket.off("duel_started", handleDuelStarted);
      socket.off("sync_timer", handleTimerSync);
      socket.off("run_result", handleRunResult);
      socket.off("submission_result", handleSubmissionResult);
      socket.off("duel_result", handleDuelResult);
      socket.off("partner_edit_requested", handlePartnerEditRequested);
      socket.off("partner_edit_permission_changed", handlePartnerEditPermissionChanged);
      socket.off("chat_message", handleChatMessage);
      socket.off("room_error", handleRoomError);
      roleRef.current = null;
      rankedRef.current = false;
      clearTimerInterval();

      if (socket.connected) {
        socket.disconnect();
      }
    };
  }, [roomId]);

  const updateMyCode = (nextCode = "") => {
    setMyCode(nextCode);
    if (duelWinner !== null) {
      return;
    }

    if (!roomId || !roleRef.current || isRoomFull || !isRunning || !socket.connected) {
      return;
    }

    socket.emit("code_change", {
      roomId,
      targetRole: roleRef.current,
      languageKey: myLanguageRef.current,
      code: nextCode
    });
  };

  const updatePartnerCode = (nextCode = "") => {
    setPartnerCode("");
  };

  const changeLanguage = (languageKey) => {
    if (duelWinner !== null) {
      return;
    }

    if (!roomId || !roleRef.current || !socket.connected) {
      return;
    }

    socket.emit("change_language", {
      roomId,
      languageKey
    });
  };

  const selectQuestion = (questionId) => {
    if (!roomId || !socket.connected || !isOwner) {
      return;
    }

    socket.emit("select_question", {
      roomId,
      questionId
    });
  };

  const requestPartnerEditAccess = () => {
    setIncomingEditRequest(null);
    setCanEditPartnerCode(false);
  };

  const respondToPartnerEditRequest = (approved) => {
    setIncomingEditRequest(null);
    setCanEditPartnerCode(false);
  };

  const sendChatMessage = (message) => {
    if (!roomId || !roleRef.current || !socket.connected) {
      return false;
    }

    const normalizedMessage = String(message ?? "").trim();

    if (!normalizedMessage) {
      return false;
    }

    socket.emit("send_chat_message", {
      roomId,
      message: normalizedMessage
    });

    return true;
  };

  const runCode = () => {
    if (duelWinner !== null) {
      return;
    }

    if (!roomId || !roleRef.current || !socket.connected || isRunningCode || isRoomFull || !isRunning) {
      return;
    }

    setIsRunningCode(true);
    setRunResult(null);

    socket.emit("run_code", {
      roomId,
      languageKey: myLanguageRef.current,
      code: myCode
    });
  };

  const startDuel = () => {
    if (duelWinner !== null) {
      return;
    }

    if (!roomId || !roleRef.current || isRoomFull || isRunning || userCount !== 2 || !socket.connected) {
      return;
    }

    socket.emit("start_duel", {
      roomId
    });
  };

  const submitCode = () => {
    if (duelWinner !== null) {
      return;
    }

    if (
      !roomId ||
      !roleRef.current ||
      !socket.connected ||
      isRoomFull ||
      !isRunning ||
      isSubmitting ||
      mySubmission
    ) {
      return;
    }

    setIsSubmitting(true);

    socket.emit("submit_code", {
      roomId,
      languageKey: myLanguageRef.current,
      code: myCode
    });
  };

  const leaveRoom = () => {
    if (socket.connected) {
      socket.emit("leave_room");
      socket.disconnect();
    }
  };

  return {
    role,
    isOwner,
    canEditPartnerCode,
    incomingEditRequest,
    userCount,
    isRoomFull,
    questionList,
    selectedQuestion,
    ranked,
    myLanguage,
    partnerLanguage,
    myCode,
    partnerCode,
    timeLeft,
    isRunning,
    isRunningCode,
    runResult,
    isSubmitting,
    mySubmission,
    partnerSubmission,
    duelWinner,
    ratingChanges,
    players,
    messages,
    roomError,
    roomNotice,
    showLeavePrompt,
    updateMyCode,
    updatePartnerCode,
    changeLanguage,
    selectQuestion,
    requestPartnerEditAccess,
    respondToPartnerEditRequest,
    sendChatMessage,
    runCode,
    startDuel,
    submitCode,
    leaveRoom
  };
}

export default useRoomSocket;
