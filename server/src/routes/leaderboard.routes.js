import { Router } from "express";
import prisma from "../lib/prisma.js";
import { ADMIN_EMAIL } from "../lib/auth.js";

const leaderboardRouter = Router();

leaderboardRouter.get("/", async (_request, response, next) => {
  try {
    const users = await prisma.user.findMany({
      where: {
        email: {
          not: ADMIN_EMAIL
        },
        rankedMatches: {
          gt: 0
        }
      },
      orderBy: [
        { rating: "desc" },
        { email: "asc" }
      ],
      take: 20,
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

    response.status(200).json({
      leaderboard: users.map((user) => ({
        ...user,
        winRate: user.rankedMatches > 0 ? Math.round((user.wins / user.rankedMatches) * 100) : 0
      }))
    });
  } catch (error) {
    next(error);
  }
});

export default leaderboardRouter;
