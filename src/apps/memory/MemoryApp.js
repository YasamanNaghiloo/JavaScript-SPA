import { el } from '../../utils/dom.js'
import { createDeck } from './logic.js'
import './memory.css'

/**
 * Memory game app (supports multiple instances).
 */
export class MemoryApp {
  constructor () {
    this.pairs = 8
    this.cards = createDeck(this.pairs)

    this.firstIndex = null
    this.locked = false

    // Move counter (1 move = when second card in a pair is flipped)
    this.moves = 0
    /** @type {HTMLElement | null} */
    this.movesEl = null

    // Keyboard accessibility: keep a "cursor" index.
    this.cursor = 0

    /** @type {HTMLElement | null} */
    this.gridEl = null
  }

  /**
   * @returns {HTMLElement}
   */
  render () {
    this.movesEl = el('div', { class: 'pwd-muted' }, `Moves: ${this.moves}`)

    const header = el('div', { class: 'pwd-row-wrap' },
      el('div', { class: 'pwd-muted' }, 'Keyboard: arrows to move, Enter/Space to flip.'),
      this.movesEl
    )

    this.gridEl = el('div', { class: 'memory-grid', role: 'grid', 'aria-label': 'Memory cards' })
    this.#renderGrid()

    const newGameBtn = el('button', {
      class: 'pwd-button',
      type: 'button',
      onClick: () => this.#reset()
    }, 'New game')

    const controls = el('div', { class: 'memory-controls' }, newGameBtn)

    return el('div', { class: 'memory-app' },
      header,
      this.gridEl,
      controls
    )
  }

  #updateMoves () {
    if (this.movesEl) this.movesEl.textContent = `Moves: ${this.moves}`
  }

  #reset () {
    this.cards = createDeck(this.pairs)
    this.firstIndex = null
    this.locked = false
    this.cursor = 0

    // reset move counter
    this.moves = 0
    this.#updateMoves()

    this.#renderGrid()
  }

  #renderGrid () {
    if (!this.gridEl) return
    this.gridEl.replaceChildren()

    this.cards.forEach((card, i) => {
      const btn = el('button', {
        class: `memory-card${card.flipped ? ' is-flipped' : ''}${card.matched ? ' is-matched' : ''}`,
        type: 'button',
        role: 'gridcell',
        tabindex: i === this.cursor ? '0' : '-1',
        'aria-label': card.flipped || card.matched
          ? `Card ${i + 1}: ${card.value}`
          : `Card ${i + 1}: hidden`,
        onClick: () => this.#flip(i),
        onKeydown: (e) => this.#onKey(e, i)
      },
      (card.flipped || card.matched)
        ? card.value
        : el('img', {
          src: '/icons/brain.png',
          width: 50,
          height: 50,
          alt: 'card back'
        })
      )

      this.gridEl.append(btn)
    })

    // Ensure cursor card gets focus after re-render (nice for keyboard play)
    const focusEl = this.gridEl.querySelectorAll('button')[this.cursor]
    if (focusEl) focusEl.focus()
  }

  /**
   * @param {KeyboardEvent} e
   * @param {number} index
   */
  #onKey (e, index) {
    const cols = 4
    const max = this.cards.length - 1

    const moveFocus = (next) => {
      this.cursor = Math.min(Math.max(next, 0), max)
      this.#renderGrid()
    }

    if (e.key === 'ArrowRight') {
      e.preventDefault()
      moveFocus(index + 1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      moveFocus(index - 1)
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      moveFocus(index + cols)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      moveFocus(index - cols)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      this.#flip(index)
    }
  }

  /**
   * @param {number} index
   */
  #flip (index) {
    if (this.locked) return
    const card = this.cards[index]
    if (card.matched || card.flipped) return

    card.flipped = true
    this.cursor = index
    this.#renderGrid()

    if (this.firstIndex === null) {
      this.firstIndex = index
      return
    }

    // second card flipped -> count 1 move (attempt)
    this.moves += 1
    this.#updateMoves()

    const first = this.cards[this.firstIndex]
    if (first.value === card.value) {
      first.matched = true
      card.matched = true
      this.firstIndex = null
      this.#renderGrid()
      return
    }

    // not a match: flip back after a delay
    this.locked = true
    const prevFirst = this.firstIndex
    this.firstIndex = null

    window.setTimeout(() => {
      this.cards[prevFirst].flipped = false
      this.cards[index].flipped = false
      this.locked = false
      this.#renderGrid()
    }, 700)
  }
}
