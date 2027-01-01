/**
 * Safe project serialization, deserialization, and cloning utilities.
 * Pure module: zero DOM or storage dependencies.
 */

import {
  createEmptyWorkspaceData,
  generateId,
  validateProject,
} from './schema.js';
import { migrateProject } from './migrations.js';

/**
 * Serializes a validated project to formatted JSON.
 * @param {Record<string, any>} project
 * @returns {{ ok: boolean, json: string | null, errors: string[] }}
 */
export function serializeProject(project) {
  const validation = validateProject(project);
  if (!validation.ok) {
    return { ok: false, json: null, errors: validation.errors };
  }

  try {
    return {
      ok: true,
      json: JSON.stringify(project, null, 2),
      errors: [],
    };
  } catch (err) {
    return {
      ok: false,
      json: null,
      errors: [`Failed to serialize project: ${err instanceof Error ? err.message : String(err)}`],
    };
  }
}

/**
 * Normalizes optional workspace sub-objects to ensure complete shape after import.
 * @param {Record<string, any>} project
 */
function fillMissingWorkspaceDefaults(project) {
  const defaults = createEmptyWorkspaceData();
  const data = project.data || {};
  return {
    ...project,
    meta: {
      ...project.meta,
      name: project.meta.name.trim(),
      description: typeof project.meta.description === 'string' ? project.meta.description.trim() : '',
      lastOpenedAt: project.meta.lastOpenedAt || null,
    },
    data: {
      circuit: data.circuit || defaults.circuit,
      truthTable: { ...defaults.truthTable, ...(data.truthTable || {}) },
      simplifier: { ...defaults.simplifier, ...(data.simplifier || {}) },
      verilog: { ...defaults.verilog, ...(data.verilog || {}) },
      analysis: { ...defaults.analysis, ...(data.analysis || {}) },
    },
  };
}

/**
 * Safely parses, migrates, and validates an imported project JSON string.
 * @param {string} rawJson
 * @param {{ regenerateIdOnCollision?: boolean, alwaysRegenerateId?: boolean, existingIds?: Iterable<string> }} [options]
 * @returns {{ ok: boolean, project: Record<string, any> | null, errors: string[], warnings: string[], idRegenerated: boolean }}
 */
export function deserializeProject(rawJson, options = {}) {
  if (typeof rawJson !== 'string' || rawJson.trim().length === 0) {
    return {
      ok: false,
      project: null,
      errors: ['Project file is empty.'],
      warnings: [],
      idRegenerated: false,
    };
  }

  let parsed;
  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    return {
      ok: false,
      project: null,
      errors: [`Invalid JSON syntax: ${err instanceof Error ? err.message : String(err)}`],
      warnings: [],
      idRegenerated: false,
    };
  }

  const migration = migrateProject(parsed);
  if (!migration.ok || !migration.project) {
    return {
      ok: false,
      project: null,
      errors: migration.errors,
      warnings: [],
      idRegenerated: false,
    };
  }

  const validation = validateProject(migration.project);
  if (!validation.ok) {
    return {
      ok: false,
      project: null,
      errors: validation.errors,
      warnings: validation.warnings,
      idRegenerated: false,
    };
  }

  let project = fillMissingWorkspaceDefaults(migration.project);
  const existingSet = new Set(options.existingIds || []);
  let idRegenerated = false;
  const warnings = [...validation.warnings];

  if (migration.migratedFrom) {
    warnings.push(`Migrated from schema version ${migration.migratedFrom} to ${project.schemaVersion}.`);
  }

  const collides = existingSet.has(project.meta.id);
  if (options.alwaysRegenerateId || (options.regenerateIdOnCollision !== false && collides)) {
    let nextId = generateId('proj');
    while (existingSet.has(nextId)) {
      nextId = generateId('proj');
    }
    project = {
      ...project,
      meta: {
        ...project.meta,
        id: nextId,
        updatedAt: new Date().toISOString(),
        lastOpenedAt: null,
      },
    };
    idRegenerated = true;
    if (collides) {
      warnings.push('Imported project ID conflicted with an existing project; a new unique ID was assigned.');
    }
  }

  return {
    ok: true,
    project,
    errors: [],
    warnings,
    idRegenerated,
  };
}

/**
 * Deep-clones an existing project with a fresh ID and timestamps.
 * @param {Record<string, any>} project
 * @param {{ nameSuffix?: string }} [options]
 */
export function cloneProject(project, options = {}) {
  const suffix = options.nameSuffix ?? ' (Copy)';
  const now = new Date().toISOString();
  const copy = structuredClone(project);
  const nextName = `${project.meta.name.trim()}${suffix}`.slice(0, 120);

  copy.meta = {
    ...copy.meta,
    id: generateId('proj'),
    name: nextName,
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: null,
  };

  return copy;
}
