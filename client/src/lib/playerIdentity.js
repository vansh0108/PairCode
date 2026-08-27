export const PLAYER_EMAIL_STORAGE_KEY = "paircode.playerEmail";

function normalizePlayerEmail(value) {
  return value.trim().toLowerCase();
}

function isValidPlayerEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizePlayerEmail(value));
}

function generateGuestEmail() {
  return `guest-${crypto.randomUUID().slice(0, 8)}@paircode.dev`;
}

function getStoredPlayerEmail() {
  if (typeof window === "undefined") {
    return "";
  }

  return normalizePlayerEmail(window.localStorage.getItem(PLAYER_EMAIL_STORAGE_KEY) ?? "");
}

function getOrCreatePlayerEmail() {
  const existingEmail = getStoredPlayerEmail();

  if (existingEmail) {
    return existingEmail;
  }

  const guestEmail = generateGuestEmail();
  setStoredPlayerEmail(guestEmail);
  return guestEmail;
}

function setStoredPlayerEmail(value) {
  if (typeof window === "undefined") {
    return;
  }

  const normalizedEmail = normalizePlayerEmail(value);
  window.localStorage.setItem(PLAYER_EMAIL_STORAGE_KEY, normalizedEmail);
}

export {
  generateGuestEmail,
  getOrCreatePlayerEmail,
  getStoredPlayerEmail,
  isValidPlayerEmail,
  normalizePlayerEmail,
  setStoredPlayerEmail
};
