import { Router } from "express";
import prisma from "../lib/prisma.js";

const healthRouter = Router();

healthRouter.get("/", async (_request, response, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    response.status(200).json({
      status: "ok",
      service: "paircode-server",
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    next(error);
  }
});

export default healthRouter;
