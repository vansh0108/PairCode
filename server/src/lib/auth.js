import { createHash } from "crypto";

const ADMIN_EMAIL = "admin@gmail.com";

function normalizeEmail(value) {
  return String(value ?? "").trim().toLowerCase();
}

function hashPassword(password) {
  return createHash("sha256").update(`paircode-auth:${String(password ?? "")}`).digest("hex");
}

function verifyPassword(password, passwordHash) {
  return hashPassword(password) === passwordHash;
}

function isAdminEmail(email) {
  return normalizeEmail(email) === ADMIN_EMAIL;
}

function serializeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    rating: user.rating,
    rankedMatches: user.rankedMatches ?? 0,
    wins: user.wins ?? 0,
    losses: user.losses ?? 0,
    draws: user.draws ?? 0,
    isAdmin: isAdminEmail(user.email)
  };
}

export { ADMIN_EMAIL, hashPassword, isAdminEmail, normalizeEmail, serializeUser, verifyPassword };
