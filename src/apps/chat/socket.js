/**
 * WebSocket client module for the chat application.
 */
const DEFAULT_URL = 'wss://courselab.lnu.se/message-app/socket'

/**
 * Creates a websocket client for the course message app.
 *
 * @param {object} opts - the connection options.
 * @param {string} opts.key - the API key.
 * @param {string} opts.username - the user's name.
 * @param {string} [opts.channel] - the chat channel.
 * @param {(msg: any) => void} opts.onMessage - callback for incoming messages.
 * @param {() => void} [opts.onOpen] - callback when connection opens.
 * @param {() => void} [opts.onClose] - callback when connection closes.
 * @param {(err: Event) => void} [opts.onError] - callback on connection error.
 * @returns {{ sendMessage: function(string): void, close: function(): void, ws: WebSocket }} The socket client object.
 */
export function createChatSocket ({ key, username, channel = 'public', onMessage, onOpen, onClose, onError }) {
  const ws = new WebSocket(DEFAULT_URL)
  let closed = false

  ws.addEventListener('open', () => {
    if (onOpen) onOpen()
  })

  ws.addEventListener('message', (event) => {
    let payload = null
    try {
      payload = JSON.parse(event.data)
    } catch {
      return
    }

    // ignore heartbeat completely
    if (payload?.type === 'heartbeat') return

    onMessage(payload)
  })

  ws.addEventListener('close', () => {
    closed = true
    if (onClose) onClose()
  })

  ws.addEventListener('error', (e) => {
    if (onError) onError(e)
  })

  /**
   * sends a text message through the websocket.
   * @param {string} text - the message text to send.
   */
  function sendMessage (text) {
    if (closed) return
    if (ws.readyState !== WebSocket.OPEN) return

    const msg = {
      type: 'message',
      data: text,
      username,
      channel,
      key
    }

    ws.send(JSON.stringify(msg))
  }

  /**
   * closes the websocket connection safely.
   */
  function close () {
    closed = true
    try {
      ws.close()
    } catch {
      // ignore
    }
  }

  return { sendMessage, close, ws }
}
