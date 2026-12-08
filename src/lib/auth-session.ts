const SESSION_KEY = "facilitycare-session-v1";
const SESSION_COOKIE = "sf_uid";
const SESSION_MAX_AGE = 60 * 60 * 24 * 30;

function cookieAttributes(maxAge: number): string {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  return `; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}

/** User id saved outside the workspace blob so a refresh can restore a session even if that blob was overwritten. */
export function readSessionMarker(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { userId?: unknown };
      if (typeof parsed.userId === "string" && parsed.userId) return parsed.userId;
    }
  } catch {
    // Fall through to the cookie when storage is unreadable.
  }
  const match = document.cookie.match(/(?:^|; )sf_uid=([^;]*)/);
  if (!match?.[1]) return null;
  try {
    return decodeURIComponent(match[1]) || null;
  } catch {
    return null;
  }
}

export function writeSessionMarker(userId: string): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ userId }));
  } catch {
    // Ignore quota or private-mode storage failures; the cookie still records the session.
  }
  document.cookie = `${SESSION_COOKIE}=${encodeURIComponent(userId)}${cookieAttributes(SESSION_MAX_AGE)}`;
}

export function clearSessionMarker(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore storage access errors.
  }
  document.cookie = `${SESSION_COOKIE}=${cookieAttributes(0)}`;
}
