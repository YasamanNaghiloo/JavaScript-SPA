/**
 * desktop window module.
 * provides a draggable, resizable container for applications.
 */
import { el } from '../utils/dom.js'

/**
 * draggable + resizable desktop window.
 */
export class Window {
/**
   * initializes the window state, geometry, and event handlers.
   *
   * @param {object} opts - configuration options for the window.
   * @param {string} opts.id - the unique identifier for this window.
   * @param {string} opts.title - the text displayed in the titlebar.
   * @param {HTMLElement} opts.desktopEl - the reference to the main desktop area for bounding calculations.
   * @param {() => HTMLElement} opts.renderContent - a function that returns the inner content of the window.
   * @param {(id: string) => void} opts.onRequestClose - callback triggered when the close button is clicked.
   * @param {(id: string) => void} opts.onRequestFocus - callback triggered when the window needs to be brought to the front.
   */
  constructor ({ id, title, desktopEl, renderContent, onRequestClose, onRequestFocus }) {
    this.id = id
    this.title = title
    this.desktopEl = desktopEl
    this.renderContent = renderContent
    this.onRequestClose = onRequestClose
    this.onRequestFocus = onRequestFocus

    this.pos = { x: 120, y: 90 }
    this.size = { w: 420, h: 320 }
    this.minSize = { w: 280, h: 200 }

    this.zIndex = 1
    this.focused = false

    /** @type {HTMLElement | null} */
    this.root = null
    /** @type {HTMLElement | null} */
    this.titlebar = null

    this.drag = {
      active: false,
      startX: 0,
      startY: 0,
      originX: 0,
      originY: 0,
      pointerId: null
    }

    this.resize = {
      active: false,
      dir: '',
      startX: 0,
      startY: 0,
      originX: 0,
      originY: 0,
      originW: 0,
      originH: 0,
      pointerId: null
    }
  }

  /**
   * updates the window's dimensions and position safely.
   * @param {{x?: number, y?: number, w?: number, h?: number}} patch - the new geometric values to apply.
   */
  setGeometry (patch) {
    if (typeof patch.x === 'number') this.pos.x = patch.x
    if (typeof patch.y === 'number') this.pos.y = patch.y
    if (typeof patch.w === 'number') this.size.w = patch.w
    if (typeof patch.h === 'number') this.size.h = patch.h
    this.#applyStyle()
  }

  /**
   * updates the vertical stacking order of the window.
   * @param {number} z - the new z-index value.
   */
  setZIndex (z) {
    this.zIndex = z
    if (this.root) this.root.style.zIndex = String(z)
  }

  /**
   * toggles the visual focus state of the window.
   * @param {boolean} focused - whether the window currently has focus.
   */
  setFocused (focused) {
    this.focused = focused
    if (!this.root) return
    this.root.classList.toggle('is-focused', focused)
  }

  /**
   * renders the complete window UI, including titlebar, content, and resize handles.
   * @returns {HTMLElement} the root element of the window.
   */
  render () {
    const closeBtn = el('button', {
      class: 'pwd-window-control-btn',
      type: 'button',
      title: 'Close window',

      // stop drag/resize from starting when pressing the close button
      onPointerdown: (e) => {
        e.preventDefault()
        e.stopPropagation()
      },

      onClick: (e) => {
        e.preventDefault()
        e.stopPropagation()
        this.onRequestClose(this.id)
      }
    }, '✕')

    const titlebar = el('div', {
      class: 'pwd-window-title-bar',
      onPointerdown: (e) => this.#onPointerDown(e),
      onMousedown: (e) => e.preventDefault() // avoid text selection
    },
    el('div', { class: 'pwd-window-title-text' }, this.title),
    el('div', { class: 'pwd-window-controls-bar' }, closeBtn)
    )

    const content = el('div', { class: 'pwd-window-body' }, this.renderContent())

    const root = el('div', {
      class: 'pwd-window',
      role: 'dialog',
      'aria-label': this.title,
      onPointerdown: () => this.onRequestFocus(this.id),
      onMousedown: () => this.onRequestFocus(this.id)
    }, titlebar, content)

    this.root = root
    this.titlebar = titlebar

    // add resize handles (8 directions)
    for (const dir of ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']) {
      root.append(this.#createResizeHandle(dir))
    }

    root.style.zIndex = String(this.zIndex)
    this.#applyStyle()

    return root
  }

  /**
   * creates a resize handle element for a specific direction.
   * @param {string} dir - the cardinal direction (e.g., 'nw', 'e', 's').
   * @returns {HTMLElement} the resize handle DOM element.
   */
  #createResizeHandle (dir) {
    return el('div', {
      class: `pwd-resize-handle ${dir}`,
      onPointerdown: (e) => this.#onResizePointerDown(e, dir),
      onMousedown: (e) => e.preventDefault()
    })
  }

