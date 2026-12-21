export function readStoredHistory(key, fallbackHistory = []) {
  const fallback = Array.isArray(fallbackHistory) ? fallbackHistory : [];
  try {
    const raw = localStorage.getItem(key);
    if (raw == null) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function appendInventorySession(key, session, fallbackHistory = []) {
  const updatedHistory = [...readStoredHistory(key, fallbackHistory), session];
  localStorage.setItem(key, JSON.stringify(updatedHistory));
  return updatedHistory;
}
