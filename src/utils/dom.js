/**
 * DOM utility module.
 * provides helper functions for creating and manipulating DOM elements.
 */

/**
 * creates a DOM element quickly with attributes, event listeners, and children.
 *
 * @param {string} tag - the HTML tag name of the element to create.
 * @param {Record<string, any>} [props={}] - an object containing attributes, styles, and event listeners.
 * @param {...(Node|string|number|false|null|undefined)} children - the child elements or text nodes to append.
 * @returns {HTMLElement} the constructed DOM element.
 */
export function el (tag, props = {}, ...children) {
  const node = document.createElement(tag)

  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === undefined || value === null) continue

    if (key === 'class') node.className = String(value)
    else if (key === 'dataset') Object.assign(node.dataset, value)
    else if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), value)
    } else if (key === 'style' && typeof value === 'object') {
      Object.assign(node.style, value)
    } else {
      node.setAttribute(key, String(value))
    }
  }

  for (const child of children) {
    if (child === false || child === null || child === undefined) continue
    node.append(typeof child === 'string' || typeof child === 'number' ? document.createTextNode(String(child)) : child)
  }

  return node
}
