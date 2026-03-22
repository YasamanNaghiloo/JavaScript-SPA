/**
 * Game logic module for the Memory application.
 */

/**
 * Creates a shuffled deck of memory cards.
 *
 * @param {number} [pairs=8] - The number of card pairs to generate.
 * @returns {{id: string, value: string, flipped: boolean, matched: boolean}[]} The shuffled array of card objects.
 */
export function createDeck (pairs = 8) {
  const symbols = ['🍎', '🍋', '🍇', '🍉', '🍒', '🥝', '🍑', '🍍', '🥥', '🥕', '🌽', '🍪', '🍩', '🍫', '🍿']
  const chosen = symbols.slice(0, pairs)
  const cards = [...chosen, ...chosen].map((value, idx) => ({
    id: `c_${idx}_${value}`,
    value,
    flipped: false,
    matched: false
  }))

  // shuffle
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[cards[i], cards[j]] = [cards[j], cards[i]]
  }
  return cards
}
