/**
 * chat application module.
 */
import { el } from '../../utils/dom.js'
import './chat.css'
import { createChatSocket } from './socket.js'
import { getUsername, setUsername, getChannel, setChannel } from './storage.js'

const API_KEY = 'eDBE76deU7L0H9mEBgxUKVR0VCnq0XBd'

/**
 * represents a chat application instance.
 */
export class ChatApp {
  /**
   * Initializes the chat application state.
   */
  constructor () {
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
   * renders the chat application ui.
   * @returns {HTMLElement} the chat app root element.
   */
  render () {
    this.statusEl = el('div', { class: 'pwd-muted' }, 'Disconnected')

    const header = el('div', { class: 'pwd-row-wrap chat-header' },
      el('div', { class: 'pwd-muted' }, 'Chat (WebSocket)'),
      this.statusEl
    )

    // if no username yet: show a setup panel.
    const setupPanel = this.username ? null : this.#renderUsernameSetup()

    // channel row + change username button
    const channelRow = this.#renderChannelRow()

    // no fixed height here, flex will handle it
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

    // root is a flex column, so composer stays visible
    this.root = el('div', { class: 'chat-app' },
      header,
      setupPanel,
      channelRow,
      this.messagesEl,
      composer
    )

    // connect automatically if we already have a username
    if (this.username) this.#connect()

    return this.root
  }

  /**
   * renders the setup panel for choosing a username.
   * @returns {HTMLElement} the username setup DOM element.
   */
  #renderUsernameSetup () {
    const input = /** @type {HTMLInputElement} */ (el('input', {
      class: 'pwd-input',
      placeholder: 'Choose a username'
    }))

    const saveBtn = el('button', {
      class: 'pwd-button',
      type: 'button',
      onClick: () => {
        const name = input.value.trim()
        if (!name) return
        this.username = name
        setUsername(name)

        // re render and connect
        this.root?.replaceChildren(this.render())
      }
    }, 'Save')

    return el('div', { class: 'pwd-card chat-setup' },
      el('div', { class: 'pwd-muted' }, 'First time here: set your username.'),
      el('div', { style: { height: '8px' } }),
      el('div', { class: 'pwd-row-wrap' }, input, saveBtn)
    )
  }

  /**
   * renders the channel selection and username change controls.
   * @returns {HTMLElement} the channel row DOM element.
   */
  #renderChannelRow () {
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

  /**
   * connects to the WebSocket server using the current username and channel.
   */
  #connect () {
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

  /**
   * disconnects from the WebSocket server.
   */
  #disconnect () {
    if (!this.client) return
    this.client.close()
    this.client = null
    this.#setStatus('Disconnected')
  }

  /**
   * updates the connection status text in the ui.
   * @param {string} text - the status text to display.
   */
  #setStatus (text) {
    if (this.statusEl) this.statusEl.textContent = text
  }

  /**
   * handles incoming WebSocket messages and updates the message list.
   * @param {Object} msg - the message object received from the socket.
   */
  #handleIncoming (msg) {
    this.messages.push({
      type: msg.type,
      data: msg.data,
      username: msg.username,
      channel: msg.channel
    })

    // keep only the latest 20 since opening the chat window
    if (this.messages.length > 20) {
      this.messages = this.messages.slice(this.messages.length - 20)
    }

    this.#renderMessages()
  }

  /**
   * renders the list of messages in the DOM and scrolls to the bottom.
   */
  #renderMessages () {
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

  /**
   * handles keyboard events for the message input field.
   * @param {KeyboardEvent} e - the keyboard event.
   */
  #onInputKey (e) {
    // enter sends (Shift+Enter = new line)
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      this.#send()
    }
  }

  /**
   * sends the current input text to the WebSocket server and clears the input.
   */
  #send () {
    if (!this.client || !this.inputEl) return
    const text = this.inputEl.value.trim()
    if (!text) return

    this.client.sendMessage(text)
    this.inputEl.value = ''
    this.inputEl.focus()
  }
}
