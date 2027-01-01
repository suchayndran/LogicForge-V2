import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  SCHEMA_VERSION,
  createProject,
  validateCircuitStructure,
  validateProject,
} from '../../src/core/project/schema.js';
import {
  cloneProject,
  deserializeProject,
  serializeProject,
} from '../../src/core/project/serializer.js';
import { LocalStorageAdapter } from '../../src/services/local-storage.js';
import { EventBus } from '../../src/services/event-bus.js';
import { parseHashRoute } from '../../src/services/router.js';
import { THEMES, getSavedTheme, setTheme, toggleTheme } from '../../src/services/theme.js';

/**
 * In-memory Storage double matching the Web Storage API.
 */
class MemoryStorage {
  constructor({ quotaAfterBytes = Infinity } = {}) {
    this._map = new Map();
    this._quotaAfterBytes = quotaAfterBytes;
  }

  get length() {
    return this._map.size;
  }

  key(index) {
    return [...this._map.keys()][index] ?? null;
  }

  getItem(key) {
    return this._map.has(key) ? this._map.get(key) : null;
  }

  setItem(key, value) {
    const str = String(value);
    const total = [...this._map.values()].reduce((acc, v) => acc + v.length, 0) + str.length;
    if (total > this._quotaAfterBytes) {
      const err = new Error('Storage quota exceeded');
      err.name = 'QuotaExceededError';
      throw err;
    }
    this._map.set(key, str);
  }

  removeItem(key) {
    this._map.delete(key);
  }
}

describe('Project schema & validation', () => {
  it('creates a valid project using schema v1.0.0', () => {
    const project = createProject({ name: 'Half Adder', description: 'Baseline test' });
    assert.equal(project.schemaVersion, SCHEMA_VERSION);
    assert.equal(project.meta.name, 'Half Adder');
    const result = validateProject(project);
    assert.equal(result.ok, true);
    assert.deepEqual(result.errors, []);
  });

  it('rejects empty name, invalid id, bad dates, and unsupported schemaVersion', () => {
    const base = createProject({ name: 'Valid' });

    assert.equal(validateProject({ ...base, meta: { ...base.meta, name: '   ' } }).ok, false);
    assert.equal(validateProject({ ...base, meta: { ...base.meta, id: 'bad id!' } }).ok, false);
    assert.equal(validateProject({ ...base, meta: { ...base.meta, createdAt: 'not-a-date' } }).ok, false);
    assert.equal(validateProject({ ...base, schemaVersion: '9.0.0' }).ok, false);
    assert.equal(validateProject({ ...base, schemaVersion: 'invalid' }).ok, false);
    assert.equal(validateProject(null).ok, false);
    assert.equal(validateProject([]).ok, false);
  });

  it('enforces circuit graph referential integrity and wire rules', () => {
    const validFanout = {
      components: {
        in1: { id: 'in1', type: 'INPUT', inputPinIds: [], outputPinIds: ['p_out'] },
        g1: { id: 'g1', type: 'NOT', inputPinIds: ['p_in1'], outputPinIds: ['p_g1y'] },
        g2: { id: 'g2', type: 'BUFFER', inputPinIds: ['p_in2'], outputPinIds: ['p_g2y'] },
      },
      pins: {
        p_out: { id: 'p_out', componentId: 'in1', direction: 'out' },
        p_in1: { id: 'p_in1', componentId: 'g1', direction: 'in' },
        p_g1y: { id: 'p_g1y', componentId: 'g1', direction: 'out' },
        p_in2: { id: 'p_in2', componentId: 'g2', direction: 'in' },
        p_g2y: { id: 'p_g2y', componentId: 'g2', direction: 'out' },
      },
      wires: {
        w1: { id: 'w1', fromPinId: 'p_out', toPinId: 'p_in1' },
        w2: { id: 'w2', fromPinId: 'p_out', toPinId: 'p_in2' },
      },
    };
    assert.equal(validateCircuitStructure(validFanout).ok, true);

    // Reverse wire direction (in -> out)
    const reversed = structuredClone(validFanout);
    reversed.wires.w1 = { id: 'w1', fromPinId: 'p_in1', toPinId: 'p_out' };
    assert.equal(validateCircuitStructure(reversed).ok, false);

    // Duplicate identical wire
    const duplicate = structuredClone(validFanout);
    duplicate.wires.w3 = { id: 'w3', fromPinId: 'p_out', toPinId: 'p_in1' };
    assert.equal(validateCircuitStructure(duplicate).ok, false);

    // Multiple drivers on single input pin
    const multiDriver = structuredClone(validFanout);
    multiDriver.wires.w3 = { id: 'w3', fromPinId: 'p_g2y', toPinId: 'p_in1' };
    const multiRes = validateCircuitStructure(multiDriver);
    assert.equal(multiRes.ok, false);
    assert.match(multiRes.errors.join(' '), /multiple wires/i);

    // Missing pin reference
    const dangling = structuredClone(validFanout);
    dangling.wires.w1.toPinId = 'p_missing';
    assert.equal(validateCircuitStructure(dangling).ok, false);
  });
});

