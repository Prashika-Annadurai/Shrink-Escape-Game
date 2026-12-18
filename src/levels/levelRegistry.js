import { TOTAL_LEVELS } from '../core/constants.js';
import { LevelBase } from './levelBase.js';
import { LEVEL_CONFIGS } from './levelDesigns.js';

export { LEVEL_CONFIGS };

export class LevelRegistry {
  constructor(configs = LEVEL_CONFIGS) {
    if (configs.length !== TOTAL_LEVELS) {
      throw new Error(`Expected ${TOTAL_LEVELS} level configs, received ${configs.length}.`);
    }
    this.configs = configs;
    this.factories = new Map();
  }

  registerFactory(levelId, factoryFn) {
    this.factories.set(levelId, factoryFn);
  }

  getConfig(levelId) {
    return this.configs.find((cfg) => cfg.id === levelId) ?? null;
  }

  getAllConfigs() {
    return this.configs;
  }

  createLevel(levelId) {
    const config = this.getConfig(levelId);
    if (!config) {
      throw new Error(`Level ${levelId} is not registered.`);
    }

    const factory = this.factories.get(levelId);
    return factory ? factory(config) : new LevelBase(config);
  }
}
