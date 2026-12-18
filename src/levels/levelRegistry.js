import { TOTAL_LEVELS } from '../core/constants.js';
import { LevelBase } from './levelBase.js';

/**
 * Scalable configuration registry for the 5 planned playable levels.
 * Each entry can later reference a dedicated Level subclass via `factory`.
 */
export const LEVEL_CONFIGS = Object.freeze([
  {
    id: 1,
    name: 'Macro Threshold',
    subtitle: 'Chamber 01 — Initial Calibration',
    accentColor: '#38bdf8',
    scaleRange: { min: 0.4, max: 1.0 },
    platforms: [
      { x: 0, y: 556, width: 1000, height: 44 },
      { x: 140, y: 452, width: 180, height: 22 },
      { x: 400, y: 372, width: 200, height: 22 },
      // Narrow 36px clearance passage: Tiny (26px) passes, Large (48px) is blocked
      { x: 520, y: 496, width: 130, height: 24 },
      { x: 680, y: 292, width: 190, height: 22 },
      { x: 220, y: 230, width: 140, height: 22 },
    ],
  },
  {
    id: 2,
    name: 'Ventilation Conduit',
    subtitle: 'Chamber 02 — Narrow Passages',
    accentColor: '#60a5fa',
    scaleRange: { min: 0.3, max: 1.0 },
  },
  {
    id: 3,
    name: 'Optical Prism Lab',
    subtitle: 'Chamber 03 — Precision Shifting',
    accentColor: '#818cf8',
    scaleRange: { min: 0.25, max: 1.0 },
  },
  {
    id: 4,
    name: 'Micro-Circuit Vault',
    subtitle: 'Chamber 04 — High-Density Grid',
    accentColor: '#34d399',
    scaleRange: { min: 0.18, max: 1.0 },
  },
  {
    id: 5,
    name: 'Quantum Core Exit',
    subtitle: 'Chamber 05 — Final Escape',
    accentColor: '#f472b6',
    scaleRange: { min: 0.12, max: 1.0 },
  },
]);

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
