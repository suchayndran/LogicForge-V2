/**
 * LogicForge V2 — Application Entry Point (Phase 1: Foundation).
 */

import { EventBus } from './services/event-bus.js';
import { LocalStorageAdapter } from './services/local-storage.js';
import { NotificationService } from './services/notify.js';
import { AppStore } from './services/store.js';
import { applyTheme, getSavedTheme, toggleTheme } from './services/theme.js';
import { createRouter } from './services/router.js';
import { downloadTextFile, readTextFile } from './services/export.js';

import { ROUTE_IDS } from './ui/shell/nav-config.js';
import { createAppShell } from './ui/shell/app-shell.js';
import { mountToastHost } from './ui/components/toast.js';
import { initTooltips } from './ui/components/tooltip.js';
import { openConfirmModal, openProjectFormModal } from './ui/components/modal.js';
import { renderDashboardView } from './ui/views/dashboard-view.js';
import { renderProjectsView } from './ui/views/projects-view.js';
import { renderPhasePlaceholderView } from './ui/views/phase-placeholder-view.js';

async function bootstrap() {
  const mount = document.getElementById('app');
  if (!mount) return;

  const initialTheme = applyTheme(getSavedTheme());
  let currentTheme = initialTheme;

  const bus = new EventBus();
  const notify = new NotificationService(bus);
  const storage = new LocalStorageAdapter();
  const store = new AppStore({ storage, bus });

  mountToastHost(bus);
  initTooltips();

  // Hidden file input for validated JSON project import
  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = '.json,application/json';
  fileInput.hidden = true;
  document.body.appendChild(fileInput);

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;

    const readRes = await readTextFile(file);
    if (!readRes.ok || !readRes.content) {
      notify.error('Import failed', readRes.errors.join(' '));
      return;
    }

    const importRes = await store.importProject(readRes.content);
    if (!importRes.ok || !importRes.data) {
      notify.error('Invalid project file', importRes.errors.join(' '));
      return;
    }

    const note = importRes.warnings?.length ? ` (${importRes.warnings.join(' ')})` : '';
    notify.success('Project imported', `"${importRes.data.meta.name}" is now saved locally.${note}`);
  });

  function triggerImport() {
    fileInput.click();
  }

  async function handleCreateProject() {
    const values = await openProjectFormModal({
      title: 'Create New Project',
      submitLabel: 'Create Project',
    });
    if (!values) return;

    const res = await store.createAndOpenProject(values);
    if (!res.ok || !res.data) {
      notify.error('Could not create project', res.errors.join(' '));
      return;
    }
    notify.success('Project created', `"${res.data.meta.name}" is ready.`);
  }

  async function handleOpenProject(id) {
    const res = await store.openProject(id);
    if (!res.ok || !res.data) {
      notify.error('Could not open project', res.errors.join(' '));
      return;
    }
    notify.info('Project opened', `Active project set to "${res.data.meta.name}".`);
  }

  async function handleEditProject(projSummary) {
    const values = await openProjectFormModal({
      title: 'Edit Project Details',
      submitLabel: 'Save Changes',
      initialName: projSummary.name,
      initialDescription: projSummary.description || '',
    });
    if (!values) return;

    const res = await store.updateProjectMeta(projSummary.id, values);
    if (!res.ok || !res.data) {
      notify.error('Update failed', res.errors.join(' '));
      return;
    }
    notify.success('Project updated', `Saved changes to "${res.data.meta.name}".`);
  }

  async function handleDuplicateProject(id) {
    const res = await store.duplicateProject(id);
    if (!res.ok || !res.data) {
      notify.error('Duplicate failed', res.errors.join(' '));
      return;
    }
    notify.success('Project duplicated', `Created "${res.data.meta.name}".`);
  }

  async function handleDeleteProject(projSummary) {
    const confirmed = await openConfirmModal({
      title: 'Delete Project?',
      message: `Delete "${projSummary.name}" from local storage? Export a JSON backup first if you want to keep a copy. This action cannot be undone.`,
      confirmLabel: 'Delete Project',
      danger: true,
    });
    if (!confirmed) return;

    const res = await store.deleteProject(projSummary.id);
    if (!res.ok) {
      notify.error('Delete failed', res.errors.join(' '));
      return;
    }
    notify.success('Project deleted', `Removed "${projSummary.name}".`);
  }

  async function handleExportProject(id) {
    const res = await store.exportProject(id);
    if (!res.ok || !res.json || !res.filename) {
      notify.error('Export failed', res.errors.join(' '));
      return;
    }
    downloadTextFile(res.filename, res.json, 'application/json;charset=utf-8');
    notify.success('Project exported', `Downloaded ${res.filename}.`);
  }

  const router = createRouter({
    routes: ROUTE_IDS,
    defaultRoute: 'dashboard',
    onChange: (route) => {
      store.setActiveRoute(route);
    },
  });

  const shell = createAppShell({
    mount,
    initialTheme,
    onNavigate: (route) => router.navigate(route),
    onToggleTheme: () => {
      currentTheme = toggleTheme();
      shell.sync({
        route: store.activeRoute,
        activeProject: store.activeProject,
        theme: currentTheme,
      });
      return currentTheme;
    },
    onNewProject: handleCreateProject,
  });

  function renderCurrentView() {
    const route = store.activeRoute;
    shell.sync({
      route,
      activeProject: store.activeProject,
      theme: currentTheme,
    });

    if (route === 'dashboard') {
      shell.setView(renderDashboardView({
        projects: store.projects,
        activeProject: store.activeProject,
        onNavigate: (r) => router.navigate(r),
        onNewProject: handleCreateProject,
        onOpenProject: handleOpenProject,
        onImportProject: triggerImport,
      }));
      return;
    }

    if (route === 'projects') {
      shell.setView(renderProjectsView({
        projects: store.projects,
        activeProject: store.activeProject,
        onCreate: handleCreateProject,
        onImport: triggerImport,
        onOpen: handleOpenProject,
        onEdit: handleEditProject,
        onDuplicate: handleDuplicateProject,
        onDelete: handleDeleteProject,
        onExport: handleExportProject,
      }));
      return;
    }

    shell.setView(renderPhasePlaceholderView({
      route,
      activeProject: store.activeProject,
      onNavigate: (r) => router.navigate(r),
    }));
  }

  bus.on('store:changed', renderCurrentView);

  await store.init();
  router.start();
}

bootstrap().catch((err) => {
  const mount = document.getElementById('app');
  if (mount) {
    mount.textContent = `LogicForge V2 failed to initialise: ${err instanceof Error ? err.message : String(err)}`;
  }
  console.error(err);
});
