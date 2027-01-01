/**
 * Toast notification renderer subscribed to EventBus.
 */

import { el } from './dom.js';
import { icon } from './icons.js';

const TYPE_ICON = {
  success: 'check',
  error: 'warning',
  warning: 'warning',
  info: 'info',
};

/**
 * Mounts toast rendering on #toast-root.
 * @param {import('../../services/event-bus.js').EventBus} bus
 */
export function mountToastHost(bus) {
  const root = document.getElementById('toast-root');
  if (!root) return () => {};

  const timers = new Map();

  function dismiss(id, node) {
    const t = timers.get(id);
    if (t) {
      clearTimeout(t);
      timers.delete(id);
    }
    node.remove();
  }

  const unsub = bus.on('notify:add', (toast) => {
    const iconName = TYPE_ICON[toast.type] || 'info';
    const closeBtn = el('button', {
      type: 'button',
      className: 'btn btn-ghost btn-icon sm',
      'aria-label': 'Dismiss notification',
    }, [icon('close', { size: 'sm' })]);

    const node = el('div', {
      className: `toast ${toast.type || 'info'}`,
      role: toast.type === 'error' ? 'alert' : 'status',
    }, [
      icon(iconName, { size: 'sm' }),
      el('div', { className: 'toast-content' }, [
        el('div', { className: 'toast-title', textContent: toast.title }),
        toast.message ? el('div', { className: 'toast-message', textContent: toast.message }) : null,
      ]),
      closeBtn,
    ]);

    closeBtn.addEventListener('click', () => dismiss(toast.id, node));
    root.appendChild(node);

    const timer = setTimeout(() => dismiss(toast.id, node), toast.durationMs || 4200);
    timers.set(toast.id, timer);
  });

  return () => {
    unsub();
    for (const timer of timers.values()) clearTimeout(timer);
    timers.clear();
  };
}
