/**
 * main entry point for the Personal Web Desktop (PWD) application.
 * initializes the desktop environment and mounts it to the DOM.
 */
import './styles/main.css'
import './styles/pixel.css'

import { Desktop } from './pwd/Desktop.js'

const root = document.querySelector('#app')
if (!root) {
  throw new Error('Missing #app element in index.html')
}

const desktop = new Desktop()
root.append(desktop.render())
