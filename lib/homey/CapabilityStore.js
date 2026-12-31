/** @typedef {import('../utils.js').Logger} Logger */

/**
 * @typedef {object} CapabilityHost
 * The subset of `Homey.Device` this store relies on.
 * @property {(id: string) => boolean} hasCapability
 * @property {(id: string) => unknown} getCapabilityValue
 * @property {(id: string, value: unknown) => Promise<void>} setCapabilityValue
 * @property {(id: string) => Promise<void>} addCapability
 * @property {(id: string) => Promise<void>} removeCapability
 * @property {(id: string, options: object) => Promise<void>} setCapabilityOptions
 */

/**
 * Write-through access to a device's capabilities that skips no-op writes,
 * which keeps Insights free of duplicate points and avoids needless I/O.
 */
export class CapabilityStore {
  /** @type {CapabilityHost} */
  #host;

  /** @type {Logger} */
  #logger;

  /** @type {Map<string, Promise<void>>} the last write per capability */
  #writes = new Map();

  /** @type {Promise<void>} the last capability added or removed */
  #changes = Promise.resolve();

  /**
   * @param {CapabilityHost} host
   * @param {Logger} logger
   */
  constructor(host, logger) {
    this.#host = host;
    this.#logger = logger;
  }

  /**
   * @param {string} id
   * @returns {boolean}
   */
  has(id) {
    return this.#host.hasCapability(id);
  }

  /**
   * @param {string} id
   * @returns {unknown} the current value, or `null` when the device lacks the capability
   */
  get(id) {
    if (!this.#host.hasCapability(id)) {
      return null;
    }

    return this.#host.getCapabilityValue(id);
  }

  /**
   * Sets a value when the capability exists and the value differs.
   * Failures are logged, never thrown: a stale reading must not break the stream.
   * Writes to one capability wait for each other. Else a value that returns
   * while the write before it is still busy looks unchanged and is skipped,
   * which left a fault of one moment showing until the app restarted.
   * @param {string} id
   * @param {unknown} value
   * @returns {Promise<void>}
   */
  async set(id, value) {
    const write = (this.#writes.get(id) ?? Promise.resolve()).then(() => this.#write(id, value));

    this.#writes.set(id, write);
    await write;
  }

  /**
   * @param {string} id
   * @param {unknown} value
   * @returns {Promise<void>}
   */
  async #write(id, value) {
    try {
      if (!this.#host.hasCapability(id) || this.#host.getCapabilityValue(id) === value) {
        return;
      }

      await this.#host.setCapabilityValue(id, value);
    } catch (error) {
      this.#logger.error(`Could not set ${id}:`, error);
    }
  }

  /**
   * @param {string} id
   * @param {object} [options]
   */
  async add(id, options = {}) {
    await this.#change(async () => {
      if (this.#host.hasCapability(id)) {
        return;
      }

      await this.#host.addCapability(id);

      if (Object.keys(options).length > 0) {
        await this.#host.setCapabilityOptions(id, options);
      }
    });
  }

  /** @param {string} id */
  async remove(id) {
    await this.#change(async () => {
      if (this.#host.hasCapability(id)) {
        await this.#host.removeCapability(id);
      }
    });
  }

  /**
   * Homey writes the whole list of capabilities with every one added. A unit
   * reports a dozen readings in one packet; added all at once, only the last
   * would remain. So they wait for each other.
   * @param {() => Promise<void>} task
   * @returns {Promise<void>}
   */
  async #change(task) {
    const change = this.#changes.then(task);

    // One that fails is for its caller; the next still gets its turn.
    this.#changes = change.catch(() => {});
    await change;
  }
}
