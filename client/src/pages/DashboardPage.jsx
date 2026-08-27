import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import AppShell from "../layouts/AppShell";
import api from "../lib/api";

function RatingChart({ points }) {
  const chartPoints = points.length > 0 ? points : [{ rating: 0 }, { rating: 0 }];
  const ratings = chartPoints.map((point) => point.rating);
  const minRating = Math.min(...ratings);
  const maxRating = Math.max(...ratings);
  const ratingRange = Math.max(1, maxRating - minRating);
  const width = 640;
  const height = 220;
  const padding = 28;
  const usableWidth = width - padding * 2;
  const usableHeight = height - padding * 2;
  const pathPoints = chartPoints.map((point, index) => {
    const x = padding + (chartPoints.length === 1 ? 0 : (index / (chartPoints.length - 1)) * usableWidth);
    const y = padding + usableHeight - ((point.rating - minRating) / ratingRange) * usableHeight;

    return `${x},${y}`;
  });

  return (
    <div className="panel p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-white">Rating trend</h2>
        <span className="text-sm text-slate-400">
          {minRating} - {maxRating}
        </span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-64 w-full">
        <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="rgba(255,255,255,0.16)" />
        <line x1={padding} y1={padding} x2={padding} y2={height - padding} stroke="rgba(255,255,255,0.16)" />
        <polyline fill="none" stroke="#34d399" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" points={pathPoints.join(" ")} />
        {pathPoints.map((point) => {
          const [x, y] = point.split(",");
          return <circle key={point} cx={x} cy={y} r="5" fill="#a7f3d0" />;
        })}
      </svg>
    </div>
  );
}

function DashboardPage() {
  const { userId } = useParams();
  const [progress, setProgress] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadProgress() {
      try {
        setIsLoading(true);
        setErrorMessage("");
        const response = await api.get(`/progress/${userId}`);

        if (isMounted) {
          setProgress(response.data);
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(error.response?.data?.message ?? "Unable to load dashboard.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadProgress();

    return () => {
      isMounted = false;
    };
  }, [userId]);

  const stats = useMemo(() => {
    const user = progress?.user ?? {};

    return {
      wins: user.wins ?? 0,
      losses: user.losses ?? 0,
      draws: user.draws ?? 0,
      winRate: progress?.winRate ?? 0,
      rankedMatches: user.rankedMatches ?? 0,
      globalRank: progress?.globalRank ?? "-",
      problemsSolved: progress?.problemsSolved ?? 0,
      problemsAttempted: progress?.problemsAttempted ?? 0
    };
  }, [progress]);

  return (
    <AppShell>
      <div className="mb-8 flex items-center justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.22em] text-brand-100/80">Progress</p>
          <h1 className="text-4xl font-semibold text-white">Dashboard</h1>
        </div>
        <Link
          to="/"
          className="rounded-2xl border border-white/10 px-4 py-2 text-sm text-slate-200 transition hover:border-brand-500 hover:bg-white/5"
        >
          Back home
        </Link>
      </div>

      {isLoading ? <div className="panel p-6 text-slate-300">Loading dashboard...</div> : null}
      {errorMessage ? <div className="panel p-6 text-rose-300">{errorMessage}</div> : null}

      {!isLoading && !errorMessage && progress ? (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-4 xl:grid-cols-7">
            {[
              ["Current Rating", progress.user.rating],
              ["Global Rank", stats.globalRank === "-" ? "-" : `#${stats.globalRank}`],
              ["Problems Solved", stats.problemsSolved],
              ["Problems Tried", stats.problemsAttempted],
              ["Ranked Matches", stats.rankedMatches],
              ["Win rate", `${stats.winRate}%`],
              ["Record", `${stats.wins}W ${stats.losses}L ${stats.draws}D`]
            ].map(([label, value]) => (
              <div key={label} className="panel p-5">
                <p className="text-sm text-slate-400">{label}</p>
                <p className="mt-2 text-3xl font-semibold text-white">{value}</p>
              </div>
            ))}
          </div>

          <RatingChart points={progress.ratingProgression ?? []} />

          <div className="panel overflow-hidden">
            <div className="border-b border-white/10 px-6 py-4">
              <h2 className="text-xl font-semibold text-white">Recent Matches</h2>
            </div>
            <div className="grid grid-cols-[1fr_100px_110px_110px_130px] border-b border-white/10 px-6 py-4 text-sm uppercase tracking-[0.18em] text-slate-400">
              <span>Opponent</span>
              <span>Type</span>
              <span>Score</span>
              <span>Result</span>
              <span className="text-right">Rating +/-</span>
            </div>
            {(progress.matches ?? []).length === 0 ? (
              <div className="px-6 py-8 text-slate-300">No recent matches yet.</div>
            ) : null}
            {(progress.matches ?? []).map((match) => (
              <div
                key={match.id}
                className="grid grid-cols-[1fr_100px_110px_110px_130px] border-b border-white/5 px-6 py-4 text-sm text-slate-200 last:border-b-0"
              >
                <span>{match.opponent.name || match.opponent.email}</span>
                <span>{match.type ?? (match.ranked ? "Ranked" : "Practice")}</span>
                <span>
                  {match.userScore}-{match.opponentScore}
                </span>
                <span className={match.result === "win" ? "text-emerald-300" : match.result === "loss" ? "text-rose-300" : "text-amber-300"}>
                  {match.result}
                </span>
                <span className="text-right font-semibold text-white">
                  {match.ranked ? `${match.ratingChange >= 0 ? "+" : ""}${match.ratingChange}` : "—"}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}

export default DashboardPage;
