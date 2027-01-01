/**
 * Responsive collapsible sidebar navigation component.
 */

import { el } from '../components/dom.js';
import { icon } from '../components/icons.js';
import { NAV_GROUPS } from './nav-config.js';

/**
 * @param {{ onNavigate: (route: string) => void, onToggleCollapse: () => void, onCloseMobile: () => void }} handlers
 */
export function createSidebar({ onNavigate, onToggleCollapse, onCloseMobile }) {
  /** @type {Map<string, HTMLAnchorElement>} */
  const itemLinks = new Map();

  const collapseBtn = el('button', {
    type: 'button',
    className: 'btn btn-ghost btn-icon sm sidebar-collapse-btn',
    'aria-label': 'Collapse sidebar',
    dataset: { tooltip: 'Toggle sidebar' },
    onclick: onToggleCollapse,
  }, [icon('panelLeft', { size: 'sm' })]);

  const brand = el('div', { className: 'sidebar-brand' }, [
    el('a', {
      href: '#/dashboard',
      className: 'brand-link',
      onclick: (e) => {
        e.preventDefault();
        onNavigate('dashboard');
        onCloseMobile();
      },
    }, [
      el('span', { className: 'brand-mark' }, [icon('logo')]),
      el('span', { className: 'brand-text' }, [
        el('span', { className: 'brand-name', textContent: 'LOGICFORGE' }),
        el('span', { className: 'brand-version', textContent: 'V2 · PHASE 1' }),
      ]),
    ]),
    collapseBtn,
  ]);

  const navGroups = NAV_GROUPS.map((group) => {
    const listItems = group.items.map((item) => {
      const link = /** @type {HTMLAnchorElement} */ (el('a', {
        href: `#/${item.id}`,
        className: 'nav-item',
        dataset: { route: item.id, tooltip: item.label },
        onclick: (e) => {
          e.preventDefault();
          onNavigate(item.id);
          onCloseMobile();
        },
      }, [
        el('span', { className: 'nav-icon' }, [icon(item.icon)]),
        el('span', { className: 'nav-label', textContent: item.label }),
        !item.ready
          ? el('span', { className: 'nav-phase-tag', textContent: `P${item.phase}` })
          : null,
      ]));

      itemLinks.set(item.id, link);
      return el('li', {}, [link]);
    });

    return el('div', { className: 'nav-group' }, [
      el('div', { className: 'nav-group-label', textContent: group.label }),
      el('ul', { className: 'nav-list' }, listItems),
    ]);
  });

  const nav = el('nav', { className: 'sidebar-scroll', 'aria-label': 'Main navigation' }, navGroups);

  const footer = el('div', { className: 'sidebar-footer' }, [
    el('div', { className: 'sidebar-status' }, [
      el('span', { className: 'sidebar-status-dot', 'aria-hidden': 'true' }),
      el('span', { className: 'sidebar-footer-text', textContent: 'Local-first storage · Schema v1' }),
    ]),
  ]);

  const root = el('aside', { className: 'sidebar' }, [brand, nav, footer]);

  function setActiveRoute(routeId) {
    for (const [id, link] of itemLinks.entries()) {
      const isActive = id === routeId;
      link.classList.toggle('is-active', isActive);
      if (isActive) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    }
  }

  return { root, setActiveRoute };
}
