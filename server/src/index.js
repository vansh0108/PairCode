import http from "http";
import { Server as SocketIOServer } from "socket.io";
import app from "./app.js";
import env from "./config/env.js";
import prisma from "./lib/prisma.js";
import registerSocketHandlers from "./socket/index.js";

const server = http.createServer(app);

const io = new SocketIOServer(server, {
  cors: {
    origin: env.clientOrigins,
    methods: ["GET", "POST"]
  }
});

registerSocketHandlers(io);

async function startServer() {
  await prisma.$connect();

  server.listen(env.port, () => {
    console.log(`Server listening on port ${env.port}`);
  });
}

async function shutdown(signal) {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  io.close();
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGINT", () => {
  shutdown("SIGINT").catch((error) => {
    console.error("Error during shutdown", error);
    process.exit(1);
  });
});

process.on("SIGTERM", () => {
  shutdown("SIGTERM").catch((error) => {
    console.error("Error during shutdown", error);
    process.exit(1);
  });
});

startServer().catch(async (error) => {
  console.error("Failed to start server", error);
  await prisma.$disconnect();
  process.exit(1);
});
