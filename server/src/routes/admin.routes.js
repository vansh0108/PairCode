import { Router } from "express";
import prisma from "../lib/prisma.js";
import { isAdminEmail, normalizeEmail, serializeUser, verifyPassword } from "../lib/auth.js";

const adminRouter = Router();

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function requireAdmin(request) {
  const email = normalizeEmail(request.header("x-user-email"));
  const password = String(request.header("x-user-password") ?? "");

  if (!email || !password) {
    throw createHttpError(401, "Admin credentials are required.");
  }

  const adminUser = await prisma.user.findUnique({
    where: { email }
  });

  if (!adminUser || !isAdminEmail(adminUser.email) || !verifyPassword(password, adminUser.password)) {
    throw createHttpError(403, "Admin access denied.");
  }

  return adminUser;
}

adminRouter.get("/users", async (request, response, next) => {
  try {
    await requireAdmin(request);

    const users = await prisma.user.findMany({
      orderBy: [
        { rating: "desc" },
        { email: "asc" }
      ],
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
      totalUsers: users.length,
      users
    });
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/reset", async (request, response, next) => {
  try {
    const adminUser = await requireAdmin(request);

    await prisma.$transaction(async (transaction) => {
      await transaction.match.deleteMany();
      await transaction.userQuestionScore.deleteMany();
      await transaction.user.deleteMany({
        where: {
          email: {
            not: adminUser.email
          }
        }
      });
      await transaction.user.update({
        where: { id: adminUser.id },
        data: {
          rating: 1200,
          rankedMatches: 0,
          wins: 0,
          losses: 0,
          draws: 0
        }
      });
    });

    const refreshedAdmin = await prisma.user.findUnique({
      where: { id: adminUser.id }
    });

    response.status(200).json({
      message: "All non-admin users and match data were deleted.",
      admin: serializeUser(refreshedAdmin)
    });
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/users/:userId/rating", async (request, response, next) => {
  try {
    await requireAdmin(request);

    const nextRating = Number(request.body?.rating);

    if (!Number.isFinite(nextRating) || nextRating < 0) {
      throw createHttpError(400, "Rating must be a non-negative number.");
    }

    const updatedUser = await prisma.user.update({
      where: { id: request.params.userId },
      data: {
        rating: Math.trunc(nextRating)
      }
    });

    response.status(200).json({
      user: serializeUser(updatedUser)
    });
  } catch (error) {
    next(error);
  }
});

export default adminRouter;
