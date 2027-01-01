/**
 * Top navigation bar component.
 */

import { clearEl, el } from '../components/dom.js';
import { icon } from '../components/icons.js';
import { getNavItem } from './nav-config.js';

/**
 * @param {{ onOpenMobileNav: () => void, onToggleTheme: () => string, onNewProject: () => void, onOpenProjects: () => void }} handlers
 */
export function createTopbar({ onOpenMobileNav, onToggleTheme, onNewProject, onOpenProjects }) {
  const titleEl = el('h1', { className: 'topbar-title', textContent: 'Dashboard' });
  const projectPillDot = el('span', { className: 'dot', 'aria-hidden': 'true' });
  const projectPillText = el('span', { textContent: 'No active project' });
  const projectPill = el('button', {
    type: 'button',
    className: 'active-project-pill is-empty',
    dataset: { tooltip: 'Manage active project' },
    onclick: onOpenProjects,
  }, [projectPillDot, projectPillText]);

  const themeIconSlot = el('span', {}, [icon('sun', { size: 'sm' })]);
  const themeBtn = el('button', {
    type: 'button',
    className: 'btn btn-ghost btn-icon',
    'aria-label': 'Toggle light or dark theme',
    dataset: { tooltip: 'Switch theme' },
    onclick: () => {
      const next = onToggleTheme();
      updateThemeIcon(next);
    },
  }, [themeIconSlot]);

  function updateThemeIcon(theme) {
    clearEl(themeIconSlot);
    themeIconSlot.appendChild(icon(theme === 'dark' ? 'sun' : 'moon', { size: 'sm' }));
    themeBtn.setAttribute(
      'aria-label',
      theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
    );
  }

  const mobileMenuBtn = el('button', {
    type: 'button',
    className: 'btn btn-ghost btn-icon topbar-mobile-btn',
    'aria-label': 'Open navigation menu',
    onclick: onOpenMobileNav,
  }, [icon('menu')]);

  const newProjectBtn = el('button', {
    type: 'button',
    className: 'btn btn-primary btn-sm',
    onclick: onNewProject,
  }, [icon('plus', { size: 'sm' }), el('span', { textContent: 'New Project' })]);

  const root = el('header', { className: 'topbar' }, [
    el('div', { className: 'topbar-left' }, [
      mobileMenuBtn,
      el('div', { className: 'topbar-context' }, [
        titleEl,
        el('span', { className: 'topbar-divider', 'aria-hidden': 'true', textContent: '/' }),
        projectPill,
      ]),
    ]),
    el('div', { className: 'topbar-right' }, [
      themeBtn,
      newProjectBtn,
    ]),
  ]);

  function update({ route, activeProject, theme }) {
    const item = getNavItem(route);
    titleEl.textContent = item.label;

    if (activeProject?.meta?.name) {
      projectPill.classList.remove('is-empty');
      projectPillText.textContent = activeProject.meta.name;
    } else {
      projectPill.classList.add('is-empty');
      projectPillText.textContent = 'No active project';
    }

    if (theme) updateThemeIcon(theme);
  }

  return { root, update };
}
