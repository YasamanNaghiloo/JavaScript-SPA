import { el } from '../../utils/dom.js'
import { ChatSocket } from './socket.js'
import { getUsername, setUsername } from './storage.js'
import './chat.css'

/**
 * Chat window app (client side). Multiple instances supported.
 */
export class ChatApp {
  constructor() {
    this.username = getUsername()
    this.messages = []
    this.maxMessages = 20

    // TODO: Replace this URL with the one provided in your assignment repo.
    // If your course provides a ws(s) URL, put it here.
    this.socketUrl = 'wss://echo.websocket.org' // placeholder; replace!
    this.socket = new ChatSocket(this.socketUrl)

    this.socket.onState = (state) => {
      if (this.statusEl) this.statusEl.textContent = `Status: ${state}`
    }

    this.socket.onMessage = (data) => {
      // Normalize into a displayable message object
      const msg = this.#normalizeIncoming(data)
      this.messages.push(msg)
      this.messages = this.messages.slice(-this.maxMessages)
      this.#renderMessages()
    }
  }

  /**
   * @returns {HTMLElement}
   */
  render() {
    const usernameRow = el('div', { class: 'pwd-card' },
      el('div', { class: 'pwd-row-wrap' },
        el('div', {}, el('strong', {}, 'Username'), el('div', { class: 'pwd-muted' }, 'Saved between sessions')),
        el('div', { style: { flex: '1' } })
      ),
      el('div', { style: { height: '8px' } }),
      this.usernameInput = el('input', {
        class: 'pwd-input',
        placeholder: 'Enter username…',
        value: this.username
      }),
      el('div', { style: { height: '8px' } }),
      el('div', { class: 'pwd-row' },
        el('button', {
          class: 'pwd-button',
          type: 'button',
          onClick: () => this.#saveUsername()
        }, 'Save'),
        this.statusEl = el('div', { class: 'pwd-muted' }, 'Status: closed')
      )
    )

    const connectRow = el('div', { class: 'pwd-row-wrap' },
      el('button', {
        class: 'pwd-button',
        type: 'button',
        onClick: () => this.#connect()
      }, 'Connect'),
      el('button', {
        class: 'pwd-button',
        type: 'button',
        onClick: () => this.#disconnect()
      }, 'Disconnect')
    )

    this.messagesEl = el('div', { class: 'chat-messages' })

    this.textareaEl = el('textarea', {
      class: 'pwd-textarea',
      placeholder: 'Write message…'
    })

    const sendBtn = el('button', {
      class: 'pwd-button',
      type: 'button',
      onClick: () => this.#send()
    }, 'Send')

    const inputRow = el('div', { class: 'pwd-row', style: { alignItems: 'flex-start' } },
      el('div', { style: { flex: '1' } }, this.textareaEl),
      sendBtn
    )

    // Ask for username on first open (requirement)
    if (!this.username) {
      // focus after mount
      queueMicrotask(() => this.usernameInput?.focus())
    }

    return el('div', {},
      usernameRow,
      el('div', { style: { height: '10px' } }),
      el('div', { class: 'pwd-card' },
        connectRow,
        el('div', { style: { height: '10px' } }),
        this.messagesEl,
        el('div', { style: { height: '10px' } }),
        inputRow,
        el('div', { class: 'pwd-muted', style: { marginTop: '8px' } },
          'Note: Replace the placeholder WebSocket URL in ChatApp.js with your course server.'
        )
      )
    )
  }

  #saveUsername() {
    const name = String(this.usernameInput?.value ?? '').trim()
    if (!name) return
    this.username = name
    setUsername(name)
  }

  #connect() {
    this.#saveUsername()
    this.socket.connect()
  }

  #disconnect() {
    this.socket.close()
  }

  #send() {
    this.#saveUsername()
    const text = String(this.textareaEl?.value ?? '').trim()
    if (!text) return
    if (!this.username) return

    // Protocol depends on your course server.
    // This is a generic shape you can adapt once you check server docs.
    const outgoing = {
      type: 'message',
      username: this.username,
      text,
      ts: Date.now()
    }

    this.socket.send(outgoing)
    this.textareaEl.value = ''
  }

  #normalizeIncoming(data) {
    // Try to map whatever comes in into a UI-friendly format
    if (data && typeof data === 'object') {
      const username = data.username ?? data.user ?? 'unknown'
      const text = data.text ?? data.message ?? JSON.stringify(data)
      const ts = data.ts ?? Date.now()
      return { username, text, ts }
    }
    return { username: 'server', text: String(data), ts: Date.now() }
  }

  #renderMessages() {
    if (!this.messagesEl) return
    this.messagesEl.replaceChildren(
      ...this.messages.map((m) =>
        el('div', { class: 'chat-msg' },
          el('div', { class: 'chat-msg__meta' },
            `${m.username} • ${new Date(m.ts).toLocaleTimeString()}`
          ),
          el('div', { class: 'chat-msg__text' }, m.text)
        )
      )
    )
  }
}
