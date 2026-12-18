import { TOTAL_LEVELS } from '../core/constants.js';
import { Level1 } from './level1.js';
import { Level2 } from './level2.js';
import { Level3 } from './level3.js';
import { Level4 } from './level4.js';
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
    this.registerFactory(1, (config) => new Level1(config));
    this.registerFactory(2, (config) => new Level2(config));
    this.registerFactory(3, (config) => new Level3(config));
    this.registerFactory(4, (config) => new Level4(config));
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
