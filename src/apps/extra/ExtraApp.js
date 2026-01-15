import { el } from '../../utils/dom.js'
import { readJson, writeJson } from '../../utils/storage.js'

/**
 * Extra app: a tiny notes widget (great low-risk F5).
 * Multiple instances supported (each instance gets its own note id).
 */
export class ExtraApp {
  constructor() {
    this.noteId = `note_${Math.random().toString(16).slice(2)}`
    this.key = `pwd.extra.${this.noteId}`
    this.state = readJson(this.key, { text: '' })
  }

  render() {
    const textarea = el('textarea', {
      class: 'pwd-textarea',
      placeholder: 'Write a note… (autosaves)',
      onInput: (e) => {
        this.state.text = e.target.value
        writeJson(this.key, this.state)
      }
    })
    textarea.value = this.state.text

    return el('div', { class: 'pwd-card' },
      el('div', { class: 'pwd-row-wrap' },
        el('strong', {}, 'Notes'),
        el('div', { class: 'pwd-muted' }, 'Autosaves per window instance')
      ),
      el('div', { style: { height: '10px' } }),
      textarea
    )
  }
}
