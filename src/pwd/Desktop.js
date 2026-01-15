import { el } from '../utils/dom.js'
import { WindowManager } from './WindowManager.js'

import { MemoryApp } from '../apps/memory/MemoryApp.js'
import { ChatApp } from '../apps/chat/ChatApp.js'
import { ExtraApp } from '../apps/extra/ExtraApp.js'

/**
 * Desktop shell: icons + windows layer.
 */
export class Desktop {
  constructor() {
    /** @type {HTMLElement | null} */
    this.root = null
    /** @type {WindowManager | null} */
    this.wm = null
  }

  /**
   * @returns {HTMLElement}
   */
  render() {
    const windowsLayer = el('div', { class: 'pwd-windows-layer' })

    const iconGrid = el('div', { class: 'pwd-icon-grid' },
      this.#icon({
        label: 'Memory',
        glyph: '🧠',
        onOpen: () => this.#openMemory()
      }),
      this.#icon({
        label: 'Chat',
        glyph: '💬',
        onOpen: () => this.#openChat()
      }),
      this.#icon({
        label: 'Extra',
        glyph: '⭐',
        onOpen: () => this.#openExtra()
      })
    )

    const root = el('div', { class: 'pwd-desktop' }, iconGrid, windowsLayer)

    this.root = root
    this.wm = new WindowManager(root, windowsLayer)

    return root
  }

  /**
   * @param {{label: string, glyph: string, onOpen: () => void}} cfg
   * @returns {HTMLElement}
   */
  #icon(cfg) {
    // Many PWDs use double-click; we allow both click + double click.
    let clickTimer = null

    const open = () => cfg.onOpen()

    const onClick = () => {
      // single click opens too (requirement says click or double click)
      if (clickTimer) window.clearTimeout(clickTimer)
      clickTimer = window.setTimeout(open, 150)
    }

    const onDblClick = () => {
      if (clickTimer) window.clearTimeout(clickTimer)
      open()
    }

    return el('div', {
      class: 'pwd-icon',
      role: 'button',
      tabindex: '0',
      onClick,
      onDblclick: onDblClick,
      onKeydown: (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          open()
        }
      }
    },
      el('div', { class: 'pwd-icon__glyph', 'aria-hidden': 'true' }, cfg.glyph),
      el('div', { class: 'pwd-icon__label' }, cfg.label)
    )
  }

  #openMemory() {
    if (!this.wm) return
    const app = new MemoryApp()
    this.wm.openWindow({
      title: 'Memory',
      w: 520,
      h: 420,
      renderContent: () => app.render()
    })
  }

  #openChat() {
    if (!this.wm) return
    const app = new ChatApp()
    this.wm.openWindow({
      title: 'Chat',
      w: 520,
      h: 420,
      renderContent: () => app.render()
    })
  }

  #openExtra() {
    if (!this.wm) return
    const app = new ExtraApp()
    this.wm.openWindow({
      title: 'Extra',
      w: 420,
      h: 320,
      renderContent: () => app.render()
    })
  }
}
