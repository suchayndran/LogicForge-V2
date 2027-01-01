/**
 * localStorage-backed StorageAdapter with manifest indexing, safe import/export,
 * and explicit QuotaExceededError handling.
 */

import { StorageAdapter } from './storage-adapter.js';
import {
  isPlainObject,
  toProjectSummary,
  validateProject,
} from '../core/project/schema.js';
import {
  cloneProject,
  deserializeProject,
  serializeProject,
} from '../core/project/serializer.js';

const DEFAULT_PREFIX = 'logicforge_v2:';

/**
 * Checks whether a thrown error represents a browser storage quota limit.
 * @param {unknown} err
 * @returns {boolean}
 */
function isQuotaError(err) {
  if (!err || typeof err !== 'object') return false;
  const e = /** @type {{ name?: string, code?: number }} */ (err);
  return e.name === 'QuotaExceededError'
    || e.name === 'NS_ERROR_DOM_QUOTA_REACHED'
    || e.code === 22
    || e.code === 1014;
}

export class LocalStorageAdapter extends StorageAdapter {
  /**
   * @param {{ storage?: Storage, prefix?: string }} [options]
   */
  constructor(options = {}) {
    super();
    this._storage = options.storage ?? globalThis.localStorage;
    this._prefix = options.prefix ?? DEFAULT_PREFIX;
    this._indexKey = `${this._prefix}index`;
    this._projectPrefix = `${this._prefix}project:`;
  }

  _projectKey(id) {
    return `${this._projectPrefix}${id}`;
  }

  _readManifest() {
    try {
      const raw = this._storage.getItem(this._indexKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (isPlainObject(parsed) && Array.isArray(parsed.projects)) {
          return {
            version: 1,
            lastOpenedProjectId: typeof parsed.lastOpenedProjectId === 'string'
              ? parsed.lastOpenedProjectId
              : null,
            projects: parsed.projects,
          };
        }
      }
    } catch {
      // Fall through to rebuild manifest from valid project entries
    }

    return this._rebuildManifest();
  }

  _rebuildManifest() {
    const projects = [];
    try {
      const len = this._storage.length;
      for (let i = 0; i < len; i += 1) {
        const key = this._storage.key(i);
        if (!key || !key.startsWith(this._projectPrefix)) continue;
        const raw = this._storage.getItem(key);
        if (!raw) continue;
        const parsed = deserializeProject(raw, { regenerateIdOnCollision: false });
        if (parsed.ok && parsed.project) {
          projects.push(toProjectSummary(parsed.project));
        }
      }
    } catch {
      // Keep best-effort empty manifest if storage cannot be enumerated
    }

    const manifest = {
      version: 1,
      lastOpenedProjectId: null,
      projects,
    };
    this._writeManifest(manifest);
    return manifest;
  }

  _writeManifest(manifest) {
    this._storage.setItem(this._indexKey, JSON.stringify(manifest));
  }

  async list() {
    const manifest = this._readManifest();
    const sorted = [...manifest.projects].sort(
      (a, b) => Date.parse(b.updatedAt || 0) - Date.parse(a.updatedAt || 0),
    );
    return {
      ok: true,
      data: sorted,
      lastOpenedProjectId: manifest.lastOpenedProjectId,
      errors: [],
    };
  }

  async getLastOpenedProjectId() {
    const manifest = this._readManifest();
    return manifest.lastOpenedProjectId;
  }

  async get(id) {
    if (typeof id !== 'string' || !id) {
      return { ok: false, data: null, errors: ['Invalid project ID.'] };
    }

    let raw;
    try {
      raw = this._storage.getItem(this._projectKey(id));
    } catch (err) {
      return {
        ok: false,
        data: null,
        errors: [`Unable to read project from local storage: ${err instanceof Error ? err.message : String(err)}`],
      };
    }

    if (!raw) {
      return { ok: false, data: null, errors: [`Project "${id}" was not found.`] };
    }

    const result = deserializeProject(raw, { regenerateIdOnCollision: false });
    if (!result.ok || !result.project) {
      return {
        ok: false,
        data: null,
        errors: [`Stored project "${id}" is invalid or corrupted: ${result.errors.join(' ')}`],
      };
    }

    return { ok: true, data: result.project, warnings: result.warnings, errors: [] };
  }