describe('Project serialization & safe import', () => {
  it('roundtrips a project cleanly', () => {
    const project = createProject({ name: 'Full Adder', description: 'Roundtrip check' });
    const serialized = serializeProject(project);
    assert.equal(serialized.ok, true);

    const parsed = deserializeProject(serialized.json);
    assert.equal(parsed.ok, true);
    assert.equal(parsed.project.meta.id, project.meta.id);
    assert.equal(parsed.project.meta.name, 'Full Adder');
    assert.equal(parsed.idRegenerated, false);
  });

  it('rejects empty, malformed JSON, and future schema versions', () => {
    assert.equal(deserializeProject('').ok, false);
    assert.equal(deserializeProject('{bad json').ok, false);
    assert.equal(deserializeProject(JSON.stringify({ schemaVersion: '2.0.0' })).ok, false);
  });

  it('regenerates ID on collision during import', () => {
    const project = createProject({ name: 'MUX 2:1' });
    const { json } = serializeProject(project);
    const imported = deserializeProject(json, { existingIds: [project.meta.id] });

    assert.equal(imported.ok, true);
    assert.equal(imported.idRegenerated, true);
    assert.notEqual(imported.project.meta.id, project.meta.id);
    assert.equal(imported.warnings.length > 0, true);
  });

  it('cloneProject assigns a new ID and suffix', () => {
    const original = createProject({ name: 'Decoder' });
    const copy = cloneProject(original);
    assert.notEqual(copy.meta.id, original.meta.id);
    assert.equal(copy.meta.name, 'Decoder (Copy)');
    assert.equal(copy.meta.lastOpenedAt, null);
  });
});

describe('LocalStorageAdapter CRUD, recovery, and quota', () => {
  it('supports save, list, get, markOpened, duplicate, export, import, and delete', async () => {
    const mem = new MemoryStorage();
    const adapter = new LocalStorageAdapter({ storage: mem });

    const proj = createProject({ name: 'Counter Lab', description: '4-bit test' });
    const saved = await adapter.save(proj);
    assert.equal(saved.ok, true);

    const list1 = await adapter.list();
    assert.equal(list1.data.length, 1);
    assert.equal(list1.data[0].name, 'Counter Lab');

    const opened = await adapter.markOpened(proj.meta.id);
    assert.equal(opened.ok, true);
    assert.ok(opened.data.meta.lastOpenedAt);
    assert.equal(await adapter.getLastOpenedProjectId(), proj.meta.id);

    const dup = await adapter.duplicate(proj.meta.id);
    assert.equal(dup.ok, true);
    assert.notEqual(dup.data.meta.id, proj.meta.id);

    const exp = await adapter.export(proj.meta.id);
    assert.equal(exp.ok, true);
    assert.match(exp.filename, /\.logicforge\.json$/);

    const imp = await adapter.import(exp.json);
    assert.equal(imp.ok, true);
    assert.equal(imp.idRegenerated, true);

    const list2 = await adapter.list();
    assert.equal(list2.data.length, 3);

    const del = await adapter.delete(proj.meta.id);
    assert.equal(del.ok, true);
    assert.equal(await adapter.getLastOpenedProjectId(), null);
    assert.equal((await adapter.get(proj.meta.id)).ok, false);
  });

  it('rebuilds manifest index cleanly when manifest JSON is corrupted', async () => {
    const mem = new MemoryStorage();
    const adapter = new LocalStorageAdapter({ storage: mem });
    const proj = createProject({ name: 'Recovery Test' });
    await adapter.save(proj);

    // Corrupt manifest index
    mem.setItem('logicforge_v2:index', '{corrupted');

    const listed = await adapter.list();
    assert.equal(listed.ok, true);
    assert.equal(listed.data.length, 1);
    assert.equal(listed.data[0].id, proj.meta.id);
  });

  it('reports QUOTA_EXCEEDED gracefully without throwing', async () => {
    const mem = new MemoryStorage({ quotaAfterBytes: 100 });
    const adapter = new LocalStorageAdapter({ storage: mem });
    const proj = createProject({ name: 'Big Project', description: 'x'.repeat(200) });

    const res = await adapter.save(proj);
    assert.equal(res.ok, false);
    assert.equal(res.code, 'QUOTA_EXCEEDED');
  });

  it('rejects corrupt imported JSON without affecting existing projects', async () => {
    const mem = new MemoryStorage();
    const adapter = new LocalStorageAdapter({ storage: mem });
    await adapter.save(createProject({ name: 'Existing' }));

    const badImport = await adapter.import('not valid json');
    assert.equal(badImport.ok, false);
    assert.equal((await adapter.list()).data.length, 1);
  });
});

describe('Services: EventBus, Router, and Theme', () => {
  it('EventBus delivers events, honors once, and unsubscribes cleanly', () => {
    const bus = new EventBus();
    const calls = [];
    const unsub = bus.on('ping', (v) => calls.push(`on:${v}`));
    bus.once('ping', (v) => calls.push(`once:${v}`));

    bus.emit('ping', 1);
    bus.emit('ping', 2);
    unsub();
    bus.emit('ping', 3);

    assert.deepEqual(calls, ['on:1', 'once:1', 'on:2']);
  });

  it('parseHashRoute resolves known routes and falls back cleanly', () => {
    const routes = ['dashboard', 'projects', 'designer'];
    assert.equal(parseHashRoute('#/projects', routes, 'dashboard'), 'projects');
    assert.equal(parseHashRoute('#/DESIGNER?x=1', routes, 'dashboard'), 'designer');
    assert.equal(parseHashRoute('#/unknown-route', routes, 'dashboard'), 'dashboard');
    assert.equal(parseHashRoute('', routes, 'dashboard'), 'dashboard');
  });

  it('theme defaults to dark and persists toggles', () => {
    const mem = new MemoryStorage();
    const fakeRoot = { dataset: {}, style: {} };

    assert.equal(getSavedTheme(mem), THEMES.DARK);
    assert.equal(setTheme(THEMES.DARK, { storage: mem, root: fakeRoot }), THEMES.DARK);
    assert.equal(fakeRoot.dataset.theme, 'dark');

    assert.equal(toggleTheme({ storage: mem, root: fakeRoot }), THEMES.LIGHT);
    assert.equal(getSavedTheme(mem), THEMES.LIGHT);
    assert.equal(fakeRoot.dataset.theme, 'light');
  });
});
