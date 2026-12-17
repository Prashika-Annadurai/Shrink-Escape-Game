import { CANVAS_HEIGHT, CANVAS_WIDTH, PALETTE, TOTAL_LEVELS } from '../core/constants.js';

/**
 * Renders the atmospheric, layered background for SHRINK ESCAPE.
 */
export class GameBackground {
  constructor({ particleCount = 34 } = {}) {
    this.time = 0;
    this.particles = this.createParticles(particleCount);
  }

  createParticles(count) {
    const items = [];
    for (let i = 0; i < count; i += 1) {
      // Deterministic pseudo-random distribution for consistent initial framing
      const seedA = Math.sin(i * 12.9898) * 43758.5453;
      const seedB = Math.sin(i * 78.233) * 19341.123;
      const rx = seedA - Math.floor(seedA);
      const ry = seedB - Math.floor(seedB);

      items.push({
        x: rx * CANVAS_WIDTH,
        y: ry * CANVAS_HEIGHT,
        radius: 1 + (i % 3) * 0.65,
        speedY: 8 + (i % 5) * 4.5,
        driftAmp: 6 + (i % 4) * 3,
        phase: i * 0.7,
        alpha: 0.14 + (i % 4) * 0.08,
      });
    }
    return items;
  }

  update(deltaTime) {
    this.time += deltaTime;

    for (const p of this.particles) {
      p.y -= p.speedY * deltaTime;
      if (p.y < -10) {
        p.y = CANVAS_HEIGHT + 10;
      }
    }
  }

  render(ctx) {
    ctx.save();

    // 1. Deep gradient base
    const baseGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    baseGrad.addColorStop(0, PALETTE.bgTop);
    baseGrad.addColorStop(0.55, PALETTE.bgMid);
    baseGrad.addColorStop(1, PALETTE.bgBottom);
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // 2. Soft atmospheric radial accents
    this.renderRadialGlow(ctx, CANVAS_WIDTH * 0.24, CANVAS_HEIGHT * 0.28, 320, 'rgba(56, 189, 248, 0.11)');
    this.renderRadialGlow(ctx, CANVAS_WIDTH * 0.78, CANVAS_HEIGHT * 0.72, 340, 'rgba(129, 140, 248, 0.10)');

    // 3. Architectural blueprint grid (minor + major)
    this.renderGrid(ctx, 25, PALETTE.gridSecondary);
    this.renderGrid(ctx, 100, PALETTE.gridPrimary);

    // 4. Floating ambient particles
    for (const p of this.particles) {
      const offsetX = Math.sin(this.time * 0.8 + p.phase) * p.driftAmp;
      ctx.beginPath();
      ctx.arc(p.x + offsetX, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(186, 230, 253, ${p.alpha})`;
      ctx.fill();
    }

    // 5. Subtle edge vignette
    const vignette = ctx.createRadialGradient(
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2,
      CANVAS_HEIGHT * 0.35,
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2,
      CANVAS_WIDTH * 0.7
    );
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(2, 6, 14, 0.55)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // 6. Clean center emblem & status (no gameplay elements)
    this.renderReadyOverlay(ctx);

    ctx.restore();
  }

  renderRadialGlow(ctx, x, y, radius, color) {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  renderGrid(ctx, step, strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = 1;
    ctx.beginPath();

    for (let x = 0; x <= CANVAS_WIDTH; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, CANVAS_HEIGHT);
    }
    for (let y = 0; y <= CANVAS_HEIGHT; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(CANVAS_WIDTH, y + 0.5);
    }

    ctx.stroke();
  }

  renderReadyOverlay(ctx) {
    const cx = CANVAS_WIDTH / 2;
    const cy = CANVAS_HEIGHT / 2;

    // Subtle concentric scale rings representing the shrink motif
    const pulse = 1 + Math.sin(this.time * 1.6) * 0.025;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 1.25;

    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.arc(cx, cy, (52 + i * 32) * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = PALETTE.textPrimary;
    ctx.font = '700 46px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('SHRINK ESCAPE', cx, cy - 14);

    ctx.fillStyle = PALETTE.accentCyan;
    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`ENGINE READY • ${TOTAL_LEVELS} PLAYABLE LEVELS PREPARED`, cx, cy + 26);
  }
}
