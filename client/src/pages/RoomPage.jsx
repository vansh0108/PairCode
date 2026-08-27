import { useState } from "react";
import Editor from "@monaco-editor/react";
import { useNavigate, useParams } from "react-router-dom";
import ChatDrawer from "../components/ChatDrawer";
import LeaderboardDrawer from "../components/LeaderboardDrawer";
import useLeaderboard from "../hooks/useLeaderboard";
import AppShell from "../layouts/AppShell";
import useRoomSocket from "../hooks/useRoomSocket";

const LANGUAGE_LABELS = {
  cpp: "C++",
  java: "Java"
};

function formatTime(seconds) {
  const safeSeconds = Math.max(0, seconds);
  const minutes = Math.floor(safeSeconds / 60)
    .toString()
    .padStart(2, "0");
  const remainingSeconds = (safeSeconds % 60).toString().padStart(2, "0");

  return `${minutes}:${remainingSeconds}`;
}

function formatExecTime(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "-";
  }

  return `${Number(value).toFixed(3)}s`;
}

function editorLanguage(languageKey) {
  return languageKey === "cpp" ? "cpp" : "java";
}

function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4">
      <path d="M7 10h10" />
      <path d="M7 14h6" />
      <path d="M21 12a8 8 0 0 1-8 8H6l-3 3V12a8 8 0 1 1 18 0Z" />
    </svg>
  );
}

function TrophyIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4">
      <path d="M8 21h8" />
      <path d="M12 17v4" />
      <path d="M7 4h10v4a5 5 0 0 1-10 0V4Z" />
      <path d="M17 6h2a2 2 0 0 1 2 2c0 2.5-1.5 4-4 4" />
      <path d="M7 6H5a2 2 0 0 0-2 2c0 2.5 1.5 4 4 4" />
    </svg>
  );
}

function SubmissionCard({ title, submission }) {
  const statusLabel = submission ? (submission.status?.description ?? (submission.correct ? "Passed" : "Failed")) : "Pending";

  return (
    <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{title}</p>
      <div className="mt-3 space-y-2 text-sm text-slate-300">
        <p>Status: {statusLabel}</p>
        <p>Score: {submission ? `${submission.score}/100` : "-"}</p>
        <p>Visible passed: {submission ? `${submission.visiblePassedCount}/${submission.totalVisibleTests}` : "-"}</p>
        <p>Hidden passed: {submission ? `${submission.hiddenPassedCount}/${submission.totalHiddenTests}` : "-"}</p>
        <p>Total passed: {submission ? `${submission.passedCount}/${submission.totalTests}` : "-"}</p>
        <p>Execution time: {submission ? formatExecTime(submission.execTime) : "-"}</p>
        <p>Language: {submission ? LANGUAGE_LABELS[submission.languageKey] : "-"}</p>
      </div>
    </div>
  );
}

function PlayerCard({ label, player }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4 text-sm text-slate-300">
      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{label}</p>
      <p className="mt-3 text-white">{player?.name ?? "Waiting for player..."}</p>
      <p className="mt-1 break-all text-xs text-slate-400">{player?.email ?? ""}</p>
      <p className="mt-2">Rating: {player?.rating ?? 1200}</p>
    </div>
  );
}

