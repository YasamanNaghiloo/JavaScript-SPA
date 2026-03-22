/**
 * window manager module.
 * handles the lifecycle, stacking (z-index), and focus states of desktop windows.
 */
import { Window } from './Window.js'

/**
 * manages all windows: open/close/focus/z-index.
 */
export class WindowManager {
  /**
   * initializes the window manager.
   * @param {HTMLElement} desktopEl - the main desktop container used for bounds calculations.
   * @param {HTMLElement} windowsLayerEl - the DOM layer where window elements are appended.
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
   * opens a new window and adds it to the desktop.
   * applies a mild cascade effect so multiple windows don't overlap perfectly.
   *
   * @param {object} opts - configuration options for the new window.
   * @param {string} opts.title - the title of the window.
   * @param {() => HTMLElement} opts.renderContent - function that returns the DOM content of the window.
   * @param {number} [opts.x] - optional starting X coordinate.
   * @param {number} [opts.y] - optional starting Y coordinate.
   * @param {number} [opts.w] - optional starting width.
   * @param {number} [opts.h] - optional starting height.
   * @returns {string} the unique ID of the newly opened window.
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

    // mild cascade positioning so multiple windows don’t overlap perfectly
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
   * closes a window by its unique ID and removes it from the DOM.
   * automatically brings the next topmost window into focus.
   *
   * @param {string} id - the unique identifier of the window to close.
   */
  closeWindow (id) {
    const win = this.windows.get(id)
    if (!win) return

    if (win.root?.parentElement) {
      win.root.parentElement.removeChild(win.root)
    }
    this.windows.delete(id)

    // focus top-most remaining window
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
   * brings a window to the front and sets it as the active focused window.
   *
   * @param {string} id - the unique identifier of the window to focus.
   */
  focusWindow (id) {
    const win = this.windows.get(id)
    if (!win) return

    for (const [, w] of this.windows.entries()) w.setFocused(false)

    win.setFocused(true)
    win.setZIndex(++this._zTop)
  }
}
