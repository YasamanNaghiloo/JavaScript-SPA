const DEFAULT_URL = 'wss://courselab.lnu.se/message-app/socket'

/**
 * Create a websocket client for the course message app.
 *
 * @param {object} opts
 * @param {string} opts.key
 * @param {string} opts.username
 * @param {string} [opts.channel]
 * @param {(msg: any) => void} opts.onMessage
 * @param {() => void} [opts.onOpen]
 * @param {() => void} [opts.onClose]
 * @param {(err: Event) => void} [opts.onError]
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

    // Ignore heartbeat completely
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
   * @param {string} text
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
