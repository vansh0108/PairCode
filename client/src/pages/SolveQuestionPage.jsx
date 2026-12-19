import { useEffect, useState } from "react";
import Editor from "@monaco-editor/react";
import { Link, Navigate, useParams } from "react-router-dom";
import AppShell from "../layouts/AppShell";
import api from "../lib/api";
import { getStoredAuthSession } from "../lib/auth";

const languageNames = { cpp: "C++", java: "Java" };
const JUDGE_REQUEST_TIMEOUT_MS = 120000;

function SolveQuestionPage() {
  const { questionId } = useParams();
  const session = getStoredAuthSession();
  const [question, setQuestion] = useState(null);
  const [language, setLanguage] = useState("cpp");
  const [code, setCode] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  useEffect(() => {
    let active = true;
    setQuestion(null);
    setResult(null);
    setError("");
    api.get(`/questions/${questionId}`).then(({ data }) => {
      if (!active) return;
      setQuestion(data.question);
      setCode(data.question.starterCode?.cpp ?? "");
    }).catch((requestError) => {
      if (active) setError(requestError.response?.data?.message ?? "Unable to load this question.");
    });
    return () => { active = false; };
  }, [questionId]);

  if (!session?.user?.email) return <Navigate to="/" replace />;

  const changeLanguage = (nextLanguage) => {
    setLanguage(nextLanguage);
    setCode(question?.starterCode?.[nextLanguage] ?? "");
    setResult(null);
  };

  const execute = async (mode) => {
    setBusy(mode);
    setError("");
    setResult(null);
    try {
      const endpoint = mode === "submit" ? "submit" : "run";
      const response = await api.post(`/questions/${questionId}/${endpoint}`, {
        code,
        languageKey: language,
        email: session.user.email
      }, { timeout: JUDGE_REQUEST_TIMEOUT_MS });
      setResult({ ...response.data.result, mode });
    } catch (requestError) {
      setError(requestError.code === "ECONNABORTED"
        ? "Judge0 is taking longer than expected. Please try again."
        : requestError.response?.data?.message ?? requestError.message ?? "Code execution failed.");
    } finally {
      setBusy("");
    }
  };

  return (
    <AppShell>
      <header className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-brand-100/80">SDE Sheet</p>
          <h1 className="mt-1 text-3xl font-semibold text-white">{question?.title ?? (error || "Loading question...")}</h1>
          {question ? <p className="mt-1 text-sm text-slate-400">{question.difficulty}<span className="px-2">·</span>{question.topic}</p> : null}
        </div>
        <Link to="/sde-sheet" className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-200 hover:border-brand-500">All questions</Link>
      </header>

      {question ? (
        <div className="grid flex-1 gap-5 xl:grid-cols-[0.9fr_1.1fr]">
          <section className="space-y-6">
            <div className="border-y border-white/10 py-5">
              <h2 className="font-semibold text-white">Description</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-300">{question.description}</p>
              {question.examples?.length ? <div className="mt-5 space-y-3">{question.examples.map((example, index) => (
                <div key={`${example.input}-${index}`} className="text-sm">
                  <p className="font-medium text-slate-200">Example {index + 1}</p>
                  <p className="mt-1 text-slate-400">Input</p><pre className="overflow-x-auto text-slate-200">{example.input}</pre>
                  <p className="mt-1 text-slate-400">Output</p><pre className="overflow-x-auto text-slate-200">{example.output}</pre>
                </div>
              ))}</div> : null}
            </div>
            <div>
              <h2 className="font-semibold text-white">Visible test cases</h2>
              <div className="mt-3 space-y-3">{question.visibleTests?.map((test, index) => (
                <div key={`${test.input}-${index}`} className="border-b border-white/10 pb-3 text-sm">
                  <p className="text-slate-400">Case {index + 1}</p>
                  <p className="mt-1 text-slate-300">Input: <code className="whitespace-pre-wrap">{test.input}</code></p>
                  <p className="mt-1 text-slate-300">Expected: <code>{test.output}</code></p>
                </div>
              ))}</div>
            </div>
          </section>

          <section className="flex min-h-[600px] flex-col border border-white/10 bg-slate-900/70">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
              <select value={language} onChange={(event) => changeLanguage(event.target.value)} aria-label="Programming language" className="rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white">
                {Object.entries(languageNames).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
              <div className="flex gap-2">
                <button type="button" onClick={() => execute("run")} disabled={Boolean(busy)} className="rounded-lg border border-white/15 px-4 py-2 text-sm text-white hover:border-brand-500 disabled:opacity-50">{busy === "run" ? "Running..." : "Run"}</button>
                <button type="button" onClick={() => execute("submit")} disabled={Boolean(busy)} className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50">{busy === "submit" ? "Submitting..." : "Submit"}</button>
              </div>
            </div>
            <div className="min-h-[420px] flex-1">
              <Editor height="100%" language={language === "cpp" ? "cpp" : "java"} theme="vs-dark" value={code} onChange={(value) => setCode(value ?? "")} options={{ minimap: { enabled: false }, fontSize: 14, scrollBeyondLastLine: false }} />
            </div>
            {error ? <p role="alert" className="border-t border-rose-400/20 px-4 py-3 text-sm text-rose-300">{error}</p> : null}
            {result ? (
              <div className="max-h-72 overflow-y-auto border-t border-white/10 px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className={result.passedAll ? "font-medium text-emerald-300" : "font-medium text-amber-200"}>{result.mode === "submit" && result.passedAll ? "Accepted" : `${result.passedCount}/${result.totalTests} tests passed`}</p>
                  <p className="text-sm text-slate-400">Score {result.score}/100 · {result.execTime}s</p>
                </div>
                <div className="mt-3 space-y-2">{result.results.map((test, index) => (
                  <div key={`${test.visibility}-${index}`} className="flex items-center justify-between border-b border-white/5 py-2 text-sm">
                    <span className="text-slate-300">{test.visibility === "hidden" ? "Hidden" : `Visible ${index + 1}`}</span>
                    <span className={test.passed ? "text-emerald-300" : "text-rose-300"}>{test.displayStatus}</span>
                  </div>
                ))}</div>
              </div>
            ) : null}
          </section>
        </div>
      ) : null}
    </AppShell>
  );
}

export default SolveQuestionPage;
