/**
 * Create a simple memory deck.
 * @param {number} pairs
 * @returns {{id:string, value:string, flipped:boolean, matched:boolean}[]}
 */
export function createDeck (pairs = 8) {
  const symbols = ['🍎', '🍋', '🍇', '🍉', '🍓', '🍒', '🥝', '🍑', '🍍', '🥥', '🥕', '🌽', '🍪', '🍩', '🍫', '🍿']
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
