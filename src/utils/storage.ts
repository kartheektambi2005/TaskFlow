/**
 * Small, defensive wrappers around localStorage and JSON.
 * localStorage can throw (private mode, blocked cookies, quota exceeded) and stored text can be
 * anything (edited by hand, written by an older version), so nothing here is allowed to throw.
 */

export type ParseResult = { ok: true; value: unknown } | { ok: false };

export function safeJsonParse(text: string): ParseResult {
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false };
  }
}

export type ReadResult = { ok: true; value: string | null } | { ok: false };

export function readStorage(key: string): ReadResult {
  try {
    return { ok: true, value: window.localStorage.getItem(key) };
  } catch {
    return { ok: false };
  }
}

/** Returns false when the value could not be saved (storage unavailable or full). */
export function writeStorage(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