  /**
   * applies the current geometry data directly to the DOM element's inline styles.
   */
  #applyStyle () {
    if (!this.root) return
    this.root.style.left = `${this.pos.x}px`
    this.root.style.top = `${this.pos.y}px`
    this.root.style.width = `${this.size.w}px`
    this.root.style.height = `${this.size.h}px`
  }

  /**
   * clamps the window's position to ensure it remains inside the desktop boundaries.
   * @param {number} x - the target X coordinate.
   * @param {number} y - the target Y coordinate.
   * @returns {{x: number, y: number}} the clamped coordinates.
   */
  #clampToDesktop (x, y) {
    const deskW = this.desktopEl.clientWidth
    const deskH = this.desktopEl.clientHeight

    const w = this.size.w
    const h = this.size.h

    const minX = 0
    const minY = 0
    const maxX = Math.max(0, deskW - w)
    const maxY = Math.max(0, deskH - h)

    return {
      x: Math.min(Math.max(x, minX), maxX),
      y: Math.min(Math.max(y, minY), maxY)
    }
  }

  /**
   * initiates the dragging process when the titlebar is clicked.
   * @param {PointerEvent} e - the pointer down event.
   */
  #onPointerDown (e) {
    if (e.button !== 0) return
    e.preventDefault()

    this.onRequestFocus(this.id)

    this.drag.active = true
    this.drag.startX = e.clientX
    this.drag.startY = e.clientY
    this.drag.originX = this.pos.x
    this.drag.originY = this.pos.y
    this.drag.pointerId = e.pointerId

    try {
      this.root?.setPointerCapture(e.pointerId)
    } catch {}

    const move = (ev) => this.#onPointerMove(ev)
    const up = (ev) => this.#onPointerUp(ev, move, up)

    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up, { once: true })
  }

  /**
   * handles the active dragging movement and updates window geometry.
   * @param {PointerEvent} e - the pointer move event.
   */
  #onPointerMove (e) {
    if (!this.drag.active) return
    if (this.drag.pointerId !== e.pointerId) return

    const dx = e.clientX - this.drag.startX
    const dy = e.clientY - this.drag.startY

    const next = this.#clampToDesktop(this.drag.originX + dx, this.drag.originY + dy)
    this.setGeometry(next)
  }

  /**
   * concludes the dragging process and cleans up event listeners.
   * @param {PointerEvent} e - the pointer up event.
   * @param {(e: PointerEvent) => void} moveHandler - the move listener to remove.
   * @param {(e: PointerEvent) => void} upHandler - the up listener to remove.
   */
  #onPointerUp (e, moveHandler, upHandler) {
    this.drag.active = false
    window.removeEventListener('pointermove', moveHandler)
    window.removeEventListener('pointerup', upHandler)
  }

  /**
   * initiates the window resizing process when a handle is clicked.
   * @param {PointerEvent} e - the pointer down event.
   * @param {string} dir - the direction of the handle being pulled.
   */
  #onResizePointerDown (e, dir) {
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()

    this.onRequestFocus(this.id)

    this.resize.active = true
    this.resize.dir = dir
    this.resize.startX = e.clientX
    this.resize.startY = e.clientY
    this.resize.originX = this.pos.x
    this.resize.originY = this.pos.y
    this.resize.originW = this.size.w
    this.resize.originH = this.size.h
    this.resize.pointerId = e.pointerId

    try {
      this.root?.setPointerCapture(e.pointerId)
    } catch {}

    const move = (ev) => this.#onResizePointerMove(ev)
    const up = (ev) => this.#onResizePointerUp(ev, move, up)

    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up, { once: true })
  }

  /**
   * handles the active resizing movement, ensuring the window stays within bounds and minimum size constraints.
   * @param {PointerEvent} e - the pointer move event.
   */
  #onResizePointerMove (e) {
    if (!this.resize.active) return
    if (this.resize.pointerId !== e.pointerId) return

    const dx = e.clientX - this.resize.startX
    const dy = e.clientY - this.resize.startY

    let x = this.resize.originX
    let y = this.resize.originY
    let w = this.resize.originW
    let h = this.resize.originH

    const dir = this.resize.dir

    // horizontal
    if (dir.includes('e')) w = this.resize.originW + dx
    if (dir.includes('w')) {
      w = this.resize.originW - dx
      x = this.resize.originX + dx
    }

    // vertical
    if (dir.includes('s')) h = this.resize.originH + dy
    if (dir.includes('n')) {
      h = this.resize.originH - dy
      y = this.resize.originY + dy
    }

    // minimum size
    const minW = this.minSize.w
    const minH = this.minSize.h

    if (w < minW) {
      if (dir.includes('w')) x -= (minW - w)
      w = minW
    }
    if (h < minH) {
      if (dir.includes('n')) y -= (minH - h)
      h = minH
    }

    // desktop bounds
    const deskW = this.desktopEl.clientWidth
    const deskH = this.desktopEl.clientHeight

    // clamp position
    x = Math.min(Math.max(0, x), Math.max(0, deskW - w))
    y = Math.min(Math.max(0, y), Math.max(0, deskH - h))

    // clamp size so it doesn't overflow desktop
    w = Math.min(w, deskW - x)
    h = Math.min(h, deskH - y)

    this.pos.x = Math.floor(x)
    this.pos.y = Math.floor(y)
    this.size.w = Math.floor(w)
    this.size.h = Math.floor(h)

    this.#applyStyle()
  }

  /**
   * concludes the resizing process and cleans up event listeners.
   * @param {PointerEvent} e - the pointer up event.
   * @param {(e: PointerEvent) => void} moveHandler - the move listener to remove.
   * @param {(e: PointerEvent) => void} upHandler - the up listener to remove.
   */
  #onResizePointerUp (e, moveHandler, upHandler) {
    this.resize.active = false
    window.removeEventListener('pointermove', moveHandler)
    window.removeEventListener('pointerup', upHandler)
  }
}
