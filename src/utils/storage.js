/**
 * Read JSON from localStorage.
 * @template T
 * @param {string} key
 * @param {T} fallback
 * @returns {T}
 */
export function readJson (key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return /** @type {T} */ (JSON.parse(raw))
  } catch {
    return fallback
  }
}

/**
 * Write JSON to localStorage.
 * @param {string} key
 * @param {any} value
 */
export function writeJson (key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}
