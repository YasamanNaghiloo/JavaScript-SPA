/**
 * Storage module for the chat application.
 * Handles saving and retrieving user preferences using local storage.
 */
const USERNAME_KEY = 'pwd.chat.username'
const CHANNEL_KEY = 'pwd.chat.channel'

/**
 * retrieves the stored username from local storage.
 * @returns {string | null} the stored username, or null if not set.
 */
export function getUsername () {
  return localStorage.getItem(USERNAME_KEY)
}

/**
 * saves the given username to local storage.
 * @param {string} username - the username to save.
 */
export function setUsername (username) {
  localStorage.setItem(USERNAME_KEY, username)
}

/**
 * retrieves the stored chat channel from local storage.
 * defaults to 'public' if no channel is currently stored.
 * @returns {string} the stored channel name.
 */
export function getChannel () {
  return localStorage.getItem(CHANNEL_KEY) || 'public'
}

/**
 * saves the given channel to local storage.
 * @param {string} channel - the channel to save.
 */
export function setChannel (channel) {
  localStorage.setItem(CHANNEL_KEY, channel)
}
