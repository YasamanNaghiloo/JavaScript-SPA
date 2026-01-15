/**
 * Minimal WebSocket wrapper.
 * You will need to set the server URL according to your assignment repo instructions.
 */
export class ChatSocket {
  /**
   * @param {string} url
   */
  constructor(url) {
    this.url = url
    /** @type {WebSocket | null} */
    this.ws = null

    /** @type {(msg: any) => void} */
    this.onMessage = () => {}

    /** @type {(state: 'open'|'closed'|'error') => void} */
    this.onState = () => {}
  }

  connect() {
    this.ws = new WebSocket(this.url)

    this.ws.addEventListener('open', () => this.onState('open'))
    this.ws.addEventListener('close', () => this.onState('closed'))
    this.ws.addEventListener('error', () => this.onState('error'))

    this.ws.addEventListener('message', (ev) => {
      try {
        const data = JSON.parse(ev.data)
        this.onMessage(data)
      } catch {
        this.onMessage({ type: 'raw', data: String(ev.data) })
      }
    })
  }

  /**
   * @param {any} obj
   */
  send(obj) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return
    this.ws.send(JSON.stringify(obj))
  }

  close() {
    this.ws?.close()
  }
}
