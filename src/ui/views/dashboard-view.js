/**
 * Dashboard view — real project statistics, quick shortcuts, recent & recently opened projects.
 */

import { el, formatRelativeDate } from '../components/dom.js';
import { icon } from '../components/icons.js';
import { renderEmptyState } from '../components/empty-state.js';

const SHORTCUTS = [
  {
    route: 'designer',
    title: 'Circuit Designer',
    desc: 'Interactive SVG gate canvas with 4-state logic (0, 1, X, Z) and cycle detection.',
    iconName: 'circuit',
    phase: 'Phase 2',
    accent: 'blue',
  },
  {
    route: 'truth-table',
    title: 'Truth Table Generator',
    desc: 'Expression parser, combination generator (up to 10 vars), and CSV export.',
    iconName: 'table',
    phase: 'Phase 3',
    accent: 'blue',
  },
  {
    route: 'simplifier',
    title: 'Boolean Simplifier',
    desc: 'Step-by-step laws, Quine-McCluskey minimization, and equivalence proof.',
    iconName: 'simplify',
    phase: 'Phase 3',
    accent: 'violet',
  },
  {
    route: 'verilog',
    title: 'Verilog Workspace',
    desc: 'Editor, examples, formatter, and structural checking (separate from simulation).',
    iconName: 'code',
    phase: 'Phase 4',
    accent: 'violet',
  },
  {
    route: 'analysis',
    title: 'Performance Analysis',
    desc: 'Gate counts, logic depth, delay models, and future Vivado report import.',
    iconName: 'analysis',
    phase: 'Phase 5',
    accent: 'blue',
  },
  {
    route: 'learning',
    title: 'Learning Centre',
    desc: '15 structured digital electronics modules with interactive exercises.',
    iconName: 'learn',
    phase: 'Phase 6',
    accent: 'violet',
  },
];

function computeStats(projects) {
  let totalComponents = 0;
  let totalWires = 0;
  let withArtifacts = 0;

  for (const p of projects) {
    const c = Number(p?.stats?.componentCount || 0);
    const w = Number(p?.stats?.wireCount || 0);
    totalComponents += c;
    totalWires += w;
    if (p?.stats?.hasVerilog || p?.stats?.hasBooleanExpr || c > 0) {
      withArtifacts += 1;
    }
  }

  return {
    totalProjects: projects.length,
    totalComponents,
    totalWires,
    withArtifacts,
  };
}

/**
 * @param {{
 *   projects: any[],
 *   activeProject: any,
 *   onNavigate: (route: string) => void,
 *   onNewProject: () => void,
 *   onOpenProject: (id: string) => void,
 *   onImportProject: () => void,
 * }} props
 */
