import { el } from '../../utils/dom.js'
import './extra.css'
/**
 * Simple calculator app (extra window application).
 */
export class ExtraApp {
  constructor () {
    /** @type {HTMLInputElement | null} */
    this.displayEl = null

    /** @type {string} */
    this.expr = ''

    /** @type {HTMLElement | null} */
    this.root = null
  }

  /**
   * @returns {HTMLElement}
   */
  render () {
    this.displayEl = /** @type {HTMLInputElement} */ (el('input', {
      class: 'pwd-input',
      type: 'text',
      value: this.expr,
      placeholder: '0',
      readonly: true,
      'aria-label': 'Calculator display'
    }))

    const keys = [
      ['C', '⌫', '(', ')'],
      ['7', '8', '9', '/'],
      ['4', '5', '6', '*'],
      ['1', '2', '3', '-'],
      ['0', '.', '=', '+']
    ]

    const grid = el('div', {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: '8px'
      }
    })

    keys.flat().forEach((k) => {
      grid.append(el('button', {
        class: 'pwd-button',
        type: 'button',
        onClick: () => this.#press(k)
      }, k))
    })

    const hint = el('div', { class: 'pwd-muted' },
      'Keyboard: numbers/operators, Enter = equals, Backspace = delete, Esc = clear.'
    )

    this.root = el('div', {
      tabindex: '0',
      onKeydown: (e) => this.#onKey(e),
      style: { display: 'grid', gap: '10px' }
    }, this.displayEl, grid, hint)

    // focus for keyboard support when window opens
    this.root.focus()

    return this.root
  }

  /**
   * @param {KeyboardEvent} e
   */
  #onKey (e) {
    const k = e.key

    // clear
    if (k === 'Escape') { e.preventDefault(); this.#press('C'); return }

    // equals
    if (k === 'Enter') { e.preventDefault(); this.#press('='); return }

    // delete
    if (k === 'Backspace') { e.preventDefault(); this.#press('⌫'); return }

    // allow digits/operators
    if (/^[0-9]$/.test(k) || ['+', '-', '*', '/', '.', '(', ')'].includes(k)) {
      e.preventDefault()
      this.#press(k)
    }
  }

  /**
   * @param {string} key
   */
  #press (key) {
    if (key === 'C') {
      this.expr = ''
      this.#update()
      return
    }

    if (key === '⌫') {
      this.expr = this.expr.slice(0, -1)
      this.#update()
      return
    }

    if (key === '=') {
      this.#evaluate()
      return
    }

    // Append allowed characters
    this.expr += key
    this.#update()
  }

  #update () {
    if (this.displayEl) this.displayEl.value = this.expr
  }

  #evaluate () {
    const safe = this.expr.trim()

    if (!safe) return

    // Very small safety gate: only allow digits, operators, dot, spaces, parentheses
    // This prevents injecting letters into Function().
    if (!/^[0-9+\-*/().\s]+$/.test(safe)) {
      this.expr = 'Error'
      this.#update()
      return
    }

    try {
      // eslint-disable-next-line no-new-func
      const result = Function(`"use strict"; return (${safe});`)()

      if (typeof result !== 'number' || Number.isNaN(result) || !Number.isFinite(result)) {
        this.expr = 'Error'
      } else {
        // Keep it readable
        this.expr = String(Math.round(result * 1e10) / 1e10)
      }
    } catch {
      this.expr = 'Error'
    }

    this.#update()
  }
}
