import { Router } from "express";
import prisma from "../lib/prisma.js";
import { verifyFirebaseIdToken } from "../lib/firebaseAuth.js";
import {
  hashPassword,
  isAdminEmail,
  normalizeEmail,
  serializeUser,
  verifyPassword
} from "../lib/auth.js";

const authRouter = Router();

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function removeUserFromAppData(email) {
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail || isAdminEmail(normalizedEmail)) {
    return false;
  }

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true }
  });

  if (!user) {
    return false;
  }

  await prisma.$transaction([
    prisma.match.deleteMany({
      where: {
        OR: [
          { playerAId: user.id },
          { playerBId: user.id }
        ]
      }
    }),
    prisma.userQuestionScore.deleteMany({
      where: {
        userId: user.id
      }
    }),
    prisma.user.delete({
      where: {
        id: user.id
      }
    })
  ]);

  return true;
}

authRouter.post("/login", async (request, response, next) => {
  try {
    const email = normalizeEmail(request.body?.email);
    const password = String(request.body?.password ?? "");

    if (!email || !password) {
      throw createHttpError(400, "Email and password are required.");
    }

    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user || !verifyPassword(password, user.password)) {
      throw createHttpError(401, "Invalid email or password.");
    }

    response.status(200).json({
      user: serializeUser(user)
    });
  } catch (error) {
    next(error);
  }
});

authRouter.post("/google", async (request, response, next) => {
  try {
    const idToken = String(request.body?.idToken ?? "");
    const profile = await verifyFirebaseIdToken(idToken);

    if (!profile.email || !profile.emailVerified) {
      throw createHttpError(401, "Google account email must be verified.");
    }

    const email = normalizeEmail(profile.email);
    const fallbackName = email.split("@")[0] || "PairCode User";

    let user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          name: profile.name || fallbackName,
          email,
          password: hashPassword(`google:${profile.uid}`),
          rating: 1200
        }
      });
    } else if (!user.name && profile.name) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          name: profile.name
        }
      });
    }

    response.status(200).json({
      user: serializeUser(user)
    });
  } catch (error) {
    next(error);
  }
});

authRouter.post("/google/session-ended", async (request, response, next) => {
  try {
    const email = normalizeEmail(request.body?.email);

    if (!email) {
      throw createHttpError(400, "Email is required for Google session cleanup.");
    }

    const removed = await removeUserFromAppData(email);

    response.status(200).json({
      removed
    });
  } catch (error) {
    next(error);
  }
});

authRouter.post("/register", async (request, response, next) => {
  try {
    const name = String(request.body?.name ?? "").trim();
    const email = normalizeEmail(request.body?.email);
    const password = String(request.body?.password ?? "");

    if (!name || !email || !password) {
      throw createHttpError(400, "Name, email, and password are required.");
    }

    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      throw createHttpError(409, "This email is already registered.");
    }

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashPassword(password),
        rating: 1200
      }
    });

    response.status(201).json({
      user: serializeUser(user)
    });
  } catch (error) {
    next(error);
  }
});

export default authRouter;
