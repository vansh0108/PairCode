import { Link } from "react-router-dom";
import AppShell from "../layouts/AppShell";
import useLeaderboard from "../hooks/useLeaderboard";

function LeaderboardPage() {
  const { leaderboard, isLoading, errorMessage } = useLeaderboard(true);

  return (
    <AppShell>
      <div className="mb-8 flex items-center justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.22em] text-brand-100/80">Rankings</p>
          <h1 className="text-4xl font-semibold text-white">Leaderboard</h1>
        </div>
        <Link
          to="/"
          className="rounded-2xl border border-white/10 px-4 py-2 text-sm text-slate-200 transition hover:border-brand-500 hover:bg-white/5"
        >
          Back home
        </Link>
      </div>

      <div className="panel overflow-hidden">
        <div className="grid grid-cols-[70px_1fr_100px_120px_80px_80px_80px_90px] border-b border-white/10 px-6 py-4 text-sm uppercase tracking-[0.18em] text-slate-400">
          <span>Rank</span>
          <span>Name</span>
          <span className="text-right">Rating</span>
          <span className="text-right">Matches</span>
          <span className="text-right">Wins</span>
          <span className="text-right">Losses</span>
          <span className="text-right">Draws</span>
          <span className="text-right">Win Rate</span>
        </div>

        {isLoading ? <div className="px-6 py-8 text-slate-300">Loading leaderboard...</div> : null}
        {errorMessage ? <div className="px-6 py-8 text-rose-300">{errorMessage}</div> : null}
        {!isLoading && !errorMessage && leaderboard.length === 0 ? (
          <div className="px-6 py-8 text-slate-300">No leaderboard entries yet.</div>
        ) : null}

        {!isLoading && !errorMessage
          ? leaderboard.map((player, index) => (
              <div
                key={player.id}
                className="grid grid-cols-[70px_1fr_100px_120px_80px_80px_80px_90px] border-b border-white/5 px-6 py-4 text-sm text-slate-200 last:border-b-0"
              >
                <span>#{index + 1}</span>
                <span>{player.name || player.email}</span>
                <span className="text-right font-semibold text-white">{player.rating}</span>
                <span className="text-right">{player.rankedMatches}</span>
                <span className="text-right">{player.wins}</span>
                <span className="text-right">{player.losses}</span>
                <span className="text-right">{player.draws}</span>
                <span className="text-right">{player.winRate}%</span>
              </div>
            ))
          : null}
      </div>
    </AppShell>
  );
}

export default LeaderboardPage;
