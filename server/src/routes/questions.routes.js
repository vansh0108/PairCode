import { Router } from "express";
import prisma from "../lib/prisma.js";
import { runCode } from "../lib/judge0.js";
import {
  LANGUAGE_OPTIONS,
  MARKS_PER_TEST,
  getDailyQuestion,
  getQuestionById,
  getQuestionList,
  serializeQuestion
} from "../lib/questions.js";

const questionsRouter = Router();

function normalizeOutput(value) {
  return String(value ?? "").replace(/\r\n/g, "\n").trim();
}

async function evaluate(sourceCode, languageKey, tests) {
  const language = LANGUAGE_OPTIONS[languageKey];
  const results = [];

  for (const testCase of tests) {
    const judged = await runCode({
      source_code: sourceCode,
      language_id: language.judge0LanguageId,
      stdin: testCase.input
    });
    const passed = judged.status?.description === "Accepted" && normalizeOutput(judged.stdout) === normalizeOutput(testCase.output);
    results.push({
      input: testCase.visibility === "visible" ? testCase.input : undefined,
      expectedOutput: testCase.visibility === "visible" ? testCase.output : undefined,
      visibility: testCase.visibility,
      stdout: testCase.visibility === "visible" ? judged.stdout ?? "" : undefined,
      passed,
      displayStatus: passed ? "Passed" : judged.status?.description ?? "Failed",
      execTime: Number(judged.time ?? 0),
      stderr: judged.stderr,
      compileOutput: judged.compile_output,
      message: judged.message
    });
  }

  const passedCount = results.filter((result) => result.passed).length;
  const visiblePassedCount = results.filter((result) => result.visibility === "visible" && result.passed).length;
  const hiddenPassedCount = results.filter((result) => result.visibility === "hidden" && result.passed).length;
  return {
    passedAll: passedCount === tests.length,
    passedCount,
    visiblePassedCount,
    hiddenPassedCount,
    totalVisibleTests: results.filter((result) => result.visibility === "visible").length,
    totalHiddenTests: results.filter((result) => result.visibility === "hidden").length,
    totalTests: tests.length,
    score: passedCount * MARKS_PER_TEST,
    execTime: Number(results.reduce((total, result) => total + result.execTime, 0).toFixed(3)),
    results
  };
}

function getQuestion(questionId) {
  return getQuestionList().some((question) => question.id === questionId) ? getQuestionById(questionId) : null;
}

questionsRouter.get("/", async (request, response, next) => {
  try {
    const email = String(request.query.email ?? "").trim().toLowerCase();
    const user = email ? await prisma.user.findUnique({ where: { email }, select: { id: true } }) : null;
    const attempted = user
      ? await prisma.userQuestionScore.findMany({ where: { userId: user.id }, select: { questionId: true } })
      : [];
    response.json({ questions: getQuestionList(), attemptedQuestionIds: attempted.map((item) => item.questionId) });
  } catch (error) {
    next(error);
  }
});

questionsRouter.get("/daily", (_request, response) => {
  response.json({ question: serializeQuestion(getDailyQuestion()), date: new Date().toISOString().slice(0, 10) });
});

questionsRouter.get("/:questionId", (request, response) => {
  const question = getQuestion(request.params.questionId);
  if (!question) return response.status(404).json({ message: "Question not found." });
  response.json({ question: serializeQuestion(question) });
});

questionsRouter.post("/:questionId/run", async (request, response, next) => {
  try {
    const question = getQuestion(request.params.questionId);
    const { code, languageKey } = request.body ?? {};
    if (!question) return response.status(404).json({ message: "Question not found." });
    if (typeof code !== "string" || !LANGUAGE_OPTIONS[languageKey]) {
      return response.status(400).json({ message: "Valid code and language are required." });
    }
    const tests = question.visibleTests.map((test) => ({ ...test, visibility: "visible" }));
    response.json({ result: await evaluate(code, languageKey, tests) });
  } catch (error) {
    next(error);
  }
});

questionsRouter.post("/:questionId/submit", async (request, response, next) => {
  try {
    const question = getQuestion(request.params.questionId);
    const { code, languageKey, email } = request.body ?? {};
    if (!question) return response.status(404).json({ message: "Question not found." });
    if (typeof code !== "string" || !LANGUAGE_OPTIONS[languageKey]) {
      return response.status(400).json({ message: "Valid code and language are required." });
    }
    const tests = [
      ...question.visibleTests.map((test) => ({ ...test, visibility: "visible" })),
      ...question.hiddenTests.map((test) => ({ ...test, visibility: "hidden" }))
    ];
    const result = await evaluate(code, languageKey, tests);
    const normalizedEmail = String(email ?? "").trim().toLowerCase();
    const user = normalizedEmail ? await prisma.user.findUnique({ where: { email: normalizedEmail }, select: { id: true } }) : null;
    if (user) {
      const progress = await prisma.userQuestionScore.findUnique({
        where: { userId_questionId: { userId: user.id, questionId: question.id } }
      });
      if (progress) {
        if (result.score > progress.score) {
          await prisma.userQuestionScore.update({ where: { id: progress.id }, data: { score: result.score } });
        }
      } else {
        await prisma.userQuestionScore.create({ data: { userId: user.id, questionId: question.id, score: result.score } });
      }
    }
    response.json({ result });
  } catch (error) {
    next(error);
  }
});

export default questionsRouter;
