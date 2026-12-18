import { PALETTE } from '../core/constants.js';
import { hasSolidOverlap, moveToward, stepPlatformerPhysics } from '../physics/physics.js';
import { drawGlowCircle, drawRoundedRect } from '../rendering/drawUtils.js';

export const PLAYER_ANIMATIONS = Object.freeze({
  IDLE: 'idle',
  RUN: 'run',
  JUMP: 'jump',
  LAND: 'land',
});

export const PLAYER_FORMS = Object.freeze({
  LARGE: 'large',
  TINY: 'tiny',
});

export const FORM_SPECS = Object.freeze({
  [PLAYER_FORMS.LARGE]: {
    label: 'LARGE',
    width: 34,
    height: 48,
    accentColor: PALETTE.accentCyan,
    glowColor: 'rgba(56, 189, 248, 0.16)',
    physics: {
      maxSpeed: 265,
      groundAccel: 1850,
      groundDecel: 2300,
      airAccel: 1250,
      airDecel: 700,
      gravity: 1750,
      maxFallSpeed: 980,
      jumpVelocity: -610,
      jumpCutMultiplier: 0.48,
      coyoteDuration: 0.08,
      jumpBufferDuration: 0.08,
      landAnimDuration: 0.14,
    },
  },
  [PLAYER_FORMS.TINY]: {
    label: 'TINY',
    width: 18,
    height: 26,
    accentColor: PALETTE.accentEmerald,
    glowColor: 'rgba(52, 211, 153, 0.22)',
    physics: {
      maxSpeed: 345,
      groundAccel: 2800,
      groundDecel: 3200,
      airAccel: 2050,
      airDecel: 1100,
      gravity: 1450,
      maxFallSpeed: 840,
      jumpVelocity: -575,
      jumpCutMultiplier: 0.5,
      coyoteDuration: 0.09,
      jumpBufferDuration: 0.08,
      landAnimDuration: 0.12,
    },
  },
});

const BASE_VISUAL_WIDTH = 34;
const BASE_VISUAL_HEIGHT = 48;

/**
 * Animated 2D player character supporting instant Large <-> Tiny transformation
 * with bottom-anchored hitbox resizing, obstacle-overlap safety, and particle VFX.
 */
export class Player {
  constructor({ x = 120, y = 420, initialForm = PLAYER_FORMS.LARGE } = {}) {
    const spec = FORM_SPECS[initialForm] ?? FORM_SPECS[PLAYER_FORMS.LARGE];
    this.form = initialForm in FORM_SPECS ? initialForm : PLAYER_FORMS.LARGE;
    this.width = spec.width;
    this.height = spec.height;
    this.x = x;
    this.y = y;

    this.vx = 0;
    this.vy = 0;
    this.facing = 1;

    this.isGrounded = false;
    this.wasGrounded = false;
    this.justLanded = false;
    this.isJumping = false;

    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.landTimer = 0;

    this.animState = PLAYER_ANIMATIONS.IDLE;
    this.animTime = 0;
    this.runCycle = 0;
    this.scaleX = 1;
    this.scaleY = 1;

    // Transformation visual state & callbacks
    this.transformVisualScale = 1;
    this.transformFlashTimer = 0;
    this.blockedTimer = 0;
    this.particles = [];
    this.shockwaves = [];
    this.callbacks = {};

    this.physics = { ...spec.physics };
  }

  setCallbacks(callbacks = {}) {
    this.callbacks = callbacks;
  }

  get accentColor() {
    return FORM_SPECS[this.form].accentColor;
  }

