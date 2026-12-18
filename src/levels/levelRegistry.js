import { TOTAL_LEVELS } from '../core/constants.js';
import { LevelBase } from './levelBase.js';

/**
 * Scalable configuration registry for the 5 planned playable levels.
 * Obstacle, collectible, and portal schemas are reusable across all 5 levels.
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
      { x: 120, y: 452, width: 160, height: 22 },
      { x: 350, y: 368, width: 180, height: 22 },
      { x: 640, y: 304, width: 180, height: 22 },
    ],
    obstacles: [
      // Solid vertical wall
      { x: 292, y: 468, width: 24, height: 88, type: 'wall' },
      // Narrow 36px-clearance tunnel (Tiny 26px passes; Large 48px blocked)
      { x: 420, y: 496, width: 150, height: 24, type: 'narrowTunnel' },
      // Height-restricted gate (blocks Large; opens for Tiny)
      { x: 620, y: 486, width: 18, height: 70, type: 'heightGate', allowedForm: 'tiny' },
      // Low ceiling above upper platform (32px clearance)
      { x: 670, y: 248, width: 120, height: 24, type: 'lowCeiling' },
    ],
    collectibles: [
      { id: 'c1-1', x: 200, y: 420 },
      { id: 'c1-2', x: 495, y: 538 },
      { id: 'c1-3', x: 730, y: 288 },
    ],
    portal: { x: 910, y: 518, radius: 22 },
  },
  {
    id: 2,
    name: 'Ventilation Conduit',
    subtitle: 'Chamber 02 — Narrow Passages',
    accentColor: '#60a5fa',
    scaleRange: { min: 0.3, max: 1.0 },
    platforms: [{ x: 0, y: 556, width: 1000, height: 44 }],
    obstacles: [],
    collectibles: [],
    portal: { x: 910, y: 518, radius: 22 },
  },
  {
    id: 3,
    name: 'Optical Prism Lab',
    subtitle: 'Chamber 03 — Precision Shifting',
    accentColor: '#818cf8',
    scaleRange: { min: 0.25, max: 1.0 },
    platforms: [{ x: 0, y: 556, width: 1000, height: 44 }],
    obstacles: [],
    collectibles: [],
    portal: { x: 910, y: 518, radius: 22 },
  },
  {
    id: 4,
    name: 'Micro-Circuit Vault',
    subtitle: 'Chamber 04 — High-Density Grid',
    accentColor: '#34d399',
    scaleRange: { min: 0.18, max: 1.0 },
    platforms: [{ x: 0, y: 556, width: 1000, height: 44 }],
    obstacles: [],
    collectibles: [],
    portal: { x: 910, y: 518, radius: 22 },
  },
  {
    id: 5,
    name: 'Quantum Core Exit',
    subtitle: 'Chamber 05 — Final Escape',
    accentColor: '#f472b6',
    scaleRange: { min: 0.12, max: 1.0 },
    platforms: [{ x: 0, y: 556, width: 1000, height: 44 }],
    obstacles: [],
    collectibles: [],
    portal: { x: 910, y: 518, radius: 22 },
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
