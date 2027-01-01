/**
 * Reusable empty-state panel component.
 */

import { el } from './dom.js';
import { icon } from './icons.js';

/**
 * @param {{ iconName?: string, title: string, description: string, actions?: HTMLElement[] }} options
 */
export function renderEmptyState({ iconName = 'folder', title, description, actions = [] }) {
  return el('div', { className: 'empty-state' }, [
    el('div', { className: 'empty-state-icon' }, [icon(iconName)]),
    el('h3', { textContent: title }),
    el('p', { textContent: description }),
    actions.length > 0 ? el('div', { className: 'empty-state-actions' }, actions) : null,
  ]);
}
