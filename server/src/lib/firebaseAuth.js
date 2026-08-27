import { createRemoteJWKSet, jwtVerify } from "jose";
import env from "../config/env.js";

const FIREBASE_ISSUER_BASE = "https://securetoken.google.com";
const firebaseJwks = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com")
);

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function verifyFirebaseIdToken(idToken) {
  if (!env.firebaseProjectId) {
    throw createHttpError(500, "Firebase Google login is not configured on the server.");
  }

  if (!idToken) {
    throw createHttpError(400, "Google ID token is required.");
  }

  try {
    const { payload } = await jwtVerify(idToken, firebaseJwks, {
      issuer: `${FIREBASE_ISSUER_BASE}/${env.firebaseProjectId}`,
      audience: env.firebaseProjectId
    });

    return {
      uid: String(payload.user_id ?? payload.sub ?? ""),
      email: String(payload.email ?? "").trim().toLowerCase(),
      name: String(payload.name ?? "").trim(),
      emailVerified: Boolean(payload.email_verified),
      picture: String(payload.picture ?? "")
    };
  } catch {
    throw createHttpError(401, "Invalid Google sign-in token.");
  }
}

export { verifyFirebaseIdToken };
