import { readJson, writeJson } from '../../utils/storage.js'

const KEY = 'pwd.chat.username'

export function getUsername() {
  return readJson(KEY, '')
}

export function setUsername(name) {
  writeJson(KEY, String(name ?? '').trim())
}
