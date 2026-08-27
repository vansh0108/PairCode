import { useEffect } from "react";
import api from "../lib/api";
import { clearBrowserAuthState, getStoredAuthSession } from "../lib/auth";
import {
  isFirebaseConfigured,
  isFirebaseSessionInvalid,
  isFirebaseUserDeleted,
  reloadFirebaseUserSession,
  signOutFirebaseUser,
  subscribeToFirebaseSession
} from "../lib/firebase";

const SESSION_CHECK_INTERVAL_MS = 30000;

function AuthSessionSync() {
  useEffect(() => {
    if (!isFirebaseConfigured || typeof window === "undefined") {
      return undefined;
    }

    let isDisposed = false;
    let isCleaningUp = false;

    const clearLocalGoogleSession = async () => {
      if (isDisposed || isCleaningUp) {
        return;
      }

      isCleaningUp = true;

      try {
        await signOutFirebaseUser();
      } catch {
        // Ignore client sign-out errors during forced cleanup.
      }

      clearBrowserAuthState();

      if (!isDisposed) {
        window.location.replace("/");
      }
    };

    const removeDeletedGoogleUser = async () => {
      if (isDisposed || isCleaningUp) {
        return;
      }

      isCleaningUp = true;
      const session = getStoredAuthSession();
      const email = String(session?.user?.email ?? "").trim().toLowerCase();

      if (email) {
        try {
          await api.post("/auth/google/session-ended", { email });
        } catch {
          // Continue local cleanup even if backend cleanup fails.
        }
      }

      try {
        await signOutFirebaseUser();
      } catch {
        // Ignore client sign-out errors during forced cleanup.
      }

      clearBrowserAuthState();

      if (!isDisposed) {
        window.location.replace("/");
      }
    };

    const validateSession = async () => {
      const session = getStoredAuthSession();

      if (session?.provider !== "google") {
        return;
      }

      try {
        const firebaseUser = await reloadFirebaseUserSession();

        if (!firebaseUser) {
          await clearLocalGoogleSession();
          return;
        }

        await firebaseUser.getIdToken(true);
      } catch (error) {
        if (isFirebaseUserDeleted(error)) {
          await removeDeletedGoogleUser();
          return;
        }

        if (isFirebaseSessionInvalid(error)) {
          await clearLocalGoogleSession();
        }
      }
    };

    const unsubscribe = subscribeToFirebaseSession((firebaseUser) => {
      const session = getStoredAuthSession();

      if (session?.provider !== "google") {
        return;
      }

      if (!firebaseUser) {
        void clearLocalGoogleSession();
        return;
      }

      void validateSession();
    });

    const intervalId = window.setInterval(() => {
      void validateSession();
    }, SESSION_CHECK_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void validateSession();
      }
    };

    const handleWindowFocus = () => {
      void validateSession();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleWindowFocus);
    void validateSession();

    return () => {
      isDisposed = true;
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleWindowFocus);
      unsubscribe();
    };
  }, []);

  return null;
}

export default AuthSessionSync;
