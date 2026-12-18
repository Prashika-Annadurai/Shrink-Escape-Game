import { CANVAS_HEIGHT, CANVAS_WIDTH, PALETTE, TOTAL_LEVELS } from '../core/constants.js';
import { drawGlowCircle } from '../rendering/drawUtils.js';

const DEFAULT_THEME = Object.freeze({
  id: 'threshold',
  bgTop: PALETTE.bgTop,
  bgMid: PALETTE.bgMid,
  bgBottom: PALETTE.bgBottom,
  glowPrimary: 'rgba(56, 189, 248, 0.12)',
  glowSecondary: 'rgba(129, 140, 248, 0.10)',
  accentColor: PALETTE.accentCyan,
});

/**
 * Renders the multi-layered atmospheric background for SHRINK ESCAPE
 * with per-level environmental themes, depth silhouettes, and subtle animations.
 */
export class GameBackground {
  constructor({ particleCount = 42, accentColor = PALETTE.accentCyan, showTitle = true, theme = null } = {}) {
    this.time = 0;
    this.theme = { ...DEFAULT_THEME, accentColor, ...(theme || {}) };
    this.showTitle = showTitle;
    this.particles = this.createParticles(particleCount);
    this.silhouettes = this.createSilhouettes();
  }

  setAccentColor(color) {
    this.theme = { ...this.theme, accentColor: color };
  }

  setTheme(themeConfig) {
    this.theme = { ...DEFAULT_THEME, ...(themeConfig || {}) };
  }

  createSilhouettes() {
    return [
      { x: 90, width: 64, height: 320, depth: 0.35, phase: 0.0 },
      { x: 240, width: 42, height: 220, depth: 0.25, phase: 1.1 },
      { x: 710, width: 52, height: 270, depth: 0.3, phase: 2.3 },
      { x: 855, width: 72, height: 350, depth: 0.4, phase: 3.4 },
    ];
  }

  createParticles(count) {
    const items = [];
    for (let i = 0; i < count; i += 1) {
      const seedA = Math.sin(i * 12.9898) * 43758.5453;
      const seedB = Math.sin(i * 78.233) * 19341.123;
      const rx = seedA - Math.floor(seedA);
      const ry = seedB - Math.floor(seedB);
      const depth = i % 2 === 0 ? 0.55 : 1.0;

      items.push({
        x: rx * CANVAS_WIDTH,
        y: ry * CANVAS_HEIGHT,
        depth,
        radius: (0.85 + (i % 3) * 0.55) * depth,
        speedY: (6 + (i % 5) * 4) * depth,
        driftAmp: (5 + (i % 4) * 2.5) * depth,
        phase: i * 0.7,
        alpha: (0.1 + (i % 4) * 0.06) * depth,
      });
    }
    return items;
  }

  update(deltaTime) {
    this.time += deltaTime;

    for (const p of this.particles) {
      p.y -= p.speedY * deltaTime;
      if (p.y < -12) {
        p.y = CANVAS_HEIGHT + 12;
      }
    }
  }