  /**
   * Attempts to switch between LARGE and TINY forms while preserving the player's
   * bottom position and preventing overlaps with solid obstacles/platforms.
   */
  tryTransform(colliders = []) {
    const nextForm =
      this.form === PLAYER_FORMS.LARGE ? PLAYER_FORMS.TINY : PLAYER_FORMS.LARGE;
    const nextSpec = FORM_SPECS[nextForm];

    const bottom = this.y + this.height;
    const centerX = this.x + this.width / 2;
    const candidateY = bottom - nextSpec.height;
    const centeredX = centerX - nextSpec.width / 2;

    let resolvedRect = {
      x: centeredX,
      y: candidateY,
      width: nextSpec.width,
      height: nextSpec.height,
    };

    if (hasSolidOverlap(resolvedRect, colliders)) {
      // Allow a small horizontal wall-edge nudge when growing in an open corner,
      // while still blocking narrow gaps and low ceilings.
      const maxNudge = Math.abs(nextSpec.width - this.width) / 2;
      let foundClear = false;

      if (maxNudge > 0) {
        for (const dir of [-1, 1]) {
          const nudged = { ...resolvedRect, x: centeredX + dir * maxNudge };
          if (!hasSolidOverlap(nudged, colliders)) {
            resolvedRect = nudged;
            foundClear = true;
            break;
          }
        }
      }

      if (!foundClear) {
        this.blockedTimer = 0.35;
        this.spawnBlockedSparks();
        this.callbacks.onBlocked?.();
        return false;
      }
    }

    const prevHeight = this.height;
    this.form = nextForm;
    this.x = resolvedRect.x;
    this.y = resolvedRect.y;
    this.width = resolvedRect.width;
    this.height = resolvedRect.height;
    this.physics = { ...nextSpec.physics };

    // Smoothly animate visual size from previous proportion to 1.0
    this.transformVisualScale = prevHeight / this.height;
    this.transformFlashTimer = 0.22;
    this.blockedTimer = 0;

    this.spawnTransformEffects(nextSpec.accentColor);
    this.callbacks.onTransform?.(this.form);
    return true;
  }

