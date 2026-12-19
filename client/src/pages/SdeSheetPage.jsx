import { useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import AppShell from "../layouts/AppShell";
import api from "../lib/api";
import { getStoredAuthSession } from "../lib/auth";

function SdeSheetPage() {
  const session = getStoredAuthSession();
  const [questions, setQuestions] = useState([]);
  const [attemptedIds, setAttemptedIds] = useState([]);
  const [daily, setDaily] = useState(null);
  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState("All difficulties");
  const [topic, setTopic] = useState("All topics");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get("/questions", { params: { email: session?.user?.email } }),
      api.get("/questions/daily")
    ]).then(([listResponse, dailyResponse]) => {
      if (!active) return;
      setQuestions(listResponse.data.questions ?? []);
      setAttemptedIds(listResponse.data.attemptedQuestionIds ?? []);
      setDaily(dailyResponse.data.question);
    }).catch((requestError) => {
      if (active) setError(requestError.response?.data?.message ?? "Unable to load the SDE Sheet.");
    }).finally(() => {
      if (active) setIsLoading(false);
    });
    return () => { active = false; };
  }, [session?.user?.email]);

  const topics = useMemo(() => [...new Set(questions.map((question) => question.topic))].sort(), [questions]);
  const filteredQuestions = useMemo(() => {
    const query = search.trim().toLowerCase();
    return questions.filter((question) => {
      const matchesSearch = !query || `${question.title} ${question.topic}`.toLowerCase().includes(query);
      return matchesSearch && (difficulty === "All difficulties" || question.difficulty === difficulty) && (topic === "All topics" || question.topic === topic);
    });
  }, [questions, search, difficulty, topic]);

  if (!session?.user?.email) return <Navigate to="/" replace />;

  return (
    <AppShell>
      <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.22em] text-brand-100/80">Practice</p>
          <h1 className="text-4xl font-semibold text-white">SDE Sheet</h1>
        </div>
        <Link to="/" className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-200 hover:border-brand-500">Back home</Link>
      </header>

      {daily ? (
        <section className="mb-8 border-y border-white/10 py-6">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="max-w-3xl">
              <p className="text-xs uppercase tracking-[0.2em] text-emerald-300">Today&apos;s Daily Coding Challenge</p>
              <h2 className="mt-2 text-2xl font-semibold text-white">{daily.title}</h2>
              <div className="mt-2 flex gap-3 text-sm text-slate-400"><span>{daily.difficulty}</span><span>{daily.topic}</span></div>
              <p className="mt-4 whitespace-pre-line text-sm leading-6 text-slate-300">{daily.description}</p>
            </div>
            <Link to={`/solve/${daily.id}`} className="rounded-lg bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-400">Solve Now</Link>
          </div>
        </section>
      ) : null}

      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold text-white">All Questions</h2>
            <p className="mt-1 text-sm text-slate-400">{filteredQuestions.length} of {questions.length} questions</p>
          </div>
          <div className="grid w-full gap-2 sm:w-auto sm:grid-cols-3">
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search questions" aria-label="Search questions" className="min-w-52 rounded-lg border border-white/10 bg-slate-950/80 px-3 py-2 text-sm text-white outline-none focus:border-brand-500" />
            <select value={difficulty} onChange={(event) => setDifficulty(event.target.value)} aria-label="Filter by difficulty" className="rounded-lg border border-white/10 bg-slate-950/80 px-3 py-2 text-sm text-white">
              {["All difficulties", "Easy", "Medium", "Hard"].map((value) => <option key={value}>{value}</option>)}
            </select>
            <select value={topic} onChange={(event) => setTopic(event.target.value)} aria-label="Filter by topic" className="rounded-lg border border-white/10 bg-slate-950/80 px-3 py-2 text-sm text-white">
              {["All topics", ...topics].map((value) => <option key={value}>{value}</option>)}
            </select>
          </div>
        </div>

        {isLoading ? <p className="py-8 text-slate-300">Loading questions...</p> : null}
        {error ? <p role="alert" className="py-8 text-rose-300">{error}</p> : null}
        {!isLoading && !error ? (
          <div className="divide-y divide-white/10 border-y border-white/10">
            {filteredQuestions.map((question) => (
              <article key={question.id} className="grid gap-3 py-4 sm:grid-cols-[1fr_auto_auto] sm:items-center">
                <div>
                  <h3 className="font-medium text-white">{question.title}</h3>
                  <p className="mt-1 text-sm text-slate-400">{question.difficulty}<span className="px-2">·</span>{question.topic}</p>
                </div>
                <span className="min-h-5 text-sm text-emerald-300">{attemptedIds.includes(question.id) ? "Attempted" : ""}</span>
                <Link to={`/solve/${question.id}`} className="rounded-lg border border-white/10 px-4 py-2 text-center text-sm text-white hover:border-brand-500">Solve</Link>
              </article>
            ))}
            {filteredQuestions.length === 0 ? <p className="py-8 text-slate-400">No questions match these filters.</p> : null}
          </div>
        ) : null}
      </section>
    </AppShell>
  );
}

export default SdeSheetPage;
