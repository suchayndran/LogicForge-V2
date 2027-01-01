/**
 * Abstract persistence contract for LogicForge V2 projects.
 * Allows swapping localStorage for IndexedDB or a cloud REST API without changing UI or engines.
 */
export class StorageAdapter {
  async list() {
    throw new Error('StorageAdapter.list() is not implemented.');
  }

  /** @param {string} _id */
  async get(_id) {
    throw new Error('StorageAdapter.get() is not implemented.');
  }

  /** @param {Record<string, any>} _project */
  async save(_project) {
    throw new Error('StorageAdapter.save() is not implemented.');
  }

  /** @param {string} _id */
  async duplicate(_id) {
    throw new Error('StorageAdapter.duplicate() is not implemented.');
  }

  /** @param {string} _id */
  async delete(_id) {
    throw new Error('StorageAdapter.delete() is not implemented.');
  }

  /** @param {string} _id */
  async markOpened(_id) {
    throw new Error('StorageAdapter.markOpened() is not implemented.');
  }

  /** @param {string} _id */
  async export(_id) {
    throw new Error('StorageAdapter.export() is not implemented.');
  }

  /** @param {string} _rawJson */
  async import(_rawJson) {
    throw new Error('StorageAdapter.import() is not implemented.');
  }

  async getLastOpenedProjectId() {
    throw new Error('StorageAdapter.getLastOpenedProjectId() is not implemented.');
  }
}
