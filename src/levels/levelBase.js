import { RENDER_LAYERS } from '../core/constants.js';
import { drawGameObject, drawObstacle, drawPlatform } from '../rendering/drawUtils.js';

/**
 * Base contract for all playable levels in SHRINK ESCAPE.
 * Provides modular, layer-based rendering hooks for platforms, obstacles, and objects.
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
    this.scaleRange = config.scaleRange ?? { min: 0.25, max: 1.0 };

    this.platforms = config.platforms ? [...config.platforms] : [];
    this.obstacles = config.obstacles ? [...config.obstacles] : [];
    this.objects = config.objects ? [...config.objects] : [];
    this.initialized = false;
  }

  init() {
    this.initialized = true;
  }

  update(_deltaTime) {
    // Implemented by concrete level modules when gameplay is added.
  }

  /**
   * Registers this level's layered renderables into a RenderScene.
   */
  mountToScene(scene) {
    scene.add(RENDER_LAYERS.PLATFORMS, {
      render: (ctx) => this.renderPlatforms(ctx),
    });
    scene.add(RENDER_LAYERS.OBSTACLES, {
      render: (ctx, info) => this.renderObstacles(ctx, info?.elapsedTime ?? 0),
    });
    scene.add(RENDER_LAYERS.OBJECTS, {
      render: (ctx, info) => this.renderObjects(ctx, info?.elapsedTime ?? 0),
    });
  }

  renderPlatforms(ctx) {
    for (const platform of this.platforms) {
      drawPlatform(ctx, { accentColor: this.accentColor, ...platform });
    }
  }

  renderObstacles(ctx, elapsedTime = 0) {
    for (const obstacle of this.obstacles) {
      drawObstacle(ctx, { phase: elapsedTime, ...obstacle });
    }
  }

  renderObjects(ctx, elapsedTime = 0) {
    for (const obj of this.objects) {
      drawGameObject(ctx, { accentColor: this.accentColor, phase: elapsedTime, ...obj });
    }
  }

  render(ctx, elapsedTime = 0) {
    this.renderPlatforms(ctx);
    this.renderObstacles(ctx, elapsedTime);
    this.renderObjects(ctx, elapsedTime);
  }

  reset() {
    this.init();
  }

  destroy() {
    this.initialized = false;
  }
}
