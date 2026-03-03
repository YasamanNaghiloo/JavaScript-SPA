import { Window } from './Window.js'

/**
 * Manages all windows: open/close/focus/z-index.
 */
export class WindowManager {
  /**
   * @param {HTMLElement} desktopEl
   * @param {HTMLElement} windowsLayerEl
   */
  constructor (desktopEl, windowsLayerEl) {
    this.desktopEl = desktopEl
    this.windowsLayerEl = windowsLayerEl

    /** @type {Map<string, Window>} */
    this.windows = new Map()

    this._idCounter = 0
    this._zTop = 10
  }

  /**
   * Open a new window.
   * @param {{title: string, renderContent: () => HTMLElement, x?: number, y?: number, w?: number, h?: number}} opts
   * @returns {string} window id
   */
  openWindow (opts) {
    const id = `w_${++this._idCounter}`

    const win = new Window({
      id,
      title: opts.title,
      desktopEl: this.desktopEl,
      renderContent: opts.renderContent,
      onRequestClose: (winId) => this.closeWindow(winId),
      onRequestFocus: (winId) => this.focusWindow(winId)
    })

    // Mild “cascade” positioning so multiple windows don’t overlap perfectly
    const x = typeof opts.x === 'number' ? opts.x : 70 + (this._idCounter * 18) % 240
    const y = typeof opts.y === 'number' ? opts.y : 60 + (this._idCounter * 16) % 200
    win.setGeometry({ x, y, w: opts.w ?? 420, h: opts.h ?? 320 })

    this.windows.set(id, win)

    const el = win.render()
    this.windowsLayerEl.append(el)

    this.focusWindow(id)
    return id
  }

  /**
   * Close a window by id.
   * @param {string} id
   */
  closeWindow (id) {
    const win = this.windows.get(id)
    if (!win) return

    if (win.root?.parentElement) {
      win.root.parentElement.removeChild(win.root)
    }
    this.windows.delete(id)

    // Focus top-most remaining window (optional nice behavior)
    let topId = null
    let topZ = -Infinity
    for (const [wid, w] of this.windows.entries()) {
      if (w.zIndex > topZ) {
        topZ = w.zIndex
        topId = wid
      }
    }
    if (topId) this.focusWindow(topId)
  }

  /**
   * Focus a window by id (brings to top).
   * @param {string} id
   */
  focusWindow (id) {
    const win = this.windows.get(id)
    if (!win) return

    for (const [, w] of this.windows.entries()) w.setFocused(false)

    win.setFocused(true)
    win.setZIndex(++this._zTop)
  }
}
