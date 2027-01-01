/**
 * Safe DOM element creation helpers — eliminates raw innerHTML interpolation of user data.
 */

/**
 * Creates a DOM element with attributes, event listeners, and children.
 * @param {string} tag
 * @param {Record<string, any>} [props]
 * @param {Array<Node | string | number | null | undefined | false>} [children]
 * @returns {HTMLElement}
 */
export function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);

  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;

    if (key === 'className') {
      node.className = String(value);
    } else if (key === 'dataset' && typeof value === 'object') {
      for (const [dKey, dVal] of Object.entries(value)) {
        if (dVal !== undefined && dVal !== null) {
          node.dataset[dKey] = String(dVal);
        }
      }
    } else if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (key === 'textContent') {
      node.textContent = String(value);
    } else if (value === true) {
      node.setAttribute(key, '');
    } else {
      node.setAttribute(key, String(value));
    }
  }

  appendChildren(node, children);
  return node;
}

/**
 * Appends normalized children to a DOM node.
 * @param {Element} parent
 * @param {Array<Node | string | number | null | undefined | false>} children
 */
export function appendChildren(parent, children) {
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    if (child instanceof Node) {
      parent.appendChild(child);
    } else {
      parent.appendChild(document.createTextNode(String(child)));
    }
  }
}

/**
 * Clears an element's children cleanly.
 * @param {Element} node
 */
export function clearEl(node) {
  while (node.firstChild) {
    node.removeChild(node.firstChild);
  }
}

/**
 * Formats an ISO timestamp as a concise human-readable local date/time.
 * @param {string | null | undefined} iso
 * @returns {string}
 */
export function formatRelativeDate(iso) {
  if (!iso) return 'Never';
  const time = Date.parse(iso);
  if (!Number.isFinite(time)) return 'Unknown';

  const diffSec = Math.floor((Date.now() - time) / 1000);
  if (diffSec < 60 && diffSec >= -60) return 'Just now';
  if (diffSec < 3600 && diffSec > 0) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400 && diffSec > 0) return `${Math.floor(diffSec / 3600)}h ago`;

  try {
    return new Intl.DateTimeFormat(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(time));
  } catch {
    return iso.slice(0, 10);
  }
}
