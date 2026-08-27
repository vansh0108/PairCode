import { Router } from "express";
import prisma from "../lib/prisma.js";
import { MARKS_PER_TEST, getQuestionById } from "../lib/questions.js";

const progressRouter = Router();

function getRatingPoint(match, userId) {
  const isPlayerA = match.playerAId === userId;

  return {
    matchId: match.id,
    createdAt: match.createdAt,
    ratingBefore: isPlayerA ? match.playerARatingBefore : match.playerBRatingBefore,
    ratingAfter: isPlayerA ? match.playerARatingAfter : match.playerBRatingAfter
  };
}

function serializeMatch(match, userId) {
  const isPlayerA = match.playerAId === userId;
  const opponent = isPlayerA ? match.playerB : match.playerA;
  const userScore = isPlayerA ? match.playerAScore : match.playerBScore;
  const opponentScore = isPlayerA ? match.playerBScore : match.playerAScore;
  const userWon = (isPlayerA && match.winner === "A") || (!isPlayerA && match.winner === "B");
  const userLost = (isPlayerA && match.winner === "B") || (!isPlayerA && match.winner === "A");

  return {
    id: match.id,
    questionId: match.questionId,
    ranked: match.ranked,
    type: match.ranked ? "Ranked" : "Practice",
    createdAt: match.createdAt,
    opponent: {
      id: opponent.id,
      name: opponent.name,
      email: opponent.email,
      rating: opponent.rating
    },
    userScore,
    opponentScore,
    result: match.winner === "none" ? "draw" : userWon ? "win" : userLost ? "loss" : "draw",
    ratingBefore: isPlayerA ? match.playerARatingBefore : match.playerBRatingBefore,
    ratingAfter: isPlayerA ? match.playerARatingAfter : match.playerBRatingAfter,
    ratingChange: isPlayerA ? match.ratingChangeA : match.ratingChangeB
  };
}

progressRouter.get("/:userId", async (request, response, next) => {
  try {
    const userId = request.params.userId;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        rating: true,
        rankedMatches: true,
        wins: true,
        losses: true,
        draws: true
      }
    });

    if (!user) {
      response.status(404).json({ message: "User not found." });
      return;
    }

    const matches = await prisma.match.findMany({
      where: {
        OR: [
          { playerAId: userId },
          { playerBId: userId }
        ]
      },
      orderBy: {
        createdAt: "desc"
      },
      take: 30,
      include: {
        playerA: {
          select: {
            id: true,
            name: true,
            email: true,
            rating: true
          }
        },
        playerB: {
          select: {
            id: true,
            name: true,
            email: true,
            rating: true
          }
        }
      }
    });

    const rankedMatches = await prisma.match.findMany({
      where: {
        ranked: true,
        OR: [
          { playerAId: userId },
          { playerBId: userId }
        ]
      },
      orderBy: {
        createdAt: "desc"
      },
      take: 30
    });

    const chronologicalMatches = [...rankedMatches].reverse();
    const questionProgress = await prisma.userQuestionScore.findMany({
      where: {
        userId
      },
      select: {
        questionId: true,
        score: true
      }
    });
    const problemsAttempted = questionProgress.length;
    const problemsSolved = questionProgress.filter((progress) => {
      const question = getQuestionById(progress.questionId);
      const maxScore = (question.visibleTests.length + question.hiddenTests.length) * MARKS_PER_TEST;

      return progress.score >= maxScore;
    }).length;
    const ratingProgression = chronologicalMatches.flatMap((match, index) => {
      const point = getRatingPoint(match, userId);

      return index === 0
        ? [
            {
              matchId: match.id,
              createdAt: match.createdAt,
              rating: point.ratingBefore
            },
            {
              matchId: match.id,
              createdAt: match.createdAt,
              rating: point.ratingAfter
            }
          ]
        : [
            {
              matchId: match.id,
              createdAt: match.createdAt,
              rating: point.ratingAfter
            }
          ];
    });

    const higherRankedUsers = await prisma.user.count({
      where: {
        rankedMatches: {
          gt: 0
        },
        OR: [
          { rating: { gt: user.rating } },
          {
            rating: user.rating,
            email: {
              lt: user.email
            }
          }
        ]
      }
    });

    response.status(200).json({
      user,
      globalRank: user.rankedMatches > 0 ? higherRankedUsers + 1 : null,
      winRate: user.rankedMatches > 0 ? Math.round((user.wins / user.rankedMatches) * 100) : 0,
      problemsAttempted,
      problemsSolved,
      matches: matches.map((match) => serializeMatch(match, userId)),
      ratingProgression
    });
  } catch (error) {
    next(error);
  }
});

export default progressRouter;
