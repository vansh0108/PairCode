function LeaderboardDrawer({ isOpen, isLoading, errorMessage, leaderboard, onClose }) {
  return (
    <div className={`fixed inset-0 z-50 transition ${isOpen ? "pointer-events-auto" : "pointer-events-none"}`}>
      <div
        className={`absolute inset-0 bg-slate-950/65 transition ${isOpen ? "opacity-100" : "opacity-0"}`}
        onClick={onClose}
      />
      <aside className={`absolute right-0 top-0 h-full w-full max-w-xl border-l border-white/10 bg-slate-950 shadow-2xl shadow-black/40 transition duration-300 ${isOpen ? "translate-x-0" : "translate-x-full"}`}>
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Rankings</p>
            <h2 className="mt-2 text-2xl font-semibold text-white">Leaderboard</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-white/10 px-4 py-2 text-sm text-slate-200 transition hover:bg-white/5"
          >
            Close
          </button>
        </div>

        <div className="h-[calc(100%-97px)] overflow-y-auto p-6">
          <div className="overflow-hidden rounded-3xl border border-white/10 bg-slate-900/60">
            <div className="grid grid-cols-[80px_1fr_100px] border-b border-white/10 px-5 py-4 text-xs uppercase tracking-[0.18em] text-slate-400">
              <span>Rank</span>
              <span>Email</span>
              <span className="text-right">Rating</span>
            </div>

            {isLoading ? <div className="px-5 py-8 text-slate-300">Loading leaderboard...</div> : null}
            {errorMessage ? <div className="px-5 py-8 text-rose-300">{errorMessage}</div> : null}
            {!isLoading && !errorMessage && leaderboard.length === 0 ? (
              <div className="px-5 py-8 text-slate-300">No leaderboard entries yet.</div>
            ) : null}

            {!isLoading && !errorMessage
              ? leaderboard.map((player, index) => (
                  <div
                    key={player.id}
                    className="grid grid-cols-[80px_1fr_100px] border-b border-white/5 px-5 py-4 text-sm text-slate-200 last:border-b-0"
                  >
                    <span>#{index + 1}</span>
                    <span className="break-all">{player.email}</span>
                    <span className="text-right font-semibold text-white">{player.rating}</span>
                  </div>
                ))
              : null}
          </div>
        </div>
      </aside>
    </div>
  );
}

export default LeaderboardDrawer;
