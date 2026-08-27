import { useEffect } from "react";

function formatChatTime(value) {
  if (!value) {
    return "";
  }

  return new Date(value).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });
}

function ChatDrawer({ isOpen, role, messages, chatDraft, setChatDraft, onClose, onSend }) {
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const container = document.getElementById("paircode-chat-scroll");

    if (container) {
      container.scrollTop = container.scrollHeight;
    }

    return undefined;
  }, [isOpen, messages]);

  return (
    <div className={`fixed inset-0 z-[60] transition ${isOpen ? "pointer-events-auto" : "pointer-events-none"}`}>
      <div
        className={`absolute inset-0 bg-slate-950/65 transition ${isOpen ? "opacity-100" : "opacity-0"}`}
        onClick={onClose}
      />
      <aside className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-white/10 bg-slate-950 shadow-2xl shadow-black/40 transition duration-300 ${isOpen ? "translate-x-0" : "translate-x-full"}`}>
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Room Chat</p>
            <h2 className="mt-2 text-2xl font-semibold text-white">Discuss the problem</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-white/10 px-4 py-2 text-sm text-slate-200 transition hover:bg-white/5"
          >
            Close
          </button>
        </div>

        <div id="paircode-chat-scroll" className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
          {messages.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/10 bg-slate-900/50 px-4 py-5 text-sm text-slate-400">
              No messages yet. Start the discussion here.
            </div>
          ) : null}

          {messages.map((message) => {
            const isMine = message.role === role;

            return (
              <div key={message.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] rounded-3xl px-4 py-3 text-sm ${isMine ? "bg-brand-500 text-white" : "bg-slate-900 text-slate-100"}`}>
                  <div className={`flex items-center gap-2 text-xs ${isMine ? "text-brand-50/80" : "text-slate-400"}`}>
                    <span>{isMine ? "You" : message.senderName}</span>
                    <span>{formatChatTime(message.createdAt)}</span>
                  </div>
                  <p className="mt-2 break-words leading-6">{message.text}</p>
                </div>
              </div>
            );
          })}
        </div>

        <form
          className="border-t border-white/10 px-5 py-4"
          onSubmit={(event) => {
            event.preventDefault();
            onSend();
          }}
        >
          <div className="flex gap-3">
            <input
              value={chatDraft}
              onChange={(event) => setChatDraft(event.target.value)}
              placeholder="Type a message..."
              className="flex-1 rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-3 text-sm text-white outline-none transition focus:border-brand-500"
            />
            <button
              type="submit"
              disabled={!chatDraft.trim()}
              className="rounded-2xl bg-brand-500 px-4 py-3 text-sm font-medium text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Send
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}

export default ChatDrawer;
