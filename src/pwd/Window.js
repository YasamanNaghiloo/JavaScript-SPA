import { el } from '../utils/dom.js'

/**
 * A draggable + resizable desktop window.
 */
export class Window {
  /**
   * @param {object} opts
   * @param {string} opts.id
   * @param {string} opts.title
   * @param {HTMLElement} opts.desktopEl
   * @param {() => HTMLElement} opts.renderContent
   * @param {(id: string) => void} opts.onRequestClose
   * @param {(id: string) => void} opts.onRequestFocus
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
   * @param {{x?: number, y?: number, w?: number, h?: number}} patch
   */
  setGeometry (patch) {
    if (typeof patch.x === 'number') this.pos.x = patch.x
    if (typeof patch.y === 'number') this.pos.y = patch.y
    if (typeof patch.w === 'number') this.size.w = patch.w
    if (typeof patch.h === 'number') this.size.h = patch.h
    this.#applyStyle()
  }

  /**
   * @param {number} z
   */
  setZIndex (z) {
    this.zIndex = z
    if (this.root) this.root.style.zIndex = String(z)
  }

  /**
   * @param {boolean} focused
   */
  setFocused (focused) {
    this.focused = focused
    if (!this.root) return
    this.root.classList.toggle('is-focused', focused)
  }

  /**
   * @returns {HTMLElement}
   */
  render () {
    const closeBtn = el('button', {
      class: 'pwd-window-control-btn',
      type: 'button',
      title: 'Close window',

      // Stop drag/resize from starting when pressing the close button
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

    // Add resize handles (8 directions)
    for (const dir of ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']) {
      root.append(this.#createResizeHandle(dir))
    }

    root.style.zIndex = String(this.zIndex)
    this.#applyStyle()

    return root
  }

  #createResizeHandle (dir) {
    return el('div', {
      class: `pwd-resize-handle ${dir}`,
      onPointerdown: (e) => this.#onResizePointerDown(e, dir),
      onMousedown: (e) => e.preventDefault()
    })
  }

  #applyStyle () {
    if (!this.root) return
    this.root.style.left = `${this.pos.x}px`
    this.root.style.top = `${this.pos.y}px`
    this.root.style.width = `${this.size.w}px`
    this.root.style.height = `${this.size.h}px`
  }

  /**
   * Clamp window inside desktop bounds (used for dragging).
   * @param {number} x
   * @param {number} y
   * @returns {{x:number,y:number}}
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
   * Start dragging from titlebar.
   * @param {PointerEvent} e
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
   * Drag move.
   * @param {PointerEvent} e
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
   * Drag end.
   * @param {PointerEvent} e
   * @param {(e: PointerEvent) => void} moveHandler
   * @param {(e: PointerEvent) => void} upHandler
   */
  #onPointerUp (e, moveHandler, upHandler) {
    this.drag.active = false
    window.removeEventListener('pointermove', moveHandler)
    window.removeEventListener('pointerup', upHandler)
  }

  /**
   * Start resizing.
   * @param {PointerEvent} e
   * @param {string} dir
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
   * Resize move.
   * @param {PointerEvent} e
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

    // Horizontal
    if (dir.includes('e')) w = this.resize.originW + dx
    if (dir.includes('w')) {
      w = this.resize.originW - dx
      x = this.resize.originX + dx
    }

    // Vertical
    if (dir.includes('s')) h = this.resize.originH + dy
    if (dir.includes('n')) {
      h = this.resize.originH - dy
      y = this.resize.originY + dy
    }

    // Minimum size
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

    // Desktop bounds
    const deskW = this.desktopEl.clientWidth
    const deskH = this.desktopEl.clientHeight

    // Clamp position
    x = Math.min(Math.max(0, x), Math.max(0, deskW - w))
    y = Math.min(Math.max(0, y), Math.max(0, deskH - h))

    // Clamp size so it doesn't overflow desktop
    w = Math.min(w, deskW - x)
    h = Math.min(h, deskH - y)

    this.pos.x = Math.floor(x)
    this.pos.y = Math.floor(y)
    this.size.w = Math.floor(w)
    this.size.h = Math.floor(h)

    this.#applyStyle()
  }

  /**
   * Resize end.
   * @param {PointerEvent} e
   * @param {(e: PointerEvent) => void} moveHandler
   * @param {(e: PointerEvent) => void} upHandler
   */
  #onResizePointerUp (e, moveHandler, upHandler) {
    this.resize.active = false
    window.removeEventListener('pointermove', moveHandler)
    window.removeEventListener('pointerup', upHandler)
  }
}
