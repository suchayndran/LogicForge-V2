/**
 * Versioned project schema and validation for LogicForge V2.
 * Pure module: zero DOM or storage dependencies.
 */

export const SCHEMA_VERSION = '1.0.0';
export const SUPPORTED_SCHEMA_MAJOR = 1;
export const MAX_PROJECT_NAME_LENGTH = 120;
export const MAX_PROJECT_DESC_LENGTH = 1000;

/**
 * Generates a collision-resistant identifier with a semantic prefix.
 * @param {string} [prefix='proj']
 * @returns {string}
 */
export function generateId(prefix = 'proj') {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return `${prefix}_${globalThis.crypto.randomUUID().replaceAll('-', '').slice(0, 16)}`;
  }
  const timePart = Date.now().toString(36);
  const randPart = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${timePart}_${randPart}`;
}

/**
 * Checks whether a value is a non-null plain object (not an array).
 * @param {unknown} value
 * @returns {value is Record<string, any>}
 */
export function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Checks whether a string is a valid ISO 8601 date timestamp.
 * @param {unknown} value
 * @returns {boolean}
 */
function isValidIsoDate(value) {
  if (typeof value !== 'string' || value.trim().length < 10) return false;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed);
}

/**
 * Creates a clean empty normalized circuit graph container.
 * @returns {{ components: Record<string, any>, pins: Record<string, any>, wires: Record<string, any> }}
 */
export function createEmptyCircuitGraph() {
  return {
    components: {},
    pins: {},
    wires: {},
  };
}

/**
 * Creates default empty workspace data sections.
 */
export function createEmptyWorkspaceData() {
  return {
    circuit: createEmptyCircuitGraph(),
    truthTable: {
      expression: '',
      variables: [],
      implicitAnd: true,
    },
    simplifier: {
      expression: '',
      implicitAnd: true,
    },
    verilog: {
      filename: 'module.v',
      code: '',
    },
    analysis: {
      delayParams: {},
      importedReports: [],
    },
  };
}

/**
 * Creates a new valid LogicForge V2 project object.
 * @param {{ name: string, description?: string, id?: string, createdAt?: string, updatedAt?: string, lastOpenedAt?: string | null }} params
 */
export function createProject({
  name,
  description = '',
  id = generateId('proj'),
  createdAt = new Date().toISOString(),
  updatedAt = createdAt,
  lastOpenedAt = null,
}) {
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanDesc = typeof description === 'string' ? description.trim() : '';

  return {
    schemaVersion: SCHEMA_VERSION,
    meta: {
      id,
      name: cleanName,
      description: cleanDesc,
      createdAt,
      updatedAt,
      lastOpenedAt,
    },
    data: createEmptyWorkspaceData(),
  };
}

/**
 * Extracts lightweight metadata summary for manifest indexing.
 * @param {any} project
 */
export function toProjectSummary(project) {
  const componentCount = isPlainObject(project?.data?.circuit?.components)
    ? Object.keys(project.data.circuit.components).length
    : 0;
  const wireCount = isPlainObject(project?.data?.circuit?.wires)
    ? Object.keys(project.data.circuit.wires).length
    : 0;
  const hasVerilog = typeof project?.data?.verilog?.code === 'string'
    && project.data.verilog.code.trim().length > 0;
  const hasBooleanExpr = (
    (typeof project?.data?.truthTable?.expression === 'string' && project.data.truthTable.expression.trim().length > 0)
    || (typeof project?.data?.simplifier?.expression === 'string' && project.data.simplifier.expression.trim().length > 0)
  );

  return {
    id: project.meta.id,
    name: project.meta.name,
    description: project.meta.description || '',
    createdAt: project.meta.createdAt,
    updatedAt: project.meta.updatedAt,
    lastOpenedAt: project.meta.lastOpenedAt || null,
    schemaVersion: project.schemaVersion,
    stats: {
      componentCount,
      wireCount,
      hasVerilog,
      hasBooleanExpr,
    },
  };
}

/**
 * Validates circuit graph referential integrity and wire constraints.
 * Ready for Phase 2 circuit engine reuse.
 * @param {unknown} circuit
 * @returns {{ ok: boolean, errors: string[], warnings: string[] }}
 */
export function validateCircuitStructure(circuit) {
  const errors = [];
  const warnings = [];

  if (!isPlainObject(circuit)) {
    return { ok: false, errors: ['data.circuit must be an object.'], warnings };
  }

  const { components, pins, wires } = circuit;
  if (!isPlainObject(components)) errors.push('data.circuit.components must be an object.');
  if (!isPlainObject(pins)) errors.push('data.circuit.pins must be an object.');
  if (!isPlainObject(wires)) errors.push('data.circuit.wires must be an object.');

  if (errors.length > 0) {
    return { ok: false, errors, warnings };
  }

  // Validate pins belong to existing components
  for (const [pinId, pin] of Object.entries(pins)) {
    if (!isPlainObject(pin)) {
      errors.push(`Pin "${pinId}" must be an object.`);
      continue;
    }
    if (!pin.componentId || !Object.hasOwn(components, pin.componentId)) {
      errors.push(`Pin "${pinId}" references missing component "${pin.componentId}".`);
    }
    if (pin.direction !== 'in' && pin.direction !== 'out') {
      errors.push(`Pin "${pinId}" has invalid direction "${pin.direction}". Expected "in" or "out".`);
    }
  }

  // Validate components reference existing pins
  for (const [compId, comp] of Object.entries(components)) {
    if (!isPlainObject(comp)) {
      errors.push(`Component "${compId}" must be an object.`);
      continue;
    }
    if (typeof comp.type !== 'string' || comp.type.trim().length === 0) {
      errors.push(`Component "${compId}" is missing a valid type.`);
    }
    for (const key of ['inputPinIds', 'outputPinIds']) {
      if (comp[key] !== undefined && !Array.isArray(comp[key])) {
        errors.push(`Component "${compId}".${key} must be an array.`);
      } else if (Array.isArray(comp[key])) {
        for (const pId of comp[key]) {
          if (!Object.hasOwn(pins, pId)) {
            errors.push(`Component "${compId}" references missing pin "${pId}" in ${key}.`);
          }
        }
      }
    }
  }

  // Validate wires: endpoints exist, out -> in direction, no duplicate pairs, single driver per input
  const seenPairs = new Set();
  const drivenInputs = new Map();

  for (const [wireId, wire] of Object.entries(wires)) {
    if (!isPlainObject(wire)) {
      errors.push(`Wire "${wireId}" must be an object.`);
      continue;
    }
    const { fromPinId, toPinId } = wire;
    if (!fromPinId || !Object.hasOwn(pins, fromPinId)) {
      errors.push(`Wire "${wireId}" references missing source pin "${fromPinId}".`);
      continue;
    }
    if (!toPinId || !Object.hasOwn(pins, toPinId)) {
      errors.push(`Wire "${wireId}" references missing destination pin "${toPinId}".`);
      continue;
    }
    const fromPin = pins[fromPinId];
    const toPin = pins[toPinId];
    if (fromPin.direction !== 'out' || toPin.direction !== 'in') {
      errors.push(`Wire "${wireId}" must connect an output pin to an input pin (${fromPin.direction} -> ${toPin.direction}).`);
    }
    const pairKey = `${fromPinId}->${toPinId}`;
    if (seenPairs.has(pairKey)) {
      errors.push(`Duplicate wire "${wireId}" connecting "${fromPinId}" to "${toPinId}".`);
    } else {
      seenPairs.add(pairKey);
    }
    if (drivenInputs.has(toPinId)) {
      errors.push(`Input pin "${toPinId}" is driven by multiple wires ("${drivenInputs.get(toPinId)}" and "${wireId}").`);
    } else {
      drivenInputs.set(toPinId, wireId);
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * Validates a full LogicForge V2 project object without mutating it.
 * @param {unknown} candidate
 * @returns {{ ok: boolean, errors: string[], warnings: string[] }}
 */
export function validateProject(candidate) {
  const errors = [];
  const warnings = [];

  if (!isPlainObject(candidate)) {
    return { ok: false, errors: ['Project file must be a JSON object.'], warnings };
  }

  // Schema version check
  if (typeof candidate.schemaVersion !== 'string') {
    errors.push('Missing or invalid "schemaVersion" string.');
  } else {
    const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(candidate.schemaVersion.trim());
    if (!match) {
      errors.push(`Invalid schemaVersion format "${candidate.schemaVersion}". Expected semver (e.g. "1.0.0").`);
    } else {
      const major = Number(match[1]);
      if (major !== SUPPORTED_SCHEMA_MAJOR) {
        errors.push(`Unsupported schemaVersion "${candidate.schemaVersion}". This build supports major version ${SUPPORTED_SCHEMA_MAJOR}.x.x.`);
      }
    }
  }

  // Metadata validation
  if (!isPlainObject(candidate.meta)) {
    errors.push('Missing or invalid "meta" object.');
  } else {
    const { id, name, description, createdAt, updatedAt, lastOpenedAt } = candidate.meta;

    if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{3,80}$/.test(id)) {
      errors.push('meta.id must be 3-80 characters containing only letters, digits, underscores, or hyphens.');
    }

    if (typeof name !== 'string' || name.trim().length === 0) {
      errors.push('Project name (meta.name) is required.');
    } else if (name.trim().length > MAX_PROJECT_NAME_LENGTH) {
      errors.push(`Project name must be ${MAX_PROJECT_NAME_LENGTH} characters or fewer.`);
    }

    if (description !== undefined && typeof description !== 'string') {
      errors.push('meta.description must be a string.');
    } else if (typeof description === 'string' && description.length > MAX_PROJECT_DESC_LENGTH) {
      errors.push(`Project description must be ${MAX_PROJECT_DESC_LENGTH} characters or fewer.`);
    }

    if (!isValidIsoDate(createdAt)) {
      errors.push('meta.createdAt must be a valid ISO date string.');
    }
    if (!isValidIsoDate(updatedAt)) {
      errors.push('meta.updatedAt must be a valid ISO date string.');
    }
    if (lastOpenedAt !== undefined && lastOpenedAt !== null && !isValidIsoDate(lastOpenedAt)) {
      errors.push('meta.lastOpenedAt must be null or a valid ISO date string.');
    }
  }

  // Workspace data validation
  if (!isPlainObject(candidate.data)) {
    errors.push('Missing or invalid "data" object.');
  } else {
    const circuitCheck = validateCircuitStructure(candidate.data.circuit);
    errors.push(...circuitCheck.errors);
    warnings.push(...circuitCheck.warnings);

    if (candidate.data.truthTable !== undefined && !isPlainObject(candidate.data.truthTable)) {
      errors.push('data.truthTable must be an object.');
    }
    if (candidate.data.simplifier !== undefined && !isPlainObject(candidate.data.simplifier)) {
      errors.push('data.simplifier must be an object.');
    }
    if (candidate.data.verilog !== undefined) {
      if (!isPlainObject(candidate.data.verilog)) {
        errors.push('data.verilog must be an object.');
      } else if (
        candidate.data.verilog.code !== undefined
        && typeof candidate.data.verilog.code !== 'string'
      ) {
        errors.push('data.verilog.code must be a string.');
      }
    }
    if (candidate.data.analysis !== undefined && !isPlainObject(candidate.data.analysis)) {
      errors.push('data.analysis must be an object.');
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}
