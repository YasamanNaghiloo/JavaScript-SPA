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
        iconSrc: '/icons/memory.png',
        onOpen: () => this.#openMemory()
      }),
      this.#icon({
        label: 'Chat',
        iconSrc: '/icons/chat.png',
        onOpen: () => this.#openChat()
      }),
      this.#icon({
        label: 'Calculator',
        iconSrc: '/icons/calc.png',
        onOpen: () => this.#openCalculator()
      })
    )

    const root = el('div', { class: 'pwd-desktop' }, iconGrid, windowsLayer)

    this.root = root
    this.wm = new WindowManager(root, windowsLayer)

    return root
  }

  /**
   * Desktop icon.
   * Double-click opens the app.
   * Keyboard Enter/Space opens for accessibility.
   *
   * @param {{label: string, iconSrc: string, onOpen: () => void}} cfg
   * @returns {HTMLElement}
   */
  #icon(cfg) {
    const open = () => cfg.onOpen()

    return el('div', {
      class: 'pwd-icon',
      role: 'button',
      tabindex: '0',
      onDblclick: () => open(),
      onKeydown: (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          open()
        }
      }
    },
      el('div', { class: 'pwd-icon__glyph', 'aria-hidden': 'true' },
        el('img', {
          class: 'pwd-icon__img',
          src: cfg.iconSrc,
          alt: ''
        })
      ),
      el('div', { class: 'pwd-icon__label' }, cfg.label)
    )
  }

  #openMemory() {
    if (!this.wm) return
    const app = new MemoryApp()
    this.wm.openWindow({
      title: 'Memory',
      w: 560,
      h: 600,          // ✅ bigger so all cards fit
      appId: 'memory',
      renderContent: () => app.render()
    })
  }


  #openChat() {
    if (!this.wm) return
    const app = new ChatApp()
    this.wm.openWindow({
      title: 'Chat',
      w: 560,
      h: 560,   // ✅ increased so textarea is visible
      renderContent: () => app.render()
    })
  }


  #openCalculator() {
    if (!this.wm) return
    const app = new ExtraApp()
    this.wm.openWindow({
      title: 'Calculator',
      w: 360,
      h: 420,
      renderContent: () => app.render()
    })
  }
}
