/**
 * Base contract for all playable levels in SHRINK ESCAPE.
 * Subclasses override lifecycle hooks to implement level-specific mechanics.
 */
export class LevelBase {
  constructor(config) {
    if (!config || typeof config.id !== 'number') {
      throw new Error('LevelBase requires a valid level config with a numeric id.');
    }

    this.id = config.id;
    this.name = config.name;
    this.subtitle = config.subtitle ?? '';
    this.accentColor = config.accentColor ?? '#38bdf8';
    this.initialized = false;
  }

  init() {
    this.initialized = true;
  }

  update(_deltaTime) {
    // Implemented by concrete level modules when gameplay is added.
  }

  render(_ctx) {
    // Implemented by concrete level modules when gameplay is added.
  }

  reset() {
    this.init();
  }

  destroy() {
    this.initialized = false;
  }
}