function RunResultPanel({ runResult, selectedQuestion }) {
  if (!runResult) {
    return (
      <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4 text-sm text-slate-400">
        Start the duel, run your code, and the visible testcase results will appear here.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Run Result</p>
          <p className={`mt-2 text-base font-semibold ${runResult.passedAll ? "text-emerald-300" : "text-amber-200"}`}>
            {runResult.passedAll ? "All visible tests passed" : "Some visible tests failed"}
          </p>
          <p className="mt-2 text-sm text-slate-300">
            Visible passed: {runResult.visiblePassedCount}/{runResult.totalVisibleTests}
          </p>
        </div>
        <div className="text-right text-sm text-slate-300">
          <p>{formatExecTime(runResult.execTime)}</p>
          <p>{runResult.score}/{(selectedQuestion?.visibleTestCount ?? 2) * (selectedQuestion?.marksPerTest ?? 20)}</p>
        </div>
      </div>

      {runResult.message ? <p className="mt-4 text-sm text-rose-300">{runResult.message}</p> : null}
    </div>
  );
}

function getVisibleResult(runResult, index) {
  return runResult?.results?.[index] ?? null;
}

function getResultOutput(testResult) {
  if (!testResult) {
    return "Run code to see result output here.";
  }

  if (!testResult.passed) {
    return testResult.compileOutput || testResult.stderr || testResult.message || testResult.stdout || testResult.displayStatus || "(no output)";
  }

  return testResult.stdout || "(no output)";
}

function VisibleTestList({ selectedQuestion, runResult }) {
  return (
    <div>
      <h3 className="text-base font-semibold text-white">Visible Testcases</h3>
      <p className="mt-2 text-slate-400">
        {selectedQuestion?.visibleTestCount ?? 2} visible + {selectedQuestion?.hiddenTestCount ?? 3} hidden testcase(s). Each testcase is worth {selectedQuestion?.marksPerTest ?? 20} marks.
      </p>
      <div className="mt-3 space-y-4">
        {selectedQuestion?.visibleTests?.map((testCase, index) => {
          const testResult = getVisibleResult(runResult, index);

          return (
            <div key={`${testCase.input}-${index}`} className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
              <div className="flex items-center justify-between gap-4">
                <p className="font-medium text-white">Visible Case {index + 1}</p>
                <span className={testResult ? (testResult.passed ? "text-emerald-300" : "text-rose-300") : "text-slate-500"}>
                  {testResult ? (testResult.displayStatus ?? (testResult.passed ? "Passed" : "Failed")) : "Not run"}
                </span>
              </div>
              <p className="mt-3 text-slate-400">Input</p>
              <pre className="mt-1 overflow-x-auto rounded-xl bg-slate-900 p-3 text-slate-200">{testCase.input}</pre>
              <p className="mt-3 text-slate-400">Expected Output</p>
              <pre className="mt-1 overflow-x-auto rounded-xl bg-slate-900 p-3 text-slate-200">{testCase.output}</pre>
              <p className="mt-3 text-slate-400">Output / Error</p>
              <pre className="mt-1 overflow-x-auto rounded-xl bg-slate-900 p-3 text-slate-200">{getResultOutput(testResult)}</pre>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function formatRatingChange(value) {
  const numericValue = Number(value ?? 0);
  return `${numericValue >= 0 ? "+" : ""}${numericValue}`;
}

function MatchResultModal({ role, winner, mySubmission, partnerSubmission, ratingChanges, ranked, onLeave }) {
  if (!role || winner === null) {
    return null;
  }

  const partnerRole = role === "A" ? "B" : "A";
  const resultLabel = winner === "none" ? "Draw" : winner === role ? "Win" : "Loss";
  const myRating = ratingChanges?.[role] ?? { before: 0, after: 0, change: 0 };
  const partnerRating = ratingChanges?.[partnerRole] ?? { before: 0, after: 0, change: 0 };
  const renderRating = (rating) => ranked ? (
    <>
      <p className="mt-2 text-lg text-white">
        {rating.before} -&gt; {rating.after}
      </p>
      <p className={Number(rating.change) >= 0 ? "mt-1 text-emerald-300" : "mt-1 text-rose-300"}>
        {formatRatingChange(rating.change)}
      </p>
    </>
  ) : (
    <p className="mt-2 text-lg text-white">&mdash;</p>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-4 backdrop-blur">
      <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-slate-950 p-6 shadow-2xl shadow-black/40">
        <p className="text-sm uppercase tracking-[0.22em] text-brand-100/80">{ranked ? "Ranked Result" : "Practice Result"}</p>
        <h2 className="mt-3 text-4xl font-semibold text-white">{resultLabel}</h2>

        <div className="mt-6 grid gap-3 text-sm text-slate-200">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Scores</p>
            <p className="mt-2 text-lg text-white">You: {mySubmission?.score ?? 0}</p>
            <p className="mt-1 text-lg text-white">Partner: {partnerSubmission?.score ?? 0}</p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Your Rating</p>
            {renderRating(myRating)}
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Partner Rating</p>
            {renderRating(partnerRating)}
          </div>
        </div>

        <button type="button" onClick={onLeave} className="mt-6 w-full rounded-2xl bg-brand-500 px-4 py-3 font-medium text-white transition hover:bg-brand-600">
          Leave Room
        </button>
      </div>
    </div>
  );
}

function RoomPage() {
  const { roomId = "" } = useParams();
  const navigate = useNavigate();
  const {
    role,
    isOwner,
    userCount,
    isRoomFull,
    questionList,
    selectedQuestion,
    ranked,
    myLanguage,
    myCode,
    timeLeft,
    isRunning,
    isRunningCode,
    runResult,
    isSubmitting,
    mySubmission,
    partnerSubmission,
    duelWinner,
    ratingChanges,
    players,
    messages,
    roomError,
    roomNotice,
    showLeavePrompt,
    updateMyCode,
    changeLanguage,
    selectQuestion,
    sendChatMessage,
    runCode,
    startDuel,
    submitCode,
    leaveRoom
  } = useRoomSocket(roomId);

  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatDraft, setChatDraft] = useState("");
  const {
    leaderboard,
    isLoading: isLoadingLeaderboard,
    errorMessage: leaderboardError
  } = useLeaderboard(isLeaderboardOpen);

  const isMatchComplete = duelWinner !== null;
  const canStartDuel = Boolean(role) && userCount === 2 && !isRunning && !isRoomFull && !isMatchComplete;
  const canRunCode = Boolean(role) && isRunning && !isRoomFull && !isRunningCode && !isMatchComplete;
  const canSubmit = Boolean(role) && isRunning && !isRoomFull && !isSubmitting && !mySubmission && !isMatchComplete;
  const canSelectQuestion = isOwner && !isRunning && !ranked && !isMatchComplete;
  const myPlayer = role ? players[role] : null;
  const partnerPlayer = role ? players[role === "A" ? "B" : "A"] : null;
  const myEditorLocked = isRoomFull || !role || !isRunning || Boolean(mySubmission) || showLeavePrompt || isMatchComplete;

  const handleSendChat = () => {
    const sent = sendChatMessage(chatDraft);

    if (sent) {
      setChatDraft("");
    }
  };

  const handleLeaveRoom = () => {
    leaveRoom();
    navigate("/");
  };

  return (
    <AppShell>
      <div className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.22em] text-brand-100/80">{ranked ? "Ranked Match" : "Practice Room"}</p>
          <h1 className="text-3xl font-semibold text-white">{roomId}</h1>
          <p className="mt-2 text-sm text-slate-400">
            {ranked
              ? "Question is selected automatically. Your code is private in ranked mode."
              : isOwner
                ? "You created this room and control which question is active."
                : "Only the room creator can change the question."}
          </p>
        </div>

        <div className="panel flex flex-col gap-4 px-5 py-4 lg:flex-row lg:items-center">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Duel Timer</p>
            <p className="mt-1 text-3xl font-semibold text-white">{formatTime(timeLeft)}</p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            {!isMatchComplete ? (
              <button type="button" onClick={startDuel} disabled={!canStartDuel} className="rounded-2xl bg-brand-500 px-4 py-3 text-sm font-medium text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60">
                {isRunning ? "Duel in progress" : "Start Duel"}
              </button>
            ) : null}
            <button type="button" onClick={runCode} disabled={!canRunCode} className="rounded-2xl border border-white/10 px-4 py-3 text-sm font-medium text-white transition hover:border-brand-500 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-60">
              {isRunningCode ? "Running..." : "Run Code"}
            </button>
            <button type="button" onClick={submitCode} disabled={!canSubmit} className="rounded-2xl border border-white/10 px-4 py-3 text-sm font-medium text-white transition hover:border-brand-500 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-60">
              {isSubmitting ? "Submitting..." : mySubmission ? "Submitted" : "Submit Code"}
            </button>
            <button type="button" onClick={() => setIsChatOpen(true)} className="inline-flex items-center justify-center rounded-2xl border border-white/10 px-4 py-3 text-sm font-medium text-white transition hover:border-brand-500 hover:bg-white/5" aria-label="Open room chat">
              <ChatIcon />
            </button>
          </div>
        </div>
      </div>

      {showLeavePrompt ? (
        <div className="mb-6 flex flex-col gap-4 rounded-3xl border border-amber-400/40 bg-amber-500/10 px-5 py-4 text-sm text-amber-100 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="font-semibold text-white">A player has left this room.</p>
            <p className="mt-1">Room not full. The timer is paused. Leave this room now and it will be deleted.</p>
          </div>
          <button type="button" onClick={() => navigate("/")} className="rounded-2xl bg-amber-400 px-4 py-3 text-sm font-medium text-slate-950 transition hover:bg-amber-300">
            Leave Room
          </button>
        </div>
      ) : null}

      {roomNotice ? <div className="mb-6 rounded-3xl border border-amber-400/40 bg-amber-500/10 px-5 py-4 text-sm text-amber-100">{roomNotice}</div> : null}
      {roomError ? <div className="mb-6 rounded-3xl border border-rose-400/40 bg-rose-500/10 px-5 py-4 text-sm text-rose-100">{roomError}</div> : null}
      {isRoomFull ? <div className="mb-6 rounded-3xl border border-amber-400/40 bg-amber-500/10 px-5 py-4 text-sm text-amber-100">This room already has two users. Try another room ID or create a new room.</div> : null}

      <div className="grid flex-1 gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <section className="panel flex min-h-[760px] flex-col overflow-hidden">
          <div className="border-b border-white/10 px-5 py-4">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Question</p>
                <h2 className="mt-2 text-2xl font-semibold text-white">{selectedQuestion?.title ?? "Loading question..."}</h2>
                <p className="mt-1 text-sm text-brand-100">{selectedQuestion?.difficulty}</p>
              </div>
              <label className="text-sm text-slate-300">
                <span className="mb-2 block text-xs uppercase tracking-[0.2em] text-slate-400">Question Bank</span>
                <select value={selectedQuestion?.id ?? ""} onChange={(event) => selectQuestion(event.target.value)} disabled={!canSelectQuestion} className="w-full rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 text-white outline-none transition focus:border-brand-500 disabled:cursor-not-allowed disabled:opacity-60">
                  {questionList.map((question) => (
                    <option key={question.id} value={question.id}>{question.title} ({question.difficulty})</option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 text-sm leading-7 text-slate-300">
            <div>
              <h3 className="text-base font-semibold text-white">Description</h3>
              <p className="mt-3 whitespace-pre-line">{selectedQuestion?.description}</p>
            </div>
            <VisibleTestList selectedQuestion={selectedQuestion} runResult={runResult} />
          </div>
        </section>

        <section className="flex min-h-[760px] flex-col gap-6">
          <div className="panel relative flex min-h-[520px] flex-col overflow-hidden">
            <div className="border-b border-white/10 px-5 py-4">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Your Workspace</p>
                  <h2 className="mt-2 text-xl font-semibold text-white">{LANGUAGE_LABELS[myLanguage]}</h2>
                </div>
                <div className="flex gap-2">
                  <select value={myLanguage} onChange={(event) => changeLanguage(event.target.value)} disabled={isMatchComplete} className="rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 text-white outline-none transition focus:border-brand-500 disabled:cursor-not-allowed disabled:opacity-60">
                    {Object.entries(LANGUAGE_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                  </select>
                </div>
              </div>
            </div>

            <div className="relative flex-1">
              {!isRunning ? <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-slate-950/55 px-6 text-center text-sm text-slate-200">Start the duel to begin writing code.</div> : null}
              <Editor
                height="100%"
                language={editorLanguage(myLanguage)}
                theme="vs-dark"
                value={myCode}
                onChange={(value) => {
                  updateMyCode(value ?? "");
                }}
                options={{
                  minimap: { enabled: false },
                  fontSize: 14,
                  roundedSelection: true,
                  scrollBeyondLastLine: false,
                  readOnly: myEditorLocked
                }}
              />
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
            <RunResultPanel runResult={runResult} selectedQuestion={selectedQuestion} />
            <div className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <PlayerCard label="You" player={myPlayer} />
                <PlayerCard label="Partner" player={partnerPlayer} />
                <SubmissionCard title="You" submission={mySubmission} />
                <SubmissionCard title="Partner" submission={partnerSubmission} />
              </div>
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={() => setIsLeaderboardOpen(true)} className="inline-flex items-center gap-2 rounded-2xl border border-white/10 px-4 py-3 text-sm font-medium text-white transition hover:border-brand-500 hover:bg-white/5"><TrophyIcon /><span>Open leaderboard</span></button>
              </div>
            </div>
          </div>
        </section>
      </div>

      <LeaderboardDrawer isOpen={isLeaderboardOpen} isLoading={isLoadingLeaderboard} errorMessage={leaderboardError} leaderboard={leaderboard} onClose={() => setIsLeaderboardOpen(false)} />
      <ChatDrawer isOpen={isChatOpen} role={role} messages={messages} chatDraft={chatDraft} setChatDraft={setChatDraft} onClose={() => setIsChatOpen(false)} onSend={handleSendChat} />
      {isMatchComplete ? (
        <MatchResultModal
          role={role}
          winner={duelWinner}
          mySubmission={mySubmission}
          partnerSubmission={partnerSubmission}
          ratingChanges={ratingChanges}
          ranked={ranked}
          onLeave={handleLeaveRoom}
        />
      ) : null}
    </AppShell>
  );
}

export default RoomPage;
