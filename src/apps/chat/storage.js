const USERNAME_KEY = 'pwd.chat.username'
const CHANNEL_KEY = 'pwd.chat.channel'

/**
 * @returns {string | null}
 */
export function getUsername () {
  return localStorage.getItem(USERNAME_KEY)
}

/**
 * @param {string} username
 */
export function setUsername (username) {
  localStorage.setItem(USERNAME_KEY, username)
}

/**
 * @returns {string}
 */
export function getChannel () {
  return localStorage.getItem(CHANNEL_KEY) || 'public'
}

/**
 * @param {string} channel
 */
export function setChannel (channel) {
  localStorage.setItem(CHANNEL_KEY, channel)
}
