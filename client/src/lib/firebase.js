import {
  GoogleAuthProvider,
  getAuth,
  onIdTokenChanged,
  reload,
  signInWithPopup,
  signOut
} from "firebase/auth";
import { getApp, getApps, initializeApp } from "firebase/app";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? "",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? "",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? "",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? "",
  appId: import.meta.env.VITE_FIREBASE_APP_ID ?? ""
};

const isFirebaseConfigured = Object.values(firebaseConfig).every(Boolean);

const firebaseApp = isFirebaseConfigured
  ? (getApps().length ? getApp() : initializeApp(firebaseConfig))
  : null;

const firebaseAuth = firebaseApp ? getAuth(firebaseApp) : null;
const googleProvider = firebaseApp ? new GoogleAuthProvider() : null;

googleProvider?.setCustomParameters({ prompt: "select_account" });

async function signInWithGooglePopup() {
  if (!firebaseAuth || !googleProvider) {
    throw new Error("Google login is not configured for this client.");
  }

  const result = await signInWithPopup(firebaseAuth, googleProvider);
  const idToken = await result.user.getIdToken();

  return {
    idToken,
    user: result.user
  };
}

function subscribeToFirebaseSession(listener) {
  if (!firebaseAuth) {
    return () => {};
  }

  return onIdTokenChanged(firebaseAuth, listener);
}

async function reloadFirebaseUserSession() {
  if (!firebaseAuth?.currentUser) {
    return null;
  }

  await reload(firebaseAuth.currentUser);
  return firebaseAuth.currentUser;
}

async function signOutFirebaseUser() {
  if (!firebaseAuth) {
    return;
  }

  await signOut(firebaseAuth);
}

function getFirebaseAuthErrorCode(error) {
  return String(error?.code ?? "");
}

function isFirebaseUserDeleted(error) {
  return getFirebaseAuthErrorCode(error) === "auth/user-not-found";
}

function isFirebaseSessionInvalid(error) {
  return [
    "auth/user-token-expired",
    "auth/invalid-user-token",
    "auth/user-disabled"
  ].includes(getFirebaseAuthErrorCode(error));
}

export {
  firebaseAuth,
  isFirebaseConfigured,
  isFirebaseSessionInvalid,
  isFirebaseUserDeleted,
  reloadFirebaseUserSession,
  signInWithGooglePopup,
  signOutFirebaseUser,
  subscribeToFirebaseSession
};
