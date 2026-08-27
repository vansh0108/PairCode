import { randomUUID } from "crypto";
import { Router } from "express";
import prisma from "../lib/prisma.js";
import { ADMIN_EMAIL, normalizeEmail, serializeUser } from "../lib/auth.js";
import { getQuestionList } from "../lib/questions.js";

const matchmakingRouter = Router();
const waitingPlayers = new Map();
const pendingMatches = new Map();
const rankedRoomConfigs = new Map();
const INITIAL_RATING_RANGE = 100;
const RANGE_EXPANSION_PER_SECOND = 10;
const MATCH_ENTRY_DELAY_MS = 4000;
const PENDING_MATCH_TTL_MS = 60000;

function generateRoomId() {
  return randomUUID().replace(/-/g, "").slice(0, 8);
}

function serializeQueuePlayer(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    rating: user.rating,
    queuedAt: Date.now()
  };
}

function getAllowedDifficulties(averageRating) {
  if (averageRating < 1400) {
    return ["Easy"];
  }

  if (averageRating < 1700) {
    return ["Easy", "Medium"];
  }

  if (averageRating < 2000) {
    return ["Medium"];
  }

  return ["Medium", "Hard"];
}

async function selectQuestionForMatch(playerA, playerB) {
  const averageRating = (playerA.rating + playerB.rating) / 2;
  const allowedDifficulties = getAllowedDifficulties(averageRating);
  const questionPool = getQuestionList().filter((question) => allowedDifficulties.includes(question.difficulty));
  const fallbackPool = questionPool.length > 0 ? questionPool : getQuestionList();
  const recentMatches = await prisma.match.findMany({
    where: {
      ranked: true,
      OR: [
        { playerAId: { in: [playerA.id, playerB.id] } },
        { playerBId: { in: [playerA.id, playerB.id] } }
      ]
    },
    orderBy: {
      createdAt: "desc"
    },
    take: 8,
    select: {
      questionId: true
    }
  });
  const recentQuestionIds = new Set(recentMatches.map((match) => match.questionId));
  const freshPool = fallbackPool.filter((question) => !recentQuestionIds.has(question.id));
  const finalPool = freshPool.length > 0 ? freshPool : fallbackPool;

  return finalPool[Math.floor(Math.random() * finalPool.length)];
}

function getSearchRange(player) {
  const queuedSeconds = Math.floor((Date.now() - player.queuedAt) / 1000);

  return INITIAL_RATING_RANGE + queuedSeconds * RANGE_EXPANSION_PER_SECOND;
}

function findClosestOpponent(user) {
  const queuedUser = serializeQueuePlayer(user);

  return [...waitingPlayers.values()]
    .filter((candidate) => candidate.id !== user.id)
    .filter((candidate) => {
      const ratingGap = Math.abs(candidate.rating - user.rating);
      const allowedRange = Math.max(getSearchRange(candidate), getSearchRange(queuedUser));

      return ratingGap <= allowedRange;
    })
    .sort((left, right) => Math.abs(left.rating - user.rating) - Math.abs(right.rating - user.rating))[0];
}

function clearPendingMatch(match) {
  match?.players?.forEach((player) => {
    pendingMatches.delete(player.id);
  });
}

function isPendingMatchExpired(match) {
  return Date.now() > Number(match?.entryAt ?? 0) + PENDING_MATCH_TTL_MS;
}

matchmakingRouter.post("/join", async (request, response, next) => {
  try {
    const email = normalizeEmail(request.body?.email);

    if (!email) {
      response.status(400).json({ message: "Email is required." });
      return;
    }

    if (email === ADMIN_EMAIL) {
      response.status(403).json({ message: "Admin users cannot join matchmaking." });
      return;
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      response.status(404).json({ message: "User not found. Log in first." });
      return;
    }

    const queuedUser = serializeQueuePlayer(user);
    const pendingMatch = pendingMatches.get(user.id);

    if (pendingMatch) {
      if (isPendingMatchExpired(pendingMatch)) {
        clearPendingMatch(pendingMatch);
      } else {
        waitingPlayers.delete(user.id);
        response.status(200).json({
          status: "matched",
          ...pendingMatch
        });
        return;
      }

      waitingPlayers.delete(user.id);
    }

    if (waitingPlayers.has(user.id)) {
      response.status(200).json({
        status: "waiting",
        player: queuedUser
      });
      return;
    }

    const closestPlayer = findClosestOpponent(user);

    if (!closestPlayer) {
      waitingPlayers.set(user.id, queuedUser);
      response.status(200).json({
        status: "waiting",
        player: queuedUser
      });
      return;
    }

    waitingPlayers.delete(closestPlayer.id);
    const roomId = generateRoomId();
    const players = [closestPlayer, queuedUser];
    const selectedQuestion = await selectQuestionForMatch(closestPlayer, queuedUser);
    const entryAt = Date.now() + MATCH_ENTRY_DELAY_MS;
    const matchPayload = {
      roomId,
      players,
      selectedQuestion,
      entryAt
    };

    rankedRoomConfigs.set(roomId, {
      ranked: true,
      questionId: selectedQuestion.id,
      duration: 600,
      playerIds: players.map((player) => player.id)
    });
    pendingMatches.set(closestPlayer.id, matchPayload);
    pendingMatches.set(queuedUser.id, matchPayload);

    response.status(200).json({
      status: "matched",
      ...matchPayload
    });
  } catch (error) {
    next(error);
  }
});

matchmakingRouter.post("/leave", async (request, response, next) => {
  try {
    const email = normalizeEmail(request.body?.email);
    const user = email ? await prisma.user.findUnique({ where: { email } }) : null;

    if (user) {
      waitingPlayers.delete(user.id);
      clearPendingMatch(pendingMatches.get(user.id));
    }

    response.status(200).json({ status: "left" });
  } catch (error) {
    next(error);
  }
});

matchmakingRouter.get("/status", (_request, response) => {
  response.status(200).json({
    waitingCount: waitingPlayers.size,
    pendingCount: pendingMatches.size,
    waitingPlayers: [...waitingPlayers.values()].map(serializeUser)
  });
});

export default matchmakingRouter;
export { rankedRoomConfigs };