  render(ctx) {
    ctx.save();

    // 1. Deep themed gradient base
    const baseGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    baseGrad.addColorStop(0, this.theme.bgTop);
    baseGrad.addColorStop(0.55, this.theme.bgMid);
    baseGrad.addColorStop(1, this.theme.bgBottom);
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // 2. Breathing atmospheric radial glows
    const breath = 1 + Math.sin(this.time * 0.7) * 0.08;
    drawGlowCircle(ctx, CANVAS_WIDTH * 0.24, CANVAS_HEIGHT * 0.28, 320 * breath, this.theme.glowPrimary);
    drawGlowCircle(ctx, CANVAS_WIDTH * 0.78, CANVAS_HEIGHT * 0.72, 340 * breath, this.theme.glowSecondary);

    // 3. Distant architectural depth silhouettes & theme-specific environmental art
    this.renderSilhouettes(ctx);
    this.renderEnvironmentDetails(ctx);

    // 4. Architectural blueprint grid (minor + major) + subtle scan sweep
    this.renderGrid(ctx, 25, PALETTE.gridSecondary);
    this.renderGrid(ctx, 100, PALETTE.gridPrimary);
    this.renderScanSweep(ctx);

    // 5. Multi-depth ambient particles
    for (const p of this.particles) {
      const offsetX = Math.sin(this.time * 0.75 + p.phase) * p.driftAmp;
      ctx.beginPath();
      ctx.arc(p.x + offsetX, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(226, 232, 240, ${p.alpha})`;
      ctx.fill();
    }

    // 6. Edge vignette
    const vignette = ctx.createRadialGradient(
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2,
      CANVAS_HEIGHT * 0.35,
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2,
      CANVAS_WIDTH * 0.72
    );
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(2, 6, 14, 0.58)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    if (this.showTitle) {
      this.renderReadyOverlay(ctx);
    }

    ctx.restore();
  }

  renderSilhouettes(ctx) {
    for (const col of this.silhouettes) {
      const sway = Math.sin(this.time * 0.4 + col.phase) * 4 * col.depth;
      const y = CANVAS_HEIGHT - col.height;
      const grad = ctx.createLinearGradient(0, y, 0, CANVAS_HEIGHT);
      grad.addColorStop(0, 'rgba(30, 41, 59, 0.04)');
      grad.addColorStop(1, 'rgba(15, 23, 42, 0.36)');
      ctx.fillStyle = grad;
      ctx.fillRect(col.x + sway, y, col.width, col.height);
    }
  }

  renderEnvironmentDetails(ctx) {
    const id = this.theme.id;

    if (id === 'conduit') {
      // Rising air-duct streams
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.12)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 5; i += 1) {
        const x = 150 + i * 185;
        const yOffset = (this.time * 65 + i * 90) % 240;
        ctx.beginPath();
        ctx.moveTo(x, 540 - yOffset);
        ctx.lineTo(x, 475 - yOffset);
        ctx.stroke();
      }
    } else if (id === 'prism') {
      // Floating translucent prism diamonds
      ctx.strokeStyle = 'rgba(129, 140, 248, 0.16)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i += 1) {
        const cx = 180 + i * 215;
        const cy = 175 + Math.sin(this.time * 0.9 + i) * 14;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 26);
        ctx.lineTo(cx + 18, cy);
        ctx.lineTo(cx, cy + 26);
        ctx.lineTo(cx - 18, cy);
        ctx.closePath();
        ctx.stroke();
      }
    } else if (id === 'circuit') {
      // Glowing horizontal/vertical circuit bus traces
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.11)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i += 1) {
        const y = 130 + i * 110;
        ctx.beginPath();
        ctx.moveTo(60, y);
        ctx.lineTo(320 + i * 70, y);
        ctx.lineTo(360 + i * 70, y + 36);
        ctx.lineTo(940, y + 36);
        ctx.stroke();
      }
    } else if (id === 'quantum') {
      // Concentric pulsing reactor rings in the center
      const pulse = 1 + Math.sin(this.time * 1.4) * 0.04;
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.13)';
      ctx.lineWidth = 1.5;
      for (let i = 1; i <= 4; i += 1) {
        ctx.beginPath();
        ctx.arc(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, (48 + i * 44) * pulse, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      // Threshold: subtle vertical calibration ticks
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.10)';
      ctx.lineWidth = 1;
      for (let x = 140; x <= 860; x += 240) {
        ctx.beginPath();
        ctx.moveTo(x, 90);
        ctx.lineTo(x, 140);
        ctx.stroke();
      }
    }
  }

  renderScanSweep(ctx) {
    const sweepY = ((this.time * 38) % (CANVAS_HEIGHT + 160)) - 80;
    const sweepGrad = ctx.createLinearGradient(0, sweepY - 40, 0, sweepY + 40);
    sweepGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    sweepGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.045)');
    sweepGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = sweepGrad;
    ctx.fillRect(0, sweepY - 40, CANVAS_WIDTH, 80);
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

    ctx.fillStyle = this.theme.accentColor;
    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`RENDERER READY • ${TOTAL_LEVELS} PLAYABLE LEVELS CONFIGURED`, cx, cy + 26);
  }
}