  async save(project) {
    const validation = validateProject(project);
    if (!validation.ok) {
      return { ok: false, data: null, errors: validation.errors };
    }

    const toStore = {
      ...project,
      meta: {
        ...project.meta,
        name: project.meta.name.trim(),
        description: (project.meta.description || '').trim(),
        updatedAt: new Date().toISOString(),
      },
    };

    const serialized = serializeProject(toStore);
    if (!serialized.ok || !serialized.json) {
      return { ok: false, data: null, errors: serialized.errors };
    }

    try {
      this._storage.setItem(this._projectKey(toStore.meta.id), serialized.json);
      const manifest = this._readManifest();
      const summary = toProjectSummary(toStore);
      const existingIdx = manifest.projects.findIndex((p) => p.id === summary.id);
      if (existingIdx >= 0) {
        manifest.projects[existingIdx] = summary;
      } else {
        manifest.projects.push(summary);
      }
      this._writeManifest(manifest);
      return { ok: true, data: toStore, summary, errors: [] };
    } catch (err) {
      if (isQuotaError(err)) {
        return {
          ok: false,
          data: null,
          code: 'QUOTA_EXCEEDED',
          errors: ['Browser local storage quota exceeded. Export and delete unused projects to free space.'],
        };
      }
      return {
        ok: false,
        data: null,
        errors: [`Failed to save project: ${err instanceof Error ? err.message : String(err)}`],
      };
    }
  }

  async duplicate(id) {
    const existing = await this.get(id);
    if (!existing.ok || !existing.data) {
      return existing;
    }

    const copy = cloneProject(existing.data, { nameSuffix: ' (Copy)' });
    return this.save(copy);
  }

  async delete(id) {
    if (typeof id !== 'string' || !id) {
      return { ok: false, errors: ['Invalid project ID.'] };
    }

    try {
      this._storage.removeItem(this._projectKey(id));
      const manifest = this._readManifest();
      manifest.projects = manifest.projects.filter((p) => p.id !== id);
      if (manifest.lastOpenedProjectId === id) {
        manifest.lastOpenedProjectId = null;
      }
      this._writeManifest(manifest);
      return { ok: true, errors: [] };
    } catch (err) {
      return {
        ok: false,
        errors: [`Failed to delete project: ${err instanceof Error ? err.message : String(err)}`],
      };
    }
  }

  async markOpened(id) {
    const existing = await this.get(id);
    if (!existing.ok || !existing.data) {
      return existing;
    }

    const now = new Date().toISOString();
    const updated = {
      ...existing.data,
      meta: {
        ...existing.data.meta,
        lastOpenedAt: now,
      },
    };

    const serialized = serializeProject(updated);
    if (!serialized.ok || !serialized.json) {
      return { ok: false, data: null, errors: serialized.errors };
    }

    try {
      this._storage.setItem(this._projectKey(id), serialized.json);
      const manifest = this._readManifest();
      const summary = toProjectSummary(updated);
      const idx = manifest.projects.findIndex((p) => p.id === id);
      if (idx >= 0) {
        manifest.projects[idx] = summary;
      } else {
        manifest.projects.push(summary);
      }
      manifest.lastOpenedProjectId = id;
      this._writeManifest(manifest);
      return { ok: true, data: updated, summary, errors: [] };
    } catch (err) {
      if (isQuotaError(err)) {
        return {
          ok: false,
          data: null,
          code: 'QUOTA_EXCEEDED',
          errors: ['Browser local storage quota exceeded while updating recent timestamp.'],
        };
      }
      return {
        ok: false,
        data: null,
        errors: [`Failed to mark project opened: ${err instanceof Error ? err.message : String(err)}`],
      };
    }
  }

  async export(id) {
    const existing = await this.get(id);
    if (!existing.ok || !existing.data) {
      return { ok: false, json: null, filename: null, errors: existing.errors };
    }

    const serialized = serializeProject(existing.data);
    if (!serialized.ok || !serialized.json) {
      return { ok: false, json: null, filename: null, errors: serialized.errors };
    }

    const safeSlug = existing.data.meta.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'logicforge-project';

    return {
      ok: true,
      json: serialized.json,
      filename: `${safeSlug}.logicforge.json`,
      errors: [],
    };
  }

  async import(rawJson) {
    const manifest = this._readManifest();
    const existingIds = manifest.projects.map((p) => p.id);

    const parsed = deserializeProject(rawJson, {
      regenerateIdOnCollision: true,
      existingIds,
    });

    if (!parsed.ok || !parsed.project) {
      return { ok: false, data: null, warnings: parsed.warnings, errors: parsed.errors };
    }

    const saved = await this.save(parsed.project);
    if (!saved.ok) {
      return { ...saved, warnings: parsed.warnings };
    }

    return {
      ok: true,
      data: saved.data,
      summary: saved.summary,
      warnings: parsed.warnings,
      idRegenerated: parsed.idRegenerated,
      errors: [],
    };
  }
}
