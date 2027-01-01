/**
 * Application state store coordinating active project and persisted project catalog.
 */

import { createProject } from '../core/project/schema.js';

export class AppStore {
  /**
   * @param {{ storage: import('./storage-adapter.js').StorageAdapter, bus: import('./event-bus.js').EventBus }} deps
   */
  constructor({ storage, bus }) {
    this._storage = storage;
    this._bus = bus;
    this.projects = [];
    this.activeProject = null;
    this.lastOpenedProjectId = null;
    this.activeRoute = 'dashboard';
    this.initialized = false;
  }

  async init() {
    await this.refreshProjects();
    if (this.lastOpenedProjectId) {
      const opened = await this._storage.get(this.lastOpenedProjectId);
      if (opened.ok && opened.data) {
        this.activeProject = opened.data;
      }
    }
    this.initialized = true;
    this._emitChange();
  }

  _emitChange() {
    this._bus.emit('store:changed', {
      projects: this.projects,
      activeProject: this.activeProject,
      lastOpenedProjectId: this.lastOpenedProjectId,
      activeRoute: this.activeRoute,
    });
  }

  setActiveRoute(route) {
    this.activeRoute = route;
    this._emitChange();
  }

  async refreshProjects() {
    const result = await this._storage.list();
    if (result.ok) {
      this.projects = result.data;
      this.lastOpenedProjectId = result.lastOpenedProjectId || null;
      this._emitChange();
    }
    return result;
  }

  async createAndOpenProject({ name, description = '' }) {
    const draft = createProject({ name, description });
    const saved = await this._storage.save(draft);
    if (!saved.ok || !saved.data) {
      return saved;
    }

    const opened = await this._storage.markOpened(saved.data.meta.id);
    this.activeProject = opened.ok && opened.data ? opened.data : saved.data;
    await this.refreshProjects();
    return { ok: true, data: this.activeProject, errors: [] };
  }

  async openProject(id) {
    const opened = await this._storage.markOpened(id);
    if (!opened.ok || !opened.data) {
      return opened;
    }
    this.activeProject = opened.data;
    await this.refreshProjects();
    return opened;
  }

  async updateProjectMeta(id, { name, description }) {
    const existing = await this._storage.get(id);
    if (!existing.ok || !existing.data) {
      return existing;
    }

    const updated = {
      ...existing.data,
      meta: {
        ...existing.data.meta,
        name,
        description,
      },
    };
    const saved = await this._storage.save(updated);
    if (!saved.ok || !saved.data) {
      return saved;
    }
    if (this.activeProject?.meta?.id === id) {
      this.activeProject = saved.data;
    }
    await this.refreshProjects();
    return saved;
  }

  async duplicateProject(id) {
    const result = await this._storage.duplicate(id);
    if (result.ok) {
      await this.refreshProjects();
    }
    return result;
  }

  async deleteProject(id) {
    const result = await this._storage.delete(id);
    if (result.ok) {
      if (this.activeProject?.meta?.id === id) {
        this.activeProject = null;
      }
      await this.refreshProjects();
    }
    return result;
  }

  async exportProject(id) {
    return this._storage.export(id);
  }

  async importProject(rawJson) {
    const result = await this._storage.import(rawJson);
    if (result.ok) {
      await this.refreshProjects();
    }
    return result;
  }
}
