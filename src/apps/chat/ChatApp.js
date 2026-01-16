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

    const header = el('div', { class: 'pwd-row-wrap chat-header' },
      el('div', { class: 'pwd-muted' }, 'Chat (WebSocket)'),
      this.statusEl
    )

    // If no username yet: show a setup panel.
    const setupPanel = this.username ? null : this.#renderUsernameSetup()

    // Channel row + change username button
    const channelRow = this.#renderChannelRow()

    // ✅ No fixed height here — flex will handle it
    this.messagesEl = el('div', { class: 'pwd-card chat-messages' })
    this.#renderMessages()

    this.inputEl = /** @type {HTMLTextAreaElement} */ (el('textarea', {
      class: 'pwd-textarea chat-input',
      placeholder: 'Write a message…',
      onKeydown: (e) => this.#onInputKey(e)
    }))

    const sendBtn = el('button', {
      class: 'pwd-button chat-send',
      type: 'button',
      onClick: () => this.#send()
    }, 'Send')

    const composer = el('div', { class: 'chat-composer' },
      this.inputEl,
      sendBtn
    )

    // ✅ Root is a flex column, so composer stays visible
    this.root = el('div', { class: 'chat-app' },
      header,
      setupPanel,
      channelRow,
      this.messagesEl,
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

        // Re-render and connect
        this.root?.replaceChildren(this.render())
      }
    }, 'Save username')

    return el('div', { class: 'pwd-card chat-setup' },
      el('div', { class: 'pwd-muted' }, 'First time here: set your username.'),
      el('div', { style: { height: '8px' } }),
      el('div', { class: 'pwd-row-wrap' }, input, saveBtn)
    )
  }

  #renderChannelRow() {
    const channelInput = /** @type {HTMLInputElement} */ (el('input', {
      class: 'pwd-input',
      value: this.channel,
      placeholder: 'Channel'
    }))

    const applyBtn = el('button', {
      class: 'pwd-button',
      type: 'button',
      onClick: () => {
        const c = channelInput.value.trim() || 'public'
        this.channel = c
        setChannel(c)

        // reconnect with new channel
        this.#disconnect()
        if (this.username) this.#connect()
      }
    }, 'Use channel')

    const changeUserBtn = el('button', {
      class: 'pwd-button',
      type: 'button',
      onClick: () => {
        localStorage.removeItem('pwd.chat.username')
        this.username = null
        this.#disconnect()
        this.root?.replaceChildren(this.render())
      }
    }, 'Change username')

    return el('div', { class: 'pwd-row-wrap chat-channel' },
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
    this.messages.push({
      type: msg.type,
      data: msg.data,
      username: msg.username,
      channel: msg.channel
    })

    // Keep only the latest 20 since opening the chat window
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
      return el('div', { class: 'chat-msg' },
        el('div', { class: 'pwd-muted' }, `${who}${chan}`),
        el('div', {}, text)
      )
    })

    this.messagesEl.replaceChildren(...nodes)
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
