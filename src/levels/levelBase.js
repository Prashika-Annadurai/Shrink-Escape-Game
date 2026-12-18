import { CANVAS_HEIGHT, RENDER_LAYERS } from '../core/constants.js';
import { isColliderSolidForForm, overlapsCircleAABB } from '../physics/physics.js';
import { drawGameObject, drawHintBadge, drawObstacle, drawPlatform } from '../rendering/drawUtils.js';

/**
 * Base contract for all playable levels in SHRINK ESCAPE.
 * Provides modular, layer-based rendering, checkpoints, fall recovery, and object hooks.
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
    this.theme = config.theme ?? null;
    this.spawn = config.spawn ? { ...config.spawn } : { x: 56, y: 508 };
    this.allowFallOut = Boolean(config.allowFallOut);

    this.config = config;
    this.platforms = [];
    this.obstacles = [];
    this.objects = [];
    this.collectibles = [];
    this.checkpoints = [];
    this.hints = [];
    this.portal = null;

    this.activeSpawn = { x: this.spawn.x, bottomY: this.spawn.y + 48 };
    this.collectedCount = 0;
    this.portalReached = false;
    this.recoveryCount = 0;
    this.playerForm = 'large';
    this.initialized = false;
  }

  init() {
    this.platforms = this.config.platforms ? this.config.platforms.map((p) => ({ ...p })) : [];
    this.obstacles = this.config.obstacles ? this.config.obstacles.map((o) => ({ ...o })) : [];
    this.objects = this.config.objects ? this.config.objects.map((obj) => ({ ...obj })) : [];
    this.collectibles = this.config.collectibles
      ? this.config.collectibles.map((c) => ({
          radius: 11,
          collected: false,
          ...c,
          type: 'collectible',
        }))
      : [];
    this.checkpoints = this.config.checkpoints
      ? this.config.checkpoints.map((cp) => ({
          radius: 20,
          activated: false,
          ...cp,
          type: 'checkpoint',
        }))
      : [];
    this.hints = this.config.hints ? this.config.hints.map((h) => ({ ...h })) : [];
    this.portal = this.config.portal
      ? { radius: 22, ...this.config.portal, type: 'portal' }
      : null;

    this.activeSpawn = { x: this.spawn.x, bottomY: this.spawn.y + 48 };
    this.collectedCount = 0;
    this.portalReached = false;
    this.recoveryCount = 0;
    this.initialized = true;
  }

  get totalCollectibles() {
    return this.collectibles.length;
  }

  get isPortalUnlocked() {
    return this.collectedCount >= this.totalCollectibles;
  }

  /**
   * Returns all solid colliders active for the given player form.
   */
  getSolidCollidersForForm(form) {
    const activeObstacles = this.obstacles.filter((obstacle) =>
      isColliderSolidForForm(obstacle, form)
    );
    return [...this.platforms, ...activeObstacles];
  }

  recoverPlayer(player) {
    player.x = this.activeSpawn.x;
    player.y = this.activeSpawn.bottomY - player.height;
    player.vx = 0;
    player.vy = 0;
    player.isGrounded = false;
    player.isJumping = false;
    this.recoveryCount += 1;

    if (typeof player.spawnTransformEffects === 'function') {
      player.spawnTransformEffects(this.accentColor);
    }
  }

  update(_deltaTime, player) {
    if (!player) {
      return;
    }

    this.playerForm = player.form;

    if (this.allowFallOut && player.y > CANVAS_HEIGHT + 20) {
      this.recoverPlayer(player);
    }

    for (const cp of this.checkpoints) {
      if (!cp.activated && overlapsCircleAABB({ x: cp.x, y: cp.y - 16, radius: cp.radius }, player)) {
        cp.activated = true;
        this.activeSpawn = {
          x: cp.x - player.width / 2,
          bottomY: cp.y,
        };
      }
    }

    for (const item of this.collectibles) {
      if (!item.collected && overlapsCircleAABB(item, player)) {
        item.collected = true;
        this.collectedCount += 1;
      }
    }

    if (this.portal && this.isPortalUnlocked && overlapsCircleAABB(this.portal, player)) {
      this.portalReached = true;
    }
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
      drawObstacle(ctx, {
        phase: elapsedTime,
        playerForm: this.playerForm,
        ...obstacle,
      });
    }
  }

  renderObjects(ctx, elapsedTime = 0) {
    // Subtle start-point pad indicator
    ctx.save();
    const padX = this.spawn.x + 17;
    const padY = this.spawn.y + 48;
    ctx.strokeStyle = this.accentColor;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padX - 16, padY - 2);
    ctx.lineTo(padX + 16, padY - 2);
    ctx.stroke();
    ctx.fillStyle = this.accentColor;
    ctx.font = '700 8px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('START', padX, padY - 8);
    ctx.restore();

    for (const hint of this.hints) {
      drawHintBadge(ctx, { accentColor: this.accentColor, ...hint });
    }

    for (const cp of this.checkpoints) {
      drawGameObject(ctx, {
        phase: elapsedTime,
        unlocked: cp.activated,
        ...cp,
      });
    }

    for (const obj of this.objects) {
      drawGameObject(ctx, { accentColor: this.accentColor, phase: elapsedTime, ...obj });
    }

    for (const item of this.collectibles) {
      drawGameObject(ctx, {
        accentColor: '#818cf8',
        phase: elapsedTime,
        ...item,
      });
    }

    if (this.portal) {
      drawGameObject(ctx, {
        accentColor: this.accentColor,
        phase: elapsedTime,
        unlocked: this.isPortalUnlocked,
        reached: this.portalReached,
        ...this.portal,
      });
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
