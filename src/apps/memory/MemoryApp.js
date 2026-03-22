/**
 * memory game application module.
 */
import { el } from '../../utils/dom.js'
import { createDeck } from './logic.js'
import './memory.css'

/**
 * represents a memory game application instance.
 */
export class MemoryApp {
  /**
   * initializes the memory game state and generates the initial deck.
   */
  constructor () {
    this.pairs = 8
    this.cards = createDeck(this.pairs)

    this.firstIndex = null
    this.locked = false

    // move counter (1 move = when second card in a pair is flipped)
    this.moves = 0
    /** @type {HTMLElement | null} */
    this.movesEl = null

    // keyboard accessibility: keep a "cursor" index.
    this.cursor = 0

    /** @type {HTMLElement | null} */
    this.gridEl = null
  }

  /**
   * renders the memory game ui, including the header, grid, and controls.
   * @returns {HTMLElement} the root element of the memory game.
   */
  render () {
    this.movesEl = el('div', { class: 'pwd-muted' }, `Moves: ${this.moves}`)

    const header = el('div', { class: 'pwd-row-wrap' },
      el('div', { class: 'pwd-muted' }, 'Keyboard: arrows to move, Enter/Space to flip. N/R = new game.'),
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

    const root = el('div', { class: 'memory-app' },
      header,
      this.gridEl,
      controls
    )

    // focus a card after the app is actually mounted in the DOM
    requestAnimationFrame(() => {
      requestAnimationFrame(() => this.#focusCursor())
    })

    return root
  }

  /**
   * updates the move counter text in the UI.
   */
  #updateMoves () {
    if (this.movesEl) this.movesEl.textContent = `Moves: ${this.moves}`
  }

  /**
   * resets the game state, move counter, and generates a new deck of cards.
   */
  #reset () {
    this.cards = createDeck(this.pairs)
    this.firstIndex = null
    this.locked = false
    this.cursor = 0

    // reset move counter
    this.moves = 0
    this.#updateMoves()

    this.#renderGrid()
    this.#focusCursor()
  }

  /**
   * sets DOM focus to the currently selected card based on the cursor index.
   */
  #focusCursor () {
    if (!this.gridEl) return
    const btns = this.gridEl.querySelectorAll('button')
    const focusEl = btns[this.cursor]
    if (focusEl) focusEl.focus()
  }

  /**
   * renders the grid of memory cards and updates their visual state.
   */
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

    // focus on the cursor card after re-render
    this.#focusCursor()
  }

  /**
   * @param {KeyboardEvent} e
   * @param {number} index
   */
  #onKey (e, index) {
    // new game shortcut
    if (e.key === 'n' || e.key === 'N' || e.key === 'r' || e.key === 'R') {
      e.preventDefault()
      this.#reset()
      return
    }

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
   * flips a card at the given index and evaluates it for a match.
   * @param {number} index - the index of the card to flip.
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