export function renderDashboardView({
  projects,
  activeProject,
  onNavigate,
  onNewProject,
  onOpenProject,
  onImportProject,
}) {
  const stats = computeStats(projects);

  const hero = el('section', { className: 'dashboard-hero' }, [
    el('div', { className: 'dashboard-hero-copy' }, [
      el('span', { className: 'dashboard-hero-tagline', textContent: 'Design. Simulate. Analyse. Innovate.' }),
      el('h2', { style: 'font-size:1.5rem;', textContent: 'Welcome to LogicForge V2' }),
      el('p', {
        className: 'dashboard-hero-sub',
        textContent: activeProject
          ? `Active project: "${activeProject.meta.name}". Local-first Phase 1 foundation is active — create, manage, export, and import projects with schema v1.0.0 validation.`
          : 'An independent digital logic design, simulation, and analysis workspace. Start by creating a project or importing a saved LogicForge V2 JSON file.',
      }),
    ]),
    el('div', { className: 'dashboard-hero-actions' }, [
      el('button', {
        type: 'button',
        className: 'btn btn-primary',
        onclick: onNewProject,
      }, [icon('plus', { size: 'sm' }), 'Create New Circuit']),
      el('button', {
        type: 'button',
        className: 'btn',
        onclick: onImportProject,
      }, [icon('upload', { size: 'sm' }), 'Import Project']),
    ]),
  ]);

  const statsGrid = el('section', { className: 'stats-grid', 'aria-label': 'Project statistics' }, [
    el('div', { className: 'card stat-card' }, [
      el('span', { className: 'stat-label', textContent: 'Saved Projects' }),
      el('span', { className: 'stat-value', textContent: String(stats.totalProjects) }),
      el('span', { className: 'stat-note', textContent: 'Local browser storage' }),
    ]),
    el('div', { className: 'card stat-card' }, [
      el('span', { className: 'stat-label', textContent: 'Total Components' }),
      el('span', { className: 'stat-value', textContent: String(stats.totalComponents) }),
      el('span', { className: 'stat-note', textContent: 'Across saved circuit graphs' }),
    ]),
    el('div', { className: 'card stat-card' }, [
      el('span', { className: 'stat-label', textContent: 'Total Wires' }),
      el('span', { className: 'stat-value', textContent: String(stats.totalWires) }),
      el('span', { className: 'stat-note', textContent: 'Validated graph edges' }),
    ]),
    el('div', { className: 'card stat-card' }, [
      el('span', { className: 'stat-label', textContent: 'Active Phase' }),
      el('span', { className: 'stat-value', textContent: 'P1' }),
      el('span', { className: 'stat-note', textContent: 'Foundation & Persistence' }),
    ]),
  ]);

  const shortcutsSection = el('section', {}, [
    el('div', { className: 'section-heading' }, [
      el('h2', { textContent: 'Engineering Workspaces' }),
      el('span', { className: 'badge badge-blue', textContent: 'Phase-gated roadmap' }),
    ]),
    el('div', { className: 'shortcuts-grid' }, SHORTCUTS.map((s) => (
      el('button', {
        type: 'button',
        className: 'shortcut-card',
        onclick: () => onNavigate(s.route),
      }, [
        el('div', { className: 'shortcut-top' }, [
          el('span', { className: s.accent === 'violet' ? 'shortcut-icon violet' : 'shortcut-icon' }, [
            icon(s.iconName),
          ]),
          el('span', { className: 'badge', textContent: s.phase }),
        ]),
        el('div', { className: 'shortcut-title', textContent: s.title }),
        el('div', { className: 'shortcut-desc', textContent: s.desc }),
      ])
    ))),
  ]);

  const recentProjects = projects.slice(0, 5);
  const recentlyOpened = [...projects]
    .filter((p) => Boolean(p.lastOpenedAt))
    .sort((a, b) => Date.parse(b.lastOpenedAt) - Date.parse(a.lastOpenedAt))
    .slice(0, 5);

  function renderProjectListCard({ title, emptyTitle, emptyDesc, items, timestampKey }) {
    const header = el('div', { className: 'card-header' }, [
      el('h3', { textContent: title }),
      el('button', {
        type: 'button',
        className: 'btn btn-ghost btn-sm',
        onclick: () => onNavigate('projects'),
      }, ['Manage all', icon('arrowRight', { size: 'sm' })]),
    ]);

    if (items.length === 0) {
      return el('div', { className: 'card' }, [
        header,
        el('div', { className: 'card-body' }, [
          renderEmptyState({
            iconName: 'folder',
            title: emptyTitle,
            description: emptyDesc,
            actions: [
              el('button', {
                type: 'button',
                className: 'btn btn-primary btn-sm',
                onclick: onNewProject,
              }, [icon('plus', { size: 'sm' }), 'New Project']),
            ],
          }),
        ]),
      ]);
    }

    const list = el('div', { className: 'project-row-list' }, items.map((proj) => {
      const isActive = activeProject?.meta?.id === proj.id;
      const tsLabel = timestampKey === 'lastOpenedAt'
        ? `Opened ${formatRelativeDate(proj.lastOpenedAt)}`
        : `Updated ${formatRelativeDate(proj.updatedAt)}`;

      return el('div', { className: 'project-row' }, [
        el('div', { className: 'project-row-meta' }, [
          el('div', { style: 'display:flex;align-items:center;gap:0.45rem;min-width:0;' }, [
            el('span', { className: 'project-row-name', textContent: proj.name }),
            isActive ? el('span', { className: 'badge badge-success', textContent: 'Active' }) : null,
          ]),
          el('span', {
            className: 'project-row-sub',
            textContent: `${tsLabel} · ${proj.stats?.componentCount || 0} gates · ${proj.stats?.wireCount || 0} wires`,
          }),
        ]),
        el('button', {
          type: 'button',
          className: 'btn btn-sm',
          onclick: () => onOpenProject(proj.id),
        }, [isActive ? 'Inspect' : 'Open']),
      ]);
    }));

    return el('div', { className: 'card' }, [header, list]);
  }

  const columns = el('section', { className: 'dashboard-columns' }, [
    renderProjectListCard({
      title: 'Recent Projects',
      emptyTitle: 'No projects yet',
      emptyDesc: 'Create your first digital logic project to track schematics, truth tables, and Verilog files locally.',
      items: recentProjects,
      timestampKey: 'updatedAt',
    }),
    renderProjectListCard({
      title: 'Recently Opened',
      emptyTitle: 'No recently opened projects',
      emptyDesc: 'Once you open a saved project, it will appear here for quick access across sessions.',
      items: recentlyOpened,
      timestampKey: 'lastOpenedAt',
    }),
  ]);

  return el('div', { className: 'view-container' }, [hero, statsGrid, shortcutsSection, columns]);
}
