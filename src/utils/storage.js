/**
 * JSON storage utility module.
 * handles safe reading and writing of JSON data to local storage.
 */

/**
 * reads and parses a JSON value from local storage safely.
 * returns a provided fallback value if the key does not exist or parsing fails.
 *
 * @template T
 * @param {string} key - the local storage key to read.
 * @param {T} fallback - the default value to return if parsing fails or data is missing.
 * @returns {T} the parsed data or the fallback value.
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
 * serializes and writes a value to local storage as a JSON string.
 *
 * @param {string} key - the local storage key to write to.
 * @param {any} value - the data to serialize and store.
 */
export function writeJson (key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}
