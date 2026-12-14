// Small browser helpers shared across core and hub tools (published as /assets/core/browser.js):
// safe localStorage access (never throws in private mode or when storage is full) and Screen Wake Lock
// with automatic re-acquire when the tab returns to the foreground.

/** Reads a string from localStorage, returning `fallback` when unavailable or missing. */
export function readStorage(key, fallback = null) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : value;
  } catch {
    return fallback;
  }
}

/** Writes a string to localStorage; silently ignores blocked or full storage. */
export function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/** Reads and parses JSON from localStorage, returning `fallback` on missing or invalid data. */
export function readJson(key, fallback = null) {
  const raw = readStorage(key);
  if (raw === null) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed === null ? fallback : parsed;
  } catch {
    return fallback;
  }
}

/** Serializes `value` as JSON into localStorage; silently ignores blocked or full storage. */
export function writeJson(key, value) {
  return writeStorage(key, JSON.stringify(value));
}

/**
 * Keeps the screen awake while `acquire()` is active, if the browser supports Screen Wake Lock.
 * Automatically re-requests the lock when the page becomes visible again.
 */
export function createWakeLock() {
  let lock = null;
  let wanted = false;
  let pending = false;

  function request() {
    if (!wanted || lock || pending) return;
    if (typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
    pending = true;
    navigator.wakeLock
      .request("screen")
      .then((sentinel) => {
        pending = false;
        if (!wanted) {
          sentinel.release().catch(() => {});
          return;
        }
        lock = sentinel;
        sentinel.addEventListener("release", () => {
          if (lock === sentinel) lock = null;
        });
      })
      .catch(() => {
        pending = false;
      });
  }

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && wanted) request();
    });
  }

  return {
    acquire() {
      wanted = true;
      request();
    },
    release() {
      wanted = false;
      if (lock) {
        const current = lock;
        lock = null;
        current.release().catch(() => {});
      }
    },
    active: () => Boolean(lock),
  };
}
