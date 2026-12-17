import { CANVAS_HEIGHT, CANVAS_WIDTH, PALETTE, TOTAL_LEVELS } from '../core/constants.js';

/**
 * Basic loading screen rendered on the canvas while engine modules initialize.
 */
export class LoadingScreen {
  constructor({ durationSeconds = 1.35, onComplete } = {}) {
    this.durationSeconds = durationSeconds;
    this.onComplete = onComplete;
    this.elapsed = 0;
    this.progress = 0;
    this.completed = false;
  }

  update(deltaTime) {
    if (this.completed) {
      return;
    }

    this.elapsed += deltaTime;
    const linear = Math.min(this.elapsed / this.durationSeconds, 1);
    // Ease-out cubic for a smooth finish
    this.progress = 1 - Math.pow(1 - linear, 3);

    if (linear >= 1) {
      this.completed = true;
      if (typeof this.onComplete === 'function') {
        this.onComplete();
      }
    }
  }

  render(ctx) {
    ctx.save();

    // Backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    bgGrad.addColorStop(0, PALETTE.bgTop);
    bgGrad.addColorStop(1, PALETTE.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const centerX = CANVAS_WIDTH / 2;
    const centerY = CANVAS_HEIGHT / 2;

    // Subtle ambient glow behind title
    const glow = ctx.createRadialGradient(centerX, centerY - 24, 10, centerX, centerY - 24, 220);
    glow.addColorStop(0, 'rgba(56, 189, 248, 0.14)');
    glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Title
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.textPrimary;
    ctx.font = '700 38px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('SHRINK ESCAPE', centerX, centerY - 46);

    // Subtitle
    ctx.fillStyle = PALETTE.textMuted;
    ctx.font = '500 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      `INITIALIZING ENGINE • ${TOTAL_LEVELS} CHAMBERS CONFIGURED`,
      centerX,
      centerY - 12
    );

    // Progress bar track
    const barWidth = 320;
    const barHeight = 8;
    const barX = centerX - barWidth / 2;
    const barY = centerY + 24;
    const radius = 4;

    ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
    this.drawRoundedRect(ctx, barX, barY, barWidth, barHeight, radius);
    ctx.fill();

    // Progress bar fill
    const fillWidth = Math.max(barWidth * this.progress, 0);
    if (fillWidth > 0) {
      const barGrad = ctx.createLinearGradient(barX, 0, barX + barWidth, 0);
      barGrad.addColorStop(0, PALETTE.accentCyan);
      barGrad.addColorStop(1, PALETTE.accentIndigo);
      ctx.fillStyle = barGrad;
      this.drawRoundedRect(ctx, barX, barY, fillWidth, barHeight, radius);
      ctx.fill();
    }

    // Percentage label
    const pct = Math.round(this.progress * 100);
    ctx.fillStyle = PALETTE.textMuted;
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`Loading ${pct}%`, centerX, barY + 26);

    ctx.restore();
  }

  drawRoundedRect(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height - r);
    ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    ctx.lineTo(x + r, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
