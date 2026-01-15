import { el } from '../utils/dom.js'

/**
 * A draggable desktop window.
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
  constructor({ id, title, desktopEl, renderContent, onRequestClose, onRequestFocus }) {
    this.id = id
    this.title = title
    this.desktopEl = desktopEl
    this.renderContent = renderContent
    this.onRequestClose = onRequestClose
    this.onRequestFocus = onRequestFocus

    this.pos = { x: 120, y: 90 }
    this.size = { w: 420, h: 320 }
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
  }

  /**
   * @param {{x?: number, y?: number, w?: number, h?: number}} patch
   */
  setGeometry(patch) {
    if (typeof patch.x === 'number') this.pos.x = patch.x
    if (typeof patch.y === 'number') this.pos.y = patch.y
    if (typeof patch.w === 'number') this.size.w = patch.w
    if (typeof patch.h === 'number') this.size.h = patch.h
    this.#applyStyle()
  }

  /**
   * @param {number} z
   */
  setZIndex(z) {
    this.zIndex = z
    if (this.root) this.root.style.zIndex = String(z)
  }

  /**
   * @param {boolean} focused
   */
  setFocused(focused) {
    this.focused = focused
    if (!this.root) return
    this.root.classList.toggle('is-focused', focused)
  }

  /**
   * @returns {HTMLElement}
   */
  render() {
  const closeBtn = el('button', {
    class: 'pwd-window__btn',
    type: 'button',
    title: 'Close window',

  // IMPORTANT: stop drag from starting when pressing the close button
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
      class: 'pwd-window__titlebar',
      onPointerdown: (e) => this.#onPointerDown(e),
      onMousedown: (e) => e.preventDefault() // avoid text selection
    },
      el('div', { class: 'pwd-window__title' }, this.title),
      el('div', { class: 'pwd-window__controls' }, closeBtn)
    )

    const content = el('div', { class: 'pwd-window__content' }, this.renderContent())

    const root = el('div', {
      class: 'pwd-window',
      role: 'dialog',
      'aria-label': this.title,
      onPointerdown: () => this.onRequestFocus(this.id),
      onMousedown: () => this.onRequestFocus(this.id)
    }, titlebar, content)

    this.root = root
    this.titlebar = titlebar

    root.style.width = `${this.size.w}px`
    root.style.height = `${this.size.h}px`
    root.style.zIndex = String(this.zIndex)
    this.#applyStyle()

    return root
  }

  #applyStyle() {
    if (!this.root) return
    this.root.style.left = `${this.pos.x}px`
    this.root.style.top = `${this.pos.y}px`
  }

  /**
   * Clamp window inside desktop bounds.
   * @param {number} x
   * @param {number} y
   * @returns {{x:number,y:number}}
   */
  #clampToDesktop(x, y) {
  // Use clientWidth/clientHeight instead of getBoundingClientRect() for stability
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
   * @param {PointerEvent} e
   */
  #onPointerDown(e) {
  // Only start drag on primary button
    if (e.button !== 0) return

  // IMPORTANT: prevent text selection / drag-image behavior
    e.preventDefault()

    this.onRequestFocus(this.id)

    this.drag.active = true
    this.drag.startX = e.clientX
    this.drag.startY = e.clientY
    this.drag.originX = this.pos.x
    this.drag.originY = this.pos.y
    this.drag.pointerId = e.pointerId

    // Capture pointer on the WINDOW ROOT (more reliable than titlebar)
    try {
        this.root?.setPointerCapture(e.pointerId)
    } catch {
        // ignore if capture fails in some cases
    }

    const move = (ev) => this.#onPointerMove(ev)
    const up = (ev) => this.#onPointerUp(ev, move, up)

    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up, { once: true })
  }


  /**
   * @param {PointerEvent} e
   */
  #onPointerMove(e) {
    if (!this.drag.active) return
    if (this.drag.pointerId !== e.pointerId) return

    const dx = e.clientX - this.drag.startX
    const dy = e.clientY - this.drag.startY

    const next = this.#clampToDesktop(this.drag.originX + dx, this.drag.originY + dy)
    this.setGeometry(next)
  }

  /**
   * @param {PointerEvent} e
   * @param {(e: PointerEvent) => void} moveHandler
   * @param {(e: PointerEvent) => void} upHandler
   */
  #onPointerUp(e, moveHandler, upHandler) {
    this.drag.active = false
    window.removeEventListener('pointermove', moveHandler)
    window.removeEventListener('pointerup', upHandler)
  }
}
