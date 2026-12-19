import cors from "cors";
import express from "express";
import env from "./config/env.js";
import adminRouter from "./routes/admin.routes.js";
import authRouter from "./routes/auth.routes.js";
import healthRouter from "./routes/health.routes.js";
import leaderboardRouter from "./routes/leaderboard.routes.js";
import matchmakingRouter from "./routes/matchmaking.routes.js";
import progressRouter from "./routes/progress.routes.js";
import questionsRouter from "./routes/questions.routes.js";

const app = express();

app.use(
  cors({
    origin: env.clientOrigins,
    credentials: true
  })
);
app.use(express.json());

app.get("/", (_request, response) => {
  response.json({
    name: "paircode-server",
    status: "running"
  });
});

app.use("/health", healthRouter);
app.use("/auth", authRouter);
app.use("/admin", adminRouter);
app.use("/leaderboard", leaderboardRouter);
app.use("/matchmaking", matchmakingRouter);
app.use("/progress", progressRouter);
app.use("/questions", questionsRouter);

app.use((error, _request, response, _next) => {
  const statusCode = error.statusCode ?? 500;

  response.status(statusCode).json({
    message: error.message ?? "Internal server error"
  });
});

export default app;
