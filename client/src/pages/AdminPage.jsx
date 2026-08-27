import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import AppShell from "../layouts/AppShell";
import api from "../lib/api";
import { clearStoredAuthSession, getStoredAuthSession, setStoredAuthSession } from "../lib/auth";

function AdminPage() {
  const navigate = useNavigate();
  const session = getStoredAuthSession();
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [ratingDrafts, setRatingDrafts] = useState({});
  const [isResetting, setIsResetting] = useState(false);

  const loadUsers = async () => {
    if (!session?.user?.isAdmin) {
      return;
    }

    setIsLoading(true);
    setErrorMessage("");

    try {
      const response = await api.get("/admin/users", {
        headers: {
          "x-user-email": session.user.email,
          "x-user-password": session.password
        }
      });

      setUsers(response.data.users ?? []);
      setRatingDrafts(
        Object.fromEntries((response.data.users ?? []).map((user) => [user.id, String(user.rating)]))
      );
    } catch (error) {
      setErrorMessage(error.response?.data?.message ?? "Unable to load admin data.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  if (!session?.user?.isAdmin) {
    return <Navigate to="/" replace />;
  }

  const updateRating = async (userId) => {
    try {
      setErrorMessage("");
      const response = await api.patch(
        `/admin/users/${userId}/rating`,
        {
          rating: Number(ratingDrafts[userId] ?? 0)
        },
        {
          headers: {
            "x-user-email": session.user.email,
            "x-user-password": session.password
          }
        }
      );

      const updatedUser = response.data.user;
      setUsers((currentUsers) => currentUsers.map((user) => (user.id === updatedUser.id ? { ...user, rating: updatedUser.rating } : user)));
      if (updatedUser.id === session.user.id) {
        setStoredAuthSession({
          ...session,
          user: updatedUser
        });
      }
    } catch (error) {
      setErrorMessage(error.response?.data?.message ?? "Unable to update rating.");
    }
  };

  const resetAll = async () => {
    try {
      setIsResetting(true);
      setErrorMessage("");
      const response = await api.post(
        "/admin/reset",
        {},
        {
          headers: {
            "x-user-email": session.user.email,
            "x-user-password": session.password
          }
        }
      );

      setStoredAuthSession({
        ...session,
        user: response.data.admin
      });
      await loadUsers();
    } catch (error) {
      setErrorMessage(error.response?.data?.message ?? "Unable to reset data.");
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <AppShell>
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.22em] text-brand-100/80">Admin Control</p>
          <h1 className="text-4xl font-semibold text-white">Special permissions dashboard</h1>
          <p className="mt-2 text-sm text-slate-400">
            Total IDs: {users.length}. Review current ratings, reset user data, or update a specific rating.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="rounded-2xl border border-white/10 px-4 py-3 text-sm text-slate-200 transition hover:border-brand-500 hover:bg-white/5"
          >
            Back home
          </button>
          <button
            type="button"
            onClick={() => {
              clearStoredAuthSession();
              navigate("/");
            }}
            className="rounded-2xl border border-white/10 px-4 py-3 text-sm text-slate-200 transition hover:border-brand-500 hover:bg-white/5"
          >
            Logout
          </button>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={resetAll}
          disabled={isResetting}
          className="rounded-2xl bg-rose-500 px-4 py-3 text-sm font-medium text-white transition hover:bg-rose-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isResetting ? "Resetting..." : "Reset All By Deleting Users"}
        </button>
      </div>

      {errorMessage ? (
        <div className="mb-6 rounded-3xl border border-rose-400/40 bg-rose-500/10 px-5 py-4 text-sm text-rose-100">
          {errorMessage}
        </div>
      ) : null}

      <div className="panel overflow-hidden">
        <div className="grid grid-cols-[1.2fr_1fr_140px_140px] border-b border-white/10 px-6 py-4 text-sm uppercase tracking-[0.18em] text-slate-400">
          <span>Email</span>
          <span>Name</span>
          <span className="text-right">Rating</span>
          <span className="text-right">Action</span>
        </div>

        {isLoading ? <div className="px-6 py-8 text-slate-300">Loading users...</div> : null}
        {!isLoading && users.length === 0 ? <div className="px-6 py-8 text-slate-300">No users found.</div> : null}

        {!isLoading
          ? users.map((user) => (
              <div
                key={user.id}
                className="grid grid-cols-[1.2fr_1fr_140px_140px] items-center gap-4 border-b border-white/5 px-6 py-4 text-sm text-slate-200 last:border-b-0"
              >
                <span className="break-all">{user.email}</span>
                <span>{user.name || "-"}</span>
                <input
                  type="number"
                  min="0"
                  value={ratingDrafts[user.id] ?? "0"}
                  onChange={(event) => setRatingDrafts((current) => ({ ...current, [user.id]: event.target.value }))}
                  className="w-full rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-2 text-right text-white outline-none transition focus:border-brand-500"
                />
                <button
                  type="button"
                  onClick={() => updateRating(user.id)}
                  className="rounded-2xl border border-white/10 px-4 py-2 text-sm font-medium text-white transition hover:border-brand-500 hover:bg-white/5"
                >
                  Set rating
                </button>
              </div>
            ))
          : null}
      </div>
    </AppShell>
  );
}

export default AdminPage;
