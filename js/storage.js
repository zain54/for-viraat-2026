/**
 * storage.js
 * ---------------------------------------------------------------------------
 * Remembers things between visits (localStorage): which letters have been
 * read, whether the final letter has been unlocked and revealed, whether the
 * visitor has been here before, and the music settings.
 *
 * If the browser blocks storage (some private modes) or a value is damaged,
 * reading simply returns the default, so the site works as a first visit.
 *
 * A new PROGRESS_VERSION in js/settings.js forgets the same progress for
 * every visitor (see applyProgressVersion).
 *
 * Development: open the site with ?resetprogress to forget the visitor and
 * letter progress (music settings are kept). The parameter is then removed
 * from the address, so a refresh doesn't reset again.
 */

const PREFIX = 'birthday:';

/** Everything that belongs to "progress"; cleared by ?resetprogress. */
export const PROGRESS_KEYS = ['visited', 'letters-read', 'final-unlocked', 'final-revealed'];

function storage() {
  try {
    return window.localStorage;
  } catch {
    return null; // access itself can throw when storage is disabled
  }
}

/**
 * Read a stored value.
 * @param {string} key
 * @param {*} fallback          returned when missing, unreadable or invalid
 * @param {(value) => boolean} [isValid]  reject values of the wrong shape
 */
export function readStored(key, fallback, isValid = () => true) {
  try {
    const raw = storage()?.getItem(PREFIX + key);
    if (raw === null || raw === undefined) return fallback;
    const value = JSON.parse(raw);
    return isValid(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

export function writeStored(key, value) {
  try {
    storage()?.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* storage full or unavailable: nothing to remember */
  }
}

export function removeStored(keys) {
  for (const key of keys) {
    try {
      storage()?.removeItem(PREFIX + key);
    } catch {
      /* ignore */
    }
  }
}

/**
 * PROGRESS_VERSION in js/settings.js: when it differs from the one this
 * browser last saw, forget the progress (but not the music settings).
 * Returns true if progress was reset.
 */
export function applyProgressVersion(version) {
  if (!version) return false;
  const seen = readStored('progress-version', null, (v) => typeof v === 'string');
  if (seen === version) return false;
  writeStored('progress-version', version);
  if (seen === null) return false; // first visit (or from before versions): nothing to undo
  removeStored(PROGRESS_KEYS);
  console.info(`[birthday] New edition (${seen} → ${version}): progress starts afresh.`);
  return true;
}

/** Handle ?resetprogress: clear progress and tidy the address bar. */
export function handleResetParameter() {
  const url = new URL(window.location.href);
  if (!url.searchParams.has('resetprogress')) return false;
  removeStored(PROGRESS_KEYS);
  url.searchParams.delete('resetprogress');
  try {
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
  } catch {
    /* some sandboxed contexts forbid it; harmless */
  }
  console.info('[birthday] Progress reset: this is a first visit again.');
  return true;
}