  spawnTransformEffects(color) {
    const cx = this.x + this.width / 2;
    const cy = this.y + this.height / 2;
    const shrinking = this.form === PLAYER_FORMS.TINY;

    this.shockwaves.push({
      x: cx,
      y: cy,
      radius: shrinking ? 28 : 10,
      targetRadius: shrinking ? 6 : 36,
      life: 0,
      duration: 0.24,
      color,
    });

    const count = 14;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count;
      const speed = shrinking ? -(75 + (i % 3) * 28) : 85 + (i % 3) * 32;
      const startDist = shrinking ? 22 : 6;
      this.particles.push({
        x: cx + Math.cos(angle) * startDist,
        y: cy + Math.sin(angle) * startDist,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 18,
        radius: 2 + (i % 2) * 1.1,
        life: 0,
        duration: 0.28 + (i % 3) * 0.06,
        color,
      });
    }
  }

  spawnBlockedSparks() {
    const cx = this.x + this.width / 2;
    const cy = this.y;
    for (let i = 0; i < 6; i += 1) {
      const angle = -Math.PI * (0.15 + (i / 5) * 0.7);
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * 70,
        vy: Math.sin(angle) * 70,
        radius: 2,
        life: 0,
        duration: 0.22,
        color: '#f87171',
      });
    }
  }

  update(deltaTime, input, colliders = [], bounds = undefined) {
    if (input.consumeTransformPress()) {
      this.tryTransform(colliders);
    }

    const p = this.physics;
    const axis = input.getHorizontalAxis();

    if (axis !== 0) {
      this.facing = axis;
    }

    // 1. Horizontal acceleration / deceleration
    const accel = this.isGrounded ? p.groundAccel : p.airAccel;
    const decel = this.isGrounded ? p.groundDecel : p.airDecel;
    const targetVx = axis * p.maxSpeed;
    const rate = axis !== 0 ? accel : decel;
    this.vx = moveToward(this.vx, targetVx, rate * deltaTime);

    // 2. Coyote & jump buffer timers
    if (this.isGrounded) {
      this.coyoteTimer = p.coyoteDuration;
      this.isJumping = false;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - deltaTime);
    }

    if (input.consumeJumpPress()) {
      this.jumpBufferTimer = p.jumpBufferDuration;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - deltaTime);
    }

    // 3. Execute jump if buffered and grounded/coyote-valid
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.vy = p.jumpVelocity;
      this.isGrounded = false;
      this.isJumping = true;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.landTimer = 0;
      this.scaleX = 0.86;
      this.scaleY = 1.16;
      this.callbacks.onJump?.();
    }

    // 4. Variable jump height
    if (this.isJumping && this.vy < 0 && !input.isJumpHeld()) {
      this.vy *= p.jumpCutMultiplier;
      this.isJumping = false;
    }

    // 5. Gravity
    this.vy = Math.min(this.vy + p.gravity * deltaTime, p.maxFallSpeed);

    // 6. Separated-axis collision resolution & ground detection
    stepPlatformerPhysics(this, colliders, deltaTime, bounds);

    if (this.justLanded) {
      this.landTimer = p.landAnimDuration;
      this.scaleX = 1.18;
      this.scaleY = 0.82;
    }

    // 7. Update animation & transformation effects
    this.updateAnimation(deltaTime);
    this.updateEffects(deltaTime);
  }

  updateAnimation(deltaTime) {
    this.animTime += deltaTime;

    if (this.landTimer > 0) {
      this.landTimer = Math.max(0, this.landTimer - deltaTime);
    }

    if (!this.isGrounded) {
      this.animState = PLAYER_ANIMATIONS.JUMP;
    } else if (this.landTimer > 0) {
      this.animState = PLAYER_ANIMATIONS.LAND;
    } else if (Math.abs(this.vx) > 12) {
      this.animState = PLAYER_ANIMATIONS.RUN;
      const speedRatio = Math.abs(this.vx) / this.physics.maxSpeed;
      this.runCycle += deltaTime * (10 + speedRatio * 6);
    } else {
      this.animState = PLAYER_ANIMATIONS.IDLE;
    }

    const relax = Math.min(1, deltaTime * 14);
    this.scaleX += (1 - this.scaleX) * relax;
    this.scaleY += (1 - this.scaleY) * relax;
    this.transformVisualScale += (1 - this.transformVisualScale) * Math.min(1, deltaTime * 18);
  }

  updateEffects(deltaTime) {
    if (this.transformFlashTimer > 0) {
      this.transformFlashTimer = Math.max(0, this.transformFlashTimer - deltaTime);
    }
    if (this.blockedTimer > 0) {
      this.blockedTimer = Math.max(0, this.blockedTimer - deltaTime);
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const pt = this.particles[i];
      pt.life += deltaTime;
      if (pt.life >= pt.duration) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * deltaTime;
      pt.y += pt.vy * deltaTime;
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i -= 1) {
      const sw = this.shockwaves[i];
      sw.life += deltaTime;
      if (sw.life >= sw.duration) {
        this.shockwaves.splice(i, 1);
      }
    }
  }

  render(ctx) {
    ctx.save();

    const spec = FORM_SPECS[this.form];
    const shakeX =
      this.blockedTimer > 0 ? Math.sin(this.blockedTimer * 65) * 2.5 : 0;
    const centerX = this.x + this.width / 2 + shakeX;
    const bottomY = this.y + this.height;

    // Ground contact shadow
    if (this.isGrounded) {
      ctx.fillStyle = 'rgba(2, 6, 14, 0.42)';
      ctx.beginPath();
      ctx.ellipse(centerX, bottomY + 1, this.width * 0.48, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shockwave rings
    for (const sw of this.shockwaves) {
      const t = sw.life / sw.duration;
      const r = sw.radius + (sw.targetRadius - sw.radius) * t;
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = 1 - t;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, Math.max(r, 1), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Landing dust ring
    if (this.animState === PLAYER_ANIMATIONS.LAND && this.landTimer > 0) {
      const t = 1 - this.landTimer / this.physics.landAnimDuration;
      ctx.strokeStyle = `rgba(186, 230, 253, ${(1 - t) * 0.45})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(centerX, bottomY, 8 + t * 14, 2.5 + t * 2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Anchor squash/stretch & form scale at feet center
    const formScaleX = (this.width / BASE_VISUAL_WIDTH) * this.transformVisualScale;
    const formScaleY = (this.height / BASE_VISUAL_HEIGHT) * this.transformVisualScale;

    ctx.translate(centerX, bottomY);
    ctx.scale(this.scaleX * formScaleX * this.facing, this.scaleY * formScaleY);

    const lean =
      this.animState === PLAYER_ANIMATIONS.RUN
        ? Math.min(0.08, (Math.abs(this.vx) / this.physics.maxSpeed) * 0.08)
        : 0;
    ctx.rotate(lean);

    const idleBob =
      this.animState === PLAYER_ANIMATIONS.IDLE ? Math.sin(this.animTime * 3.4) * 1.4 : 0;
    const runBob =
      this.animState === PLAYER_ANIMATIONS.RUN ? Math.abs(Math.sin(this.runCycle)) * -2.2 : 0;
    const bodyOffsetY = idleBob + runBob;

    drawGlowCircle(ctx, 0, -BASE_VISUAL_HEIGHT * 0.55 + bodyOffsetY, 28, spec.glowColor);

    this.renderLegs(ctx, bodyOffsetY);

    // Backpack power core
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, -16, -34 + bodyOffsetY, 8, 18, 3);
    ctx.fill();
    ctx.fillStyle = spec.accentColor;
    drawRoundedRect(ctx, -14.5, -30 + bodyOffsetY, 3, 10, 1.5);
    ctx.fill();

    // Torso
    const torsoGrad = ctx.createLinearGradient(0, -36 + bodyOffsetY, 0, -12 + bodyOffsetY);
    torsoGrad.addColorStop(0, '#334155');
    torsoGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = torsoGrad;
    drawRoundedRect(ctx, -11, -35 + bodyOffsetY, 22, 23, 7);
    ctx.fill();
    ctx.strokeStyle =
      this.blockedTimer > 0 ? 'rgba(248, 113, 113, 0.9)' : 'rgba(148, 163, 184, 0.4)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Helmet / Head
    ctx.fillStyle = '#e2e8f0';
    drawRoundedRect(ctx, -11.5, -48 + bodyOffsetY, 23, 17, 7);
    ctx.fill();

    // Glowing Visor
    const isBlinking =
      this.animState === PLAYER_ANIMATIONS.IDLE && this.animTime % 4.2 > 4.08;
    const visorHeight = isBlinking ? 1.5 : 7;
    const visorY = isBlinking ? -40 + bodyOffsetY : -43 + bodyOffsetY;

    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, -3, -44 + bodyOffsetY, 13.5, 9, 3.5);
    ctx.fill();

    ctx.fillStyle = spec.accentColor;
    drawRoundedRect(ctx, -1, visorY, 10.5, visorHeight, 2.5);
    ctx.fill();

    // Brief white flash overlay during transformation
    if (this.transformFlashTimer > 0) {
      ctx.globalAlpha = (this.transformFlashTimer / 0.22) * 0.45;
      ctx.fillStyle = '#ffffff';
      drawRoundedRect(ctx, -13, -49 + bodyOffsetY, 26, 48, 8);
      ctx.fill();
    }

    ctx.restore();

    // World-space transformation particles
    ctx.save();
    for (const pt of this.particles) {
      const alpha = 1 - pt.life / pt.duration;
      ctx.globalAlpha = Math.max(alpha, 0);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  renderLegs(ctx, bodyOffsetY) {
    let leftAngle = 0;
    let rightAngle = 0;
    let legLift = 0;

    if (this.animState === PLAYER_ANIMATIONS.RUN) {
      leftAngle = Math.sin(this.runCycle) * 0.55;
      rightAngle = -leftAngle;
    } else if (this.animState === PLAYER_ANIMATIONS.JUMP) {
      leftAngle = this.vy < 0 ? 0.25 : -0.2;
      rightAngle = this.vy < 0 ? -0.35 : 0.25;
      legLift = -2;
    } else if (this.animState === PLAYER_ANIMATIONS.LAND) {
      leftAngle = 0.14;
      rightAngle = -0.14;
    }

    const drawLeg = (hipX, angle, shade) => {
      ctx.save();
      ctx.translate(hipX, -13 + bodyOffsetY * 0.5 + legLift);
      ctx.rotate(angle);
      ctx.fillStyle = shade;
      drawRoundedRect(ctx, -3.5, 0, 7, 13, 3);
      ctx.fill();
      ctx.restore();
    };

    drawLeg(-4.5, rightAngle, '#0f172a');
    drawLeg(4.5, leftAngle, '#334155');
  }
}
