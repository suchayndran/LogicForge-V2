/**
 * Projects manager view — full local CRUD, duplicate, export, and validated import.
 */

import { clearEl, el, formatRelativeDate } from '../components/dom.js';
import { icon } from '../components/icons.js';
import { renderEmptyState } from '../components/empty-state.js';

/**
 * @param {{
 *   projects: any[],
 *   activeProject: any,
 *   onCreate: () => void,
 *   onImport: () => void,
 *   onOpen: (id: string) => void,
 *   onEdit: (proj: any) => void,
 *   onDuplicate: (id: string) => void,
 *   onDelete: (proj: any) => void,
 *   onExport: (id: string) => void,
 * }} props
 */
export function renderProjectsView({
  projects,
  activeProject,
  onCreate,
  onImport,
  onOpen,
  onEdit,
  onDuplicate,
  onDelete,
  onExport,
}) {
  let searchQuery = '';
  let sortBy = 'updated';

  const gridHost = el('div');

  const header = el('div', { className: 'projects-header' }, [
    el('div', { className: 'phase-header-meta' }, [
      el('h2', { style: 'font-size:1.35rem;', textContent: 'Projects' }),
      el('p', {
        className: 'field-hint',
        style: 'font-size:0.875rem;',
        textContent: 'Versioned local storage (schema v1.0.0). Export projects as JSON backups or import existing files with structural validation.',
      }),
    ]),
    el('div', { className: 'projects-header-actions' }, [
      el('button', { type: 'button', className: 'btn', onclick: onImport }, [
        icon('upload', { size: 'sm' }),
        'Import JSON',
      ]),
      el('button', { type: 'button', className: 'btn btn-primary', onclick: onCreate }, [
        icon('plus', { size: 'sm' }),
        'New Project',
      ]),
    ]),
  ]);

  const searchInput = /** @type {HTMLInputElement} */ (el('input', {
    type: 'search',
    className: 'input projects-search',
    placeholder: 'Search projects by name or description…',
    'aria-label': 'Search projects',
    oninput: (e) => {
      searchQuery = e.target.value.trim().toLowerCase();
      renderGrid();
    },
  }));

  const sortSelect = /** @type {HTMLSelectElement} */ (el('select', {
    className: 'select projects-sort',
    'aria-label': 'Sort projects',
    onchange: (e) => {
      sortBy = e.target.value;
      renderGrid();
    },
  }, [
    el('option', { value: 'updated', textContent: 'Sort: Last updated' }),
    el('option', { value: 'opened', textContent: 'Sort: Recently opened' }),
    el('option', { value: 'name', textContent: 'Sort: Name (A–Z)' }),
    el('option', { value: 'created', textContent: 'Sort: Date created' }),
  ]));

  const toolbar = el('div', { className: 'card projects-toolbar' }, [searchInput, sortSelect]);

  function getFiltered() {
    const filtered = projects.filter((p) => {
      if (!searchQuery) return true;
      const hay = `${p.name} ${p.description || ''}`.toLowerCase();
      return hay.includes(searchQuery);
    });

    return filtered.sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'created') return Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0);
      if (sortBy === 'opened') return Date.parse(b.lastOpenedAt || 0) - Date.parse(a.lastOpenedAt || 0);
      return Date.parse(b.updatedAt || 0) - Date.parse(a.updatedAt || 0);
    });
  }

  function renderGrid() {
    clearEl(gridHost);
    const items = getFiltered();

    if (projects.length === 0) {
      gridHost.appendChild(renderEmptyState({
        iconName: 'folder',
        title: 'No saved projects yet',
        description: 'Create a project to organize circuit schematics, truth tables, Boolean simplifications, and Verilog modules. Everything is stored locally in your browser.',
        actions: [
          el('button', { type: 'button', className: 'btn btn-primary', onclick: onCreate }, [
            icon('plus', { size: 'sm' }),
            'Create First Project',
          ]),
          el('button', { type: 'button', className: 'btn', onclick: onImport }, [
            icon('upload', { size: 'sm' }),
            'Import JSON',
          ]),
        ],
      }));
      return;
    }

    if (items.length === 0) {
      gridHost.appendChild(renderEmptyState({
        iconName: 'folder',
        title: 'No matching projects',
        description: `No projects matched "${searchQuery}". Try a different keyword or clear your search filter.`,
        actions: [
          el('button', {
            type: 'button',
            className: 'btn',
            onclick: () => {
              searchQuery = '';
              searchInput.value = '';
              renderGrid();
            },
          }, ['Clear Search']),
        ],
      }));
      return;
    }

    const cards = items.map((proj) => {
      const isActive = activeProject?.meta?.id === proj.id;

      return el('article', { className: isActive ? 'card project-card is-active' : 'card project-card' }, [
        el('div', { className: 'project-card-top' }, [
          el('div', { className: 'project-card-title-row' }, [
            el('h3', { className: 'project-card-title', textContent: proj.name }),
            isActive ? el('span', { className: 'badge badge-success', textContent: 'Active' }) : null,
          ]),
          el('p', {
            className: 'project-card-desc',
            textContent: proj.description || 'No description provided.',
          }),
          el('div', { className: 'project-card-meta' }, [
            el('span', { textContent: `v${proj.schemaVersion || '1.0.0'}` }),
            el('span', { textContent: `${proj.stats?.componentCount || 0} gates` }),
            el('span', { textContent: `${proj.stats?.wireCount || 0} wires` }),
            el('span', { textContent: `Updated ${formatRelativeDate(proj.updatedAt)}` }),
          ]),
        ]),
        el('div', { className: 'project-card-actions' }, [
          el('button', {
            type: 'button',
            className: isActive ? 'btn btn-sm' : 'btn btn-primary btn-sm',
            onclick: () => onOpen(proj.id),
          }, [isActive ? 'Reopen' : 'Open']),
          el('div', { className: 'project-card-action-group' }, [
            el('button', {
              type: 'button',
              className: 'btn btn-ghost btn-icon sm',
              'aria-label': `Edit ${proj.name}`,
              dataset: { tooltip: 'Edit details' },
              onclick: () => onEdit(proj),
            }, [icon('edit', { size: 'sm' })]),
            el('button', {
              type: 'button',
              className: 'btn btn-ghost btn-icon sm',
              'aria-label': `Duplicate ${proj.name}`,
              dataset: { tooltip: 'Duplicate' },
              onclick: () => onDuplicate(proj.id),
            }, [icon('copy', { size: 'sm' })]),
            el('button', {
              type: 'button',
              className: 'btn btn-ghost btn-icon sm',
              'aria-label': `Export ${proj.name}`,
              dataset: { tooltip: 'Export JSON' },
              onclick: () => onExport(proj.id),
            }, [icon('download', { size: 'sm' })]),
            el('button', {
              type: 'button',
              className: 'btn btn-ghost btn-icon sm',
              'aria-label': `Delete ${proj.name}`,
              dataset: { tooltip: 'Delete' },
              onclick: () => onDelete(proj),
            }, [icon('trash', { size: 'sm' })]),
          ]),
        ]),
      ]);
    });

    gridHost.appendChild(el('div', { className: 'projects-grid' }, cards));
  }

  renderGrid();

  return el('div', { className: 'view-container' }, [header, toolbar, gridHost]);
}
