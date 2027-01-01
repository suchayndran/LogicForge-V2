/**
 * App shell assembler: sidebar + topbar + mobile drawer backdrop + main viewport.
 */

import { clearEl, el } from '../components/dom.js';
import { createSidebar } from './sidebar.js';
import { createTopbar } from './topbar.js';

const SIDEBAR_PREF_KEY = 'logicforge_v2:sidebar_collapsed';

function readCollapsedPref() {
  try {
    return localStorage.getItem(SIDEBAR_PREF_KEY) === 'true';
  } catch {
    return false;
  }
}

function writeCollapsedPref(collapsed) {
  try {
    localStorage.setItem(SIDEBAR_PREF_KEY, String(collapsed));
  } catch {
    // Non-fatal
  }
}

/**
 * @param {{
 *   mount: HTMLElement,
 *   initialTheme: string,
 *   onNavigate: (route: string) => void,
 *   onToggleTheme: () => string,
 *   onNewProject: () => void,
 * }} options
 */
export function createAppShell({ mount, initialTheme, onNavigate, onToggleTheme, onNewProject }) {
  let collapsed = readCollapsedPref();

  const mainContent = el('main', {
    id: 'main-content',
    className: 'main-viewport',
    tabindex: '-1',
  });

  const viewHost = el('div', { className: 'view-container' });
  mainContent.appendChild(viewHost);

  const shell = el('div', {
    className: collapsed ? 'app-shell sidebar-collapsed' : 'app-shell',
  });

  function closeMobileNav() {
    shell.classList.remove('mobile-nav-open');
  }

  function openMobileNav() {
    shell.classList.add('mobile-nav-open');
  }

  function toggleCollapse() {
    if (window.matchMedia('(max-width: 820px)').matches) {
      closeMobileNav();
      return;
    }
    collapsed = !collapsed;
    shell.classList.toggle('sidebar-collapsed', collapsed);
    writeCollapsedPref(collapsed);
  }

  const backdrop = el('div', {
    className: 'sidebar-backdrop',
    onclick: closeMobileNav,
  });

  const sidebar = createSidebar({
    onNavigate,
    onToggleCollapse: toggleCollapse,
    onCloseMobile: closeMobileNav,
  });

  const topbar = createTopbar({
    onOpenMobileNav: openMobileNav,
    onToggleTheme,
    onNewProject,
    onOpenProjects: () => onNavigate('projects'),
  });

  topbar.update({ route: 'dashboard', activeProject: null, theme: initialTheme });

  shell.append(sidebar.root, topbar.root, backdrop, mainContent);
  clearEl(mount);
  mount.appendChild(shell);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && shell.classList.contains('mobile-nav-open')) {
      closeMobileNav();
    }
  });

  return {
    setView(node) {
      clearEl(viewHost);
      viewHost.appendChild(node);
    },
    sync({ route, activeProject, theme }) {
      sidebar.setActiveRoute(route);
      topbar.update({ route, activeProject, theme });
    },
  };
}
