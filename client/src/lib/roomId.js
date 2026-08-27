export function generateRoomId() {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 8);
}

export function normalizeRoomId(value) {
  return value.trim().toLowerCase();
}
