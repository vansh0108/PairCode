function RoomForm({
  name,
  setName,
  email,
  setEmail,
  password,
  setPassword,
  roomId,
  setRoomId,
  isRegistering,
  setIsRegistering,
  onCreateRoom,
  onJoinRoom,
  onLogin,
  onFindMatch,
  onCancelMatchmaking,
  onRegister,
  onGoogleLogin,
  canCreateRoom,
  canJoinRoom,
  canAuthenticate,
  canFindMatch,
  canRegister,
  isAuthenticated,
  backendStatus,
  isSubmitting,
  isMatchmaking,
  formError,
  helperMessage,
  authProvider,
  isGoogleAvailable
}) {
  const backendLabel = {
    checking: "checking...",
    online: "online",
    offline: "offline"
  }[backendStatus] ?? "unknown";

  const backendClassName = {
    checking: "text-amber-300",
    online: "text-emerald-300",
    offline: "text-rose-300"
  }[backendStatus] ?? "text-slate-400";

  const isGoogleLocked = !isRegistering && authProvider === "google";

  return (
    <div className="panel w-full max-w-md p-6 shadow-glow">
      <div className="space-y-2">
        <p className="text-sm uppercase tracking-[0.24em] text-brand-100/80">
          Launch session
        </p>
        <h2 className="text-2xl font-semibold text-white">
          {isRegistering ? "Register your account" : isAuthenticated ? "Choose your next battle" : "Login to continue"}
        </h2>
        <p className="text-sm text-slate-300">
          {isRegistering
            ? "Create an account first, then return to login and join or create a room."
            : isAuthenticated
              ? "Create a practice room, join a friend, or find a similar-rated ranked opponent."
              : "Enter your email and password, or continue with Google."}
        </p>
      </div>

      <div className="mt-6 space-y-4">
        {isAuthenticated ? (
          <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100">
            Signed in. Choose a room action below.
          </div>
        ) : null}

        {isRegistering ? (
          <label className="block">
            <span className="mb-2 block text-sm text-slate-300">Name</span>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Your name"
              className="w-full rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 text-white outline-none transition focus:border-brand-500"
            />
          </label>
        ) : null}

        {!isAuthenticated ? (
          <>
            <label className="block">
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="block text-sm text-slate-300">Email</span>
                {isGoogleLocked ? <span className="text-xs text-emerald-300">Locked by Google sign-in</span> : null}
              </div>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                readOnly={isGoogleLocked}
                disabled={isGoogleLocked}
                className="w-full rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 text-white outline-none transition focus:border-brand-500 disabled:cursor-not-allowed disabled:opacity-70"
              />
            </label>

            <label className="block">
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="block text-sm text-slate-300">Password</span>
                {isGoogleLocked ? (
                  <span className="text-xs text-emerald-300">Google session active</span>
                ) : null}
              </div>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={isGoogleLocked ? "Disabled after Google sign-in" : "Enter password"}
                readOnly={isGoogleLocked}
                disabled={isGoogleLocked}
                className="w-full rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 text-white outline-none transition focus:border-brand-500 disabled:cursor-not-allowed disabled:opacity-70"
              />
            </label>
          </>
        ) : null}

        {isAuthenticated && !isRegistering ? (
          <label className="block">
            <span className="mb-2 block text-sm text-slate-300">Room ID</span>
            <input
              type="text"
              value={roomId}
              onChange={(event) => setRoomId(event.target.value)}
              placeholder="e.g. duel-room-1"
              className="w-full rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 text-white outline-none transition focus:border-brand-500"
            />
          </label>
        ) : null}

        {formError ? <p className="text-sm text-rose-300">{formError}</p> : null}
        {helperMessage ? <p className="text-sm text-emerald-300">{helperMessage}</p> : null}

        {!isRegistering ? (
          <>
            {isAuthenticated ? (
              <>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={onCreateRoom}
                    disabled={!canCreateRoom || isSubmitting}
                    className="flex-1 rounded-2xl bg-brand-500 px-4 py-3 font-medium text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSubmitting ? "Please wait..." : "Create room"}
                  </button>
                  <button
                    type="button"
                    onClick={onJoinRoom}
                    disabled={!canJoinRoom || isSubmitting}
                    className="flex-1 rounded-2xl border border-white/10 px-4 py-3 font-medium text-white transition hover:border-brand-500 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSubmitting ? "Please wait..." : "Join room"}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={isMatchmaking ? onCancelMatchmaking : onFindMatch}
                  disabled={!canFindMatch || isSubmitting}
                  className="w-full rounded-2xl border border-emerald-400/40 bg-emerald-400/10 px-4 py-3 font-medium text-emerald-100 transition hover:border-emerald-300 hover:bg-emerald-400/15 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isMatchmaking ? "Cancel matchmaking" : "Find similar-rated match"}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onLogin}
                disabled={!canAuthenticate || isSubmitting}
                className="w-full rounded-2xl bg-brand-500 px-4 py-3 font-medium text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? "Logging in..." : "Login"}
              </button>
            )}

            {!isGoogleLocked && !isAuthenticated ? (
              <>
                <div className="flex items-center gap-3 text-xs uppercase tracking-[0.2em] text-slate-500">
                  <span className="h-px flex-1 bg-white/10" />
                  <span>or</span>
                  <span className="h-px flex-1 bg-white/10" />
                </div>

                <button
                  type="button"
                  onClick={onGoogleLogin}
                  disabled={isSubmitting || !isGoogleAvailable}
                  className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 font-medium text-white transition hover:border-brand-500 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? "Please wait..." : "Continue with Google"}
                </button>

                {!isGoogleAvailable ? (
                  <p className="text-xs text-amber-300">
                    Google login is not configured yet. Add the Firebase env values in the client to enable it.
                  </p>
                ) : null}
              </>
            ) : null}
          </>
        ) : (
          <button
            type="button"
            onClick={onRegister}
            disabled={!canRegister || isSubmitting}
            className="w-full rounded-2xl bg-brand-500 px-4 py-3 font-medium text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Registering..." : "Register"}
          </button>
        )}

        {!isGoogleLocked && !isAuthenticated ? (
          <button
            type="button"
            onClick={() => setIsRegistering((current) => !current)}
            className="text-sm text-brand-100 transition hover:text-white"
          >
            {isRegistering ? "Already registered? Back to login" : "If not registered register now"}
          </button>
        ) : null}

        <p className={`text-xs ${backendClassName}`}>
          Backend status: {backendLabel}
        </p>
      </div>
    </div>
  );
}

export default RoomForm;
