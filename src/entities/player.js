import { PALETTE } from '../core/constants.js';
import { moveToward, stepPlatformerPhysics } from '../physics/physics.js';
import { drawGlowCircle, drawRoundedRect } from '../rendering/drawUtils.js';

export const PLAYER_ANIMATIONS = Object.freeze({
  IDLE: 'idle',
  RUN: 'run',
  JUMP: 'jump',
  LAND: 'land',
});

const DEFAULT_PHYSICS = Object.freeze({
  maxSpeed: 295,
  groundAccel: 2200,
  groundDecel: 2600,
  airAccel: 1500,
  airDecel: 850,
  gravity: 1650,
  maxFallSpeed: 950,
  jumpVelocity: -620,
  jumpCutMultiplier: 0.48,
  coyoteDuration: 0.08,
  jumpBufferDuration: 0.08,
  landAnimDuration: 0.14,
});

/**
 * Polished, animated 2D player character with delta-time movement,
 * variable-height jumping, and state-driven animations.
 */
export class Player {
  constructor({ x = 120, y = 420, width = 34, height = 48, physics = {} } = {}) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;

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

    this.physics = { ...DEFAULT_PHYSICS, ...physics };
  }

  update(deltaTime, input, platforms = []) {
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
      // Takeoff stretch
      this.scaleX = 0.86;
      this.scaleY = 1.16;
    }

    // 4. Variable jump height: cut upward velocity when Space is released early
    if (this.isJumping && this.vy < 0 && !input.isJumpHeld()) {
      this.vy *= p.jumpCutMultiplier;
      this.isJumping = false;
    }

    // 5. Gravity
    this.vy = Math.min(this.vy + p.gravity * deltaTime, p.maxFallSpeed);

    // 6. Separated-axis collision resolution & ground detection
    stepPlatformerPhysics(this, platforms, deltaTime);

    if (this.justLanded) {
      this.landTimer = p.landAnimDuration;
      this.scaleX = 1.18;
      this.scaleY = 0.82;
    }

    // 7. Update animation state & squash/stretch recovery
    this.updateAnimation(deltaTime);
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

    // Smoothly relax squash & stretch back to neutral (1, 1)
    const relax = Math.min(1, deltaTime * 14);
    this.scaleX += (1 - this.scaleX) * relax;
    this.scaleY += (1 - this.scaleY) * relax;
  }

  render(ctx) {
    ctx.save();

    const centerX = this.x + this.width / 2;
    const bottomY = this.y + this.height;

    // Ground contact shadow
    if (this.isGrounded) {
      ctx.fillStyle = 'rgba(2, 6, 14, 0.42)';
      ctx.beginPath();
      ctx.ellipse(centerX, bottomY + 1, this.width * 0.48, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Landing dust ring
    if (this.animState === PLAYER_ANIMATIONS.LAND && this.landTimer > 0) {
      const t = 1 - this.landTimer / this.physics.landAnimDuration;
      ctx.strokeStyle = `rgba(186, 230, 253, ${(1 - t) * 0.45})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(centerX, bottomY, 12 + t * 18, 3 + t * 2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Anchor squash/stretch at feet center
    ctx.translate(centerX, bottomY);
    ctx.scale(this.scaleX * this.facing, this.scaleY);

    // Subtle forward lean while running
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

    // Subtle ambient suit glow
    drawGlowCircle(ctx, 0, -this.height * 0.55 + bodyOffsetY, 28, 'rgba(56, 189, 248, 0.14)');

    // Legs (animated stride in RUN, tucked in JUMP)
    this.renderLegs(ctx, bodyOffsetY);

    // Backpack power core
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, -16, -34 + bodyOffsetY, 8, 18, 3);
    ctx.fill();
    ctx.fillStyle = PALETTE.accentCyan;
    drawRoundedRect(ctx, -14.5, -30 + bodyOffsetY, 3, 10, 1.5);
    ctx.fill();

    // Torso
    const torsoGrad = ctx.createLinearGradient(0, -36 + bodyOffsetY, 0, -12 + bodyOffsetY);
    torsoGrad.addColorStop(0, '#334155');
    torsoGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = torsoGrad;
    drawRoundedRect(ctx, -11, -35 + bodyOffsetY, 22, 23, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Helmet / Head
    ctx.fillStyle = '#e2e8f0';
    drawRoundedRect(ctx, -11.5, -48 + bodyOffsetY, 23, 17, 7);
    ctx.fill();

    // Glowing Visor (blinks briefly in idle)
    const isBlinking =
      this.animState === PLAYER_ANIMATIONS.IDLE && this.animTime % 4.2 > 4.08;
    const visorHeight = isBlinking ? 1.5 : 7;
    const visorY = isBlinking ? -40 + bodyOffsetY : -43 + bodyOffsetY;

    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, -3, -44 + bodyOffsetY, 13.5, 9, 3.5);
    ctx.fill();

    ctx.fillStyle = PALETTE.accentCyan;
    drawRoundedRect(ctx, -1, visorY, 10.5, visorHeight, 2.5);
    ctx.fill();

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
