/**
 * Toast notification service backed by EventBus.
 */

let nextToastId = 1;

export class NotificationService {
  /** @param {import('./event-bus.js').EventBus} bus */
  constructor(bus) {
    this._bus = bus;
  }

  /**
   * @param {{ type?: 'info' | 'success' | 'warning' | 'error', title: string, message?: string, durationMs?: number }} options
   */
  show({ type = 'info', title, message = '', durationMs = 4200 }) {
    const toast = {
      id: `toast_${nextToastId++}`,
      type,
      title,
      message,
      durationMs: type === 'error' ? Math.max(durationMs, 6000) : durationMs,
    };
    this._bus.emit('notify:add', toast);
    return toast.id;
  }

  success(title, message = '') {
    return this.show({ type: 'success', title, message });
  }

  info(title, message = '') {
    return this.show({ type: 'info', title, message });
  }

  warning(title, message = '') {
    return this.show({ type: 'warning', title, message, durationMs: 5500 });
  }

  error(title, message = '') {
    return this.show({ type: 'error', title, message, durationMs: 6500 });
  }
}
