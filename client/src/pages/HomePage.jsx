import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import RoomForm from "../components/RoomForm";
import AppShell from "../layouts/AppShell";
import api from "../lib/api";
import { signInWithGooglePopup, isFirebaseConfigured } from "../lib/firebase";
import {
  getStoredAuthSession,
  setStoredAuthSession
} from "../lib/auth";
import { generateRoomId, normalizeRoomId } from "../lib/roomId";

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value ?? "").trim().toLowerCase());
}

function HomePage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roomId, setRoomId] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [backendStatus, setBackendStatus] = useState("checking");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isMatchmaking, setIsMatchmaking] = useState(false);
  const [formError, setFormError] = useState("");
  const [helperMessage, setHelperMessage] = useState("");
  const [authProvider, setAuthProvider] = useState("password");
  const [sessionUser, setSessionUser] = useState(null);
  const matchmakingIntervalRef = useRef(null);
  const matchmakingEntryTimeoutRef = useRef(null);
  const matchmakingCountdownIntervalRef = useRef(null);

  useEffect(() => {
    let isMounted = true;
    const storedSession = getStoredAuthSession();

    if (storedSession?.user?.email) {
      setEmail(storedSession.user.email);
      setPassword(storedSession.provider === "password" ? storedSession.password ?? "" : "");
      setName(storedSession.user.name ?? "");
      setAuthProvider(storedSession.provider ?? "password");
      setSessionUser(storedSession.user);
    }

    const checkHealth = async () => {
      if (!isMounted) {
        return;
      }

      setBackendStatus((current) => (current === "online" ? current : "checking"));

      try {
        await api.get("/health");

        if (isMounted) {
          setBackendStatus("online");
        }
      } catch {
        if (isMounted) {
          setBackendStatus("offline");
        }
      }
    };

    checkHealth();
    const intervalId = window.setInterval(checkHealth, 10000);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (matchmakingIntervalRef.current) {
        window.clearInterval(matchmakingIntervalRef.current);
      }
      if (matchmakingEntryTimeoutRef.current) {
        window.clearTimeout(matchmakingEntryTimeoutRef.current);
      }
      if (matchmakingCountdownIntervalRef.current) {
        window.clearInterval(matchmakingCountdownIntervalRef.current);
      }
    };
  }, []);

  const normalizedEmail = String(email ?? "").trim().toLowerCase();
  const hasGoogleSession =
    authProvider === "google" && Boolean(sessionUser?.email) && sessionUser.email === normalizedEmail;
  const isAuthenticated = Boolean(sessionUser?.email) && sessionUser.email === normalizedEmail;
  const canAuthenticate = isValidEmail(email) && (password.trim().length > 0 || hasGoogleSession);
  const canCreateRoom = isAuthenticated;
  const canJoinRoom = isAuthenticated && Boolean(normalizeRoomId(roomId));
  const canFindMatch = isAuthenticated;
  const canRegister = name.trim().length > 0 && isValidEmail(email) && password.trim().length > 0;

  const persistSession = (user, provider, nextPassword = "") => {
    setStoredAuthSession({
      user,
      provider,
      password: provider === "password" ? nextPassword : ""
    });
    setSessionUser(user);
    setAuthProvider(provider);
  };

  const login = async () => {
    const response = await api.post("/auth/login", {
      email,
      password
    });

    persistSession(response.data.user, "password", password);
    return response.data.user;
  };

  const authenticateCurrentUser = async () => {
    if (isAuthenticated && sessionUser) {
      return sessionUser;
    }

    return login();
  };

  const onLogin = async () => {
    try {
      setIsSubmitting(true);
      setFormError("");
      setHelperMessage("");
      const user = await authenticateCurrentUser();

      if (user.isAdmin) {
        navigate("/admin");
        return;
      }

      setHelperMessage("Login successful. Choose what you want to do next.");
    } catch (error) {
      setFormError(error.response?.data?.message ?? error.message ?? "Unable to log in.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const onCreateRoom = async () => {
    try {
      setIsSubmitting(true);
      setFormError("");
      setHelperMessage("");
      const user = sessionUser;

      if (user.isAdmin) {
        navigate("/admin");
        return;
      }

      navigate(`/room/${generateRoomId()}`);
    } catch (error) {
      setFormError(error.response?.data?.message ?? error.message ?? "Unable to log in.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const onJoinRoom = async () => {
    const normalizedRoomId = normalizeRoomId(roomId);

    if (!normalizedRoomId) {
      return;
    }

    try {
      setIsSubmitting(true);
      setFormError("");
      setHelperMessage("");
      const user = sessionUser;

      if (user.isAdmin) {
        navigate("/admin");
        return;
      }

      navigate(`/room/${normalizedRoomId}`);
    } catch (error) {
      setFormError(error.response?.data?.message ?? error.message ?? "Unable to log in.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const scheduleMatchedRoomEntry = (roomId, entryAt) => {
    const entryTime = Number(entryAt ?? Date.now());

    if (matchmakingCountdownIntervalRef.current) {
      window.clearInterval(matchmakingCountdownIntervalRef.current);
      matchmakingCountdownIntervalRef.current = null;
    }

    if (matchmakingEntryTimeoutRef.current) {
      window.clearTimeout(matchmakingEntryTimeoutRef.current);
      matchmakingEntryTimeoutRef.current = null;
    }

    const updateCountdownMessage = () => {
      const remainingSeconds = Math.min(3, Math.max(1, Math.ceil((entryTime - Date.now()) / 1000)));
      setHelperMessage(`Matched. Entering in ${remainingSeconds}...`);
    };

    updateCountdownMessage();
    matchmakingCountdownIntervalRef.current = window.setInterval(updateCountdownMessage, 250);
    matchmakingEntryTimeoutRef.current = window.setTimeout(() => {
      if (matchmakingCountdownIntervalRef.current) {
        window.clearInterval(matchmakingCountdownIntervalRef.current);
        matchmakingCountdownIntervalRef.current = null;
      }

      matchmakingEntryTimeoutRef.current = null;
      setIsMatchmaking(false);
      navigate(`/room/${roomId}`);
    }, Math.max(0, entryTime - Date.now()));
  };

  const joinMatchmaking = async (user) => {
    const response = await api.post("/matchmaking/join", {
      email: user.email
    });

    if (response.data.status === "matched" && response.data.roomId) {
      if (matchmakingIntervalRef.current) {
        window.clearInterval(matchmakingIntervalRef.current);
        matchmakingIntervalRef.current = null;
      }

      scheduleMatchedRoomEntry(response.data.roomId, response.data.entryAt);
      return true;
    }

    setHelperMessage("Waiting for a similar-rated player...");
    return false;
  };

  const onFindMatch = async () => {
    try {
      setIsSubmitting(true);
      setFormError("");
      setHelperMessage("");
      const user = sessionUser;

      if (user.isAdmin) {
        navigate("/admin");
        return;
      }

      setIsMatchmaking(true);
      const matched = await joinMatchmaking(user);

      if (!matched) {
        matchmakingIntervalRef.current = window.setInterval(() => {
          joinMatchmaking(user).catch((error) => {
            setFormError(error.response?.data?.message ?? "Unable to continue matchmaking.");
            setIsMatchmaking(false);
            window.clearInterval(matchmakingIntervalRef.current);
            matchmakingIntervalRef.current = null;
          });
        }, 1000);
      }
    } catch (error) {
      setIsMatchmaking(false);
      setFormError(error.response?.data?.message ?? error.message ?? "Unable to start matchmaking.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const onCancelMatchmaking = async () => {
    if (matchmakingIntervalRef.current) {
      window.clearInterval(matchmakingIntervalRef.current);
      matchmakingIntervalRef.current = null;
    }
    if (matchmakingEntryTimeoutRef.current) {
      window.clearTimeout(matchmakingEntryTimeoutRef.current);
      matchmakingEntryTimeoutRef.current = null;
    }
    if (matchmakingCountdownIntervalRef.current) {
      window.clearInterval(matchmakingCountdownIntervalRef.current);
      matchmakingCountdownIntervalRef.current = null;
    }

    setIsMatchmaking(false);
    setHelperMessage("");

    try {
      await api.post("/matchmaking/leave", { email });
    } catch {
      setFormError("Matchmaking was cancelled locally, but the server may still clear it shortly.");
    }
  };

  const onRegister = async () => {
    try {
      setIsSubmitting(true);
      setFormError("");
      setHelperMessage("");

      await api.post("/auth/register", {
        name,
        email,
        password
      });

      setIsRegistering(false);
      setName("");
      setAuthProvider("password");
      setSessionUser(null);
      setHelperMessage("Registration complete. Login with your email and password to continue.");
    } catch (error) {
      setFormError(error.response?.data?.message ?? "Unable to register.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const onGoogleLogin = async () => {
    try {
      setIsSubmitting(true);
      setFormError("");
      setHelperMessage("");

      const { idToken, user: firebaseUser } = await signInWithGooglePopup();
      const response = await api.post("/auth/google", { idToken });
      const user = response.data.user;

      setName(user.name ?? firebaseUser.displayName ?? "");
      setEmail(user.email ?? firebaseUser.email ?? "");
      setPassword("");
      persistSession(user, "google");
      setHelperMessage("Signed in with Google. You can now create or join a room.");
    } catch (error) {
      setFormError(error.response?.data?.message ?? error.message ?? "Google sign-in failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEmailChange = (value) => {
    const nextEmail = String(value ?? "");
    setEmail(nextEmail);

    if (authProvider === "google" && sessionUser?.email && sessionUser.email !== nextEmail.trim().toLowerCase()) {
      setAuthProvider("password");
    }
  };

  const handlePasswordChange = (value) => {
    setPassword(value);

    if (authProvider === "google" && value.trim()) {
      setAuthProvider("password");
    }
  };

  return (
    <AppShell>
      <div className="grid flex-1 items-center gap-10 py-8 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="space-y-8">
          <div className="max-w-2xl space-y-5">
            <h1 className="text-5xl font-bold tracking-tight text-white sm:text-6xl">
              Sharpen your edge in live head-to-head coding battles.
            </h1>
            <p className="text-lg text-slate-300">
              Pick your room, bring your best solution, and race your opponent with fast feedback,
              live collaboration, and a leaderboard worth climbing.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {[
              "Solve under pressure with a real duel clock.",
              "Talk strategy mid-match without leaving the room.",
              "Climb the ranks one clean submission at a time."
            ].map((item) => (
              <div key={item} className="panel p-4 text-sm text-slate-200">
                {item}
              </div>
            ))}
          </div>

          {isAuthenticated && sessionUser?.id ? (
            <div className="flex flex-wrap gap-3">
              <Link
                to="/leaderboard"
                className="inline-flex rounded-2xl border border-white/10 px-4 py-3 text-sm font-medium text-white transition hover:border-brand-500 hover:bg-white/5"
              >
                View leaderboard
              </Link>
              <Link
                to={`/dashboard/${sessionUser.id}`}
                className="inline-flex rounded-2xl border border-white/10 px-4 py-3 text-sm font-medium text-white transition hover:border-brand-500 hover:bg-white/5"
              >
                View dashboard
              </Link>
              <Link
                to="/sde-sheet"
                className="inline-flex rounded-2xl border border-white/10 px-4 py-3 text-sm font-medium text-white transition hover:border-brand-500 hover:bg-white/5"
              >
                SDE Sheet
              </Link>
            </div>
          ) : null}
        </section>

        <section className="flex justify-center lg:justify-end">
          <RoomForm
            name={name}
            setName={setName}
            email={email}
            setEmail={handleEmailChange}
            password={password}
            setPassword={handlePasswordChange}
            roomId={roomId}
            setRoomId={setRoomId}
            isRegistering={isRegistering}
            setIsRegistering={setIsRegistering}
            onCreateRoom={onCreateRoom}
            onJoinRoom={onJoinRoom}
            onLogin={onLogin}
            onFindMatch={onFindMatch}
            onCancelMatchmaking={onCancelMatchmaking}
            onRegister={onRegister}
            onGoogleLogin={onGoogleLogin}
            canCreateRoom={canCreateRoom}
            canJoinRoom={canJoinRoom}
            canAuthenticate={canAuthenticate}
            canFindMatch={canFindMatch}
            canRegister={canRegister}
            isAuthenticated={isAuthenticated}
            backendStatus={backendStatus}
            isSubmitting={isSubmitting}
            isMatchmaking={isMatchmaking}
            formError={formError}
            helperMessage={helperMessage}
            authProvider={authProvider}
            isGoogleAvailable={isFirebaseConfigured}
          />
        </section>
      </div>
    </AppShell>
  );
}

export default HomePage;
