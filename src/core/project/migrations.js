/**
 * Versioned project migration registry.
 * Add pure upgrade functions here when schemaVersion advances beyond 1.0.0.
 */

import { SCHEMA_VERSION, SUPPORTED_SCHEMA_MAJOR, isPlainObject } from './schema.js';

/**
 * Map of "fromVersion" -> (projectObject) => upgradedProjectObject.
 * @type {Record<string, (doc: Record<string, any>) => Record<string, any>>}
 */
const MIGRATIONS = Object.freeze({
  // Future example: '1.0.0': (doc) => ({ ...doc, schemaVersion: '2.0.0', ... })
});

/**
 * Attempts to migrate a parsed project document to the current schema version.
 * Never mutates the input object.
 * @param {unknown} rawDoc
 * @returns {{ ok: boolean, project: Record<string, any> | null, migratedFrom: string | null, errors: string[] }}
 */
export function migrateProject(rawDoc) {
  if (!isPlainObject(rawDoc)) {
    return {
      ok: false,
      project: null,
      migratedFrom: null,
      errors: ['Project document must be a JSON object.'],
    };
  }

  const version = typeof rawDoc.schemaVersion === 'string' ? rawDoc.schemaVersion.trim() : '';
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!match) {
    return {
      ok: false,
      project: null,
      migratedFrom: null,
      errors: [`Missing or invalid schemaVersion "${rawDoc.schemaVersion}".`],
    };
  }

  const major = Number(match[1]);
  if (major > SUPPORTED_SCHEMA_MAJOR) {
    return {
      ok: false,
      project: null,
      migratedFrom: null,
      errors: [`Project schemaVersion "${version}" is newer than supported version "${SCHEMA_VERSION}".`],
    };
  }

  let working = structuredClone(rawDoc);
  const originalVersion = version;
  let guard = 0;

  while (working.schemaVersion !== SCHEMA_VERSION && MIGRATIONS[working.schemaVersion]) {
    guard += 1;
    if (guard > 20) {
      return {
        ok: false,
        project: null,
        migratedFrom: originalVersion,
        errors: ['Migration loop detected while upgrading project schema.'],
      };
    }
    working = MIGRATIONS[working.schemaVersion](working);
  }

  if (major !== SUPPORTED_SCHEMA_MAJOR) {
    return {
      ok: false,
      project: null,
      migratedFrom: originalVersion,
      errors: [`No migration path found from schemaVersion "${originalVersion}" to "${SCHEMA_VERSION}".`],
    };
  }

  return {
    ok: true,
    project: working,
    migratedFrom: originalVersion !== SCHEMA_VERSION ? originalVersion : null,
    errors: [],
  };
}
