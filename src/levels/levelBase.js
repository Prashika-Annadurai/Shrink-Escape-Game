import { CANVAS_HEIGHT, PALETTE, RENDER_LAYERS } from '../core/constants.js';
import { isColliderSolidForForm, overlapsCircleAABB } from '../physics/physics.js';
import { drawGameObject, drawHintBadge, drawObstacle, drawPlatform } from '../rendering/drawUtils.js';

/**
 * Base contract for all playable levels in SHRINK ESCAPE.
 * Provides layered rendering, checkpoints, fall recovery, particle feedback, and scoring.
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
    this.effects = [];
    this.portal = null;

    this.activeSpawn = { x: this.spawn.x, bottomY: this.spawn.y + 48 };
    this.collectedCount = 0;
    this.portalReached = false;
    this.recoveryCount = 0;
    this.elapsedTime = 0;
    this.playerForm = 'large';
    this.initialized = false;

    this.callbacks = {};
  }

  setCallbacks(callbacks = {}) {
    this.callbacks = callbacks;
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
    this.effects = [];
    this.portal = this.config.portal
      ? { radius: 22, ...this.config.portal, type: 'portal' }
      : null;

    this.activeSpawn = { x: this.spawn.x, bottomY: this.spawn.y + 48 };
    this.collectedCount = 0;
    this.portalReached = false;
    this.recoveryCount = 0;
    this.elapsedTime = 0;
    this.initialized = true;
  }

  get totalCollectibles() {
    return this.collectibles.length;
  }

  get isPortalUnlocked() {
    return this.collectedCount >= this.totalCollectibles;
  }

  getScoreBreakdown() {
    const coresScore = this.collectedCount * 100;
    const timeBonus = Math.max(0, Math.round(450 - this.elapsedTime * 8));
    const noFallBonus = this.recoveryCount === 0 ? 150 : 0;
    return {
      coresScore,
      timeBonus,
      noFallBonus,
      total: coresScore + timeBonus + noFallBonus,
      elapsedTime: this.elapsedTime,
    };
  }

  getSolidCollidersForForm(form) {
    const activeObstacles = this.obstacles.filter((obstacle) =>
      isColliderSolidForForm(obstacle, form)
    );
    return [...this.platforms, ...activeObstacles];
  }

  spawnBurstFeedback(x, y, color, label) {
    this.effects.push({
      kind: 'ring',
      x,
      y,
      radius: 6,
      maxRadius: 34,
      life: 0,
      duration: 0.35,
      color,
    });

    for (let i = 0; i < 12; i += 1) {
      const angle = (Math.PI * 2 * i) / 12;
      const speed = 55 + (i % 3) * 28;
      this.effects.push({
        kind: 'particle',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        radius: 2.2,
        life: 0,
        duration: 0.42,
        color,
      });
    }

    if (label) {
      this.effects.push({
        kind: 'text',
        x,
        y: y - 10,
        vy: -36,
        label,
        life: 0,
        duration: 0.85,
        color,
      });
    }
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
    this.spawnBurstFeedback(player.x + player.width / 2, player.y + player.height / 2, this.accentColor, 'RECOVERED');
    this.callbacks.onRecover?.();
  }

  update(deltaTime, player) {
    if (!this.portalReached) {
      this.elapsedTime += deltaTime;
    }

    // Update active visual feedback effects
    for (let i = this.effects.length - 1; i >= 0; i -= 1) {
      const fx = this.effects[i];
      fx.life += deltaTime;
      if (fx.life >= fx.duration) {
        this.effects.splice(i, 1);
        continue;
      }
      if (fx.kind === 'particle') {
        fx.x += fx.vx * deltaTime;
        fx.y += fx.vy * deltaTime;
      } else if (fx.kind === 'text') {
        fx.y += fx.vy * deltaTime;
      }
    }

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
        this.spawnBurstFeedback(cp.x, cp.y - 24, PALETTE.accentEmerald, 'CHECKPOINT SAVED!');
        this.callbacks.onCheckpoint?.(cp);
      }
    }

    for (const item of this.collectibles) {
      if (!item.collected && overlapsCircleAABB(item, player)) {
        item.collected = true;
        this.collectedCount += 1;
        this.spawnBurstFeedback(item.x, item.y, '#a5b4fc', '+100 CORE');
        this.callbacks.onCollect?.(item);
      }
    }

    if (
      this.portal &&
      !this.portalReached &&
      this.isPortalUnlocked &&
      overlapsCircleAABB(this.portal, player)
    ) {
      this.portalReached = true;
      this.spawnBurstFeedback(this.portal.x, this.portal.y, PALETTE.accentEmerald, 'CHAMBER CLEAR!');
      this.callbacks.onPortalComplete?.();
    }
  }

  mountToScene(scene) {
    scene.add(RENDER_LAYERS.PLATFORMS, {
      render: (ctx, info) => this.renderPlatforms(ctx, info?.elapsedTime ?? 0),
    });
    scene.add(RENDER_LAYERS.OBSTACLES, {
      render: (ctx, info) => this.renderObstacles(ctx, info?.elapsedTime ?? 0),
    });
    scene.add(RENDER_LAYERS.OBJECTS, {
      render: (ctx, info) => this.renderObjects(ctx, info?.elapsedTime ?? 0),
    });
  }

  renderPlatforms(ctx, elapsedTime = 0) {
    for (const platform of this.platforms) {
      drawPlatform(ctx, { accentColor: this.accentColor, phase: elapsedTime, ...platform });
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

    this.renderEffects(ctx);
  }

  renderEffects(ctx) {
    ctx.save();
    for (const fx of this.effects) {
      const progress = fx.life / fx.duration;
      const alpha = Math.max(0, 1 - progress);
      ctx.globalAlpha = alpha;

      if (fx.kind === 'ring') {
        const r = fx.radius + (fx.maxRadius - fx.radius) * progress;
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
        ctx.stroke();
      } else if (fx.kind === 'particle') {
        ctx.fillStyle = fx.color;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, fx.radius, 0, Math.PI * 2);
        ctx.fill();
      } else if (fx.kind === 'text') {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = fx.color;
        ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(fx.label, fx.x, fx.y);
      }
    }
    ctx.restore();
  }

  render(ctx, elapsedTime = 0) {
    this.renderPlatforms(ctx, elapsedTime);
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
