import { el } from '../../utils/dom.js'
import './chat.css'
import { createChatSocket } from './socket.js'
import { getUsername, setUsername, getChannel, setChannel } from './storage.js'

const API_KEY = 'eDBE76deU7L0H9mEBgxUKVR0VCnq0XBd'

/**
 * Chat app (supports multiple instances).
 */
export class ChatApp {
  constructor() {
    this.username = getUsername()
    this.channel = getChannel()

    /** @type {{type?: string, data?: string, username?: string, channel?: string}[]} */
    this.messages = []

    /** @type {ReturnType<typeof createChatSocket> | null} */
    this.client = null

    /** @type {HTMLElement | null} */
    this.root = null
    /** @type {HTMLElement | null} */
    this.messagesEl = null
    /** @type {HTMLTextAreaElement | null} */
    this.inputEl = null
    /** @type {HTMLElement | null} */
    this.statusEl = null
  }

  /**
   * @returns {HTMLElement}
   */
  render() {
    this.statusEl = el('div', { class: 'pwd-muted' }, 'Disconnected')

    const header = el('div', { class: 'pwd-row-wrap' },
      el('div', { class: 'pwd-muted' }, 'Chat (WebSocket)'),
      this.statusEl
    )

    // If no username yet: show a setup panel.
    const setupPanel = this.username ? null : this.#renderUsernameSetup()

    // Channel row (plus "Change username" button)
    const channelRow = this.#renderChannelRow()

    this.messagesEl = el('div', { class: 'pwd-card', style: { height: '230px', overflow: 'auto' } })
    this.#renderMessages()

    this.inputEl = /** @type {HTMLTextAreaElement} */ (el('textarea', {
      class: 'pwd-textarea',
      placeholder: 'Write a message…',
      onKeydown: (e) => this.#onInputKey(e)
    }))

    const sendBtn = el('button', {
      class: 'pwd-button',
      type: 'button',
      onClick: () => this.#send()
    }, 'Send')

    const composer = el('div', { class: 'pwd-row-wrap' },
      this.inputEl,
      sendBtn
    )

    this.root = el('div', {},
      header,
      el('div', { style: { height: '10px' } }),
      setupPanel,
      channelRow,
      el('div', { style: { height: '10px' } }),
      this.messagesEl,
      el('div', { style: { height: '10px' } }),
      composer
    )

    // Connect automatically if we already have a username
    if (this.username) this.#connect()

    return this.root
  }

  #renderUsernameSetup() {
    const input = /** @type {HTMLInputElement} */ (el('input', {
      class: 'pwd-input',
      placeholder: 'Choose a username (saved for next time)'
    }))

    const saveBtn = el('button', {
      class: 'pwd-button',
      type: 'button',
      onClick: () => {
        const name = input.value.trim()
        if (!name) return
        this.username = name
        setUsername(name)

        // Remove setup panel and connect
        this.root?.replaceChildren(this.render())
      }
    }, 'Save username')

    return el('div', { class: 'pwd-card' },
      el('div', { class: 'pwd-muted' }, 'First time here: set your username.'),
      el('div', { style: { height: '8px' } }),
      el('div', { class: 'pwd-row-wrap' }, input, saveBtn)
    )
  }

  // ✅ UPDATED: adds "Change username" so you can re-trigger first-start flow
  #renderChannelRow() {
    const channelInput = /** @type {HTMLInputElement} */ (el('input', {
      class: 'pwd-input',
      value: this.channel,
      placeholder: 'Channel (optional)'
    }))

    const applyBtn = el('button', {
      class: 'pwd-button',
      type: 'button',
      onClick: () => {
        const c = channelInput.value.trim() || 'public'
        this.channel = c
        setChannel(c)

        // reconnect with new channel (optional but consistent)
        this.#disconnect()
        if (this.username) this.#connect()
      }
    }, 'Use channel')

    const changeUserBtn = el('button', {
      class: 'pwd-button',
      type: 'button',
      onClick: () => {
        // Clear saved username so the next render shows the username prompt
        localStorage.removeItem('pwd.chat.username')
        this.username = null

        this.#disconnect()
        this.root?.replaceChildren(this.render())
      }
    }, 'Change username')

    return el('div', { class: 'pwd-row-wrap' },
      el('div', { class: 'pwd-muted' }, 'Channel:'),
      channelInput,
      applyBtn,
      changeUserBtn
    )
  }

  #connect() {
    if (this.client) return
    if (!this.username) return

    this.#setStatus('Connecting…')

    this.client = createChatSocket({
      key: API_KEY,
      username: this.username,
      channel: this.channel,
      onOpen: () => this.#setStatus(`Connected as ${this.username} (#${this.channel})`),
      onClose: () => this.#setStatus('Disconnected'),
      onError: () => this.#setStatus('Connection error'),
      onMessage: (msg) => this.#handleIncoming(msg)
    })
  }

  #disconnect() {
    if (!this.client) return
    this.client.close()
    this.client = null
    this.#setStatus('Disconnected')
  }

  #setStatus(text) {
    if (this.statusEl) this.statusEl.textContent = text
  }

  #handleIncoming(msg) {
    // Keep only the latest 20 since opening the chat window
    this.messages.push({
      type: msg.type,
      data: msg.data,
      username: msg.username,
      channel: msg.channel
    })

    if (this.messages.length > 20) {
      this.messages = this.messages.slice(this.messages.length - 20)
    }

    this.#renderMessages()
  }

  #renderMessages() {
    if (!this.messagesEl) return

    if (this.messages.length === 0) {
      this.messagesEl.replaceChildren(
        el('div', { class: 'pwd-muted' }, 'No messages yet.')
      )
      return
    }

    const nodes = this.messages.map((m) => {
      const who = m.username || 'Unknown'
      const chan = m.channel ? ` #${m.channel}` : ''
      const text = m.data ?? ''
      return el('div', { style: { padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.10)' } },
        el('div', { class: 'pwd-muted' }, `${who}${chan}`),
        el('div', {}, text)
      )
    })

    this.messagesEl.replaceChildren(...nodes)

    // Scroll to bottom
    this.messagesEl.scrollTop = this.messagesEl.scrollHeight
  }

  #onInputKey(e) {
    // Enter sends (Shift+Enter = new line)
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      this.#send()
    }
  }

  #send() {
    if (!this.client || !this.inputEl) return
    const text = this.inputEl.value.trim()
    if (!text) return

    this.client.sendMessage(text)
    this.inputEl.value = ''
    this.inputEl.focus()
  }
}
