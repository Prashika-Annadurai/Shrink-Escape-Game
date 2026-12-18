import { CANVAS_WIDTH, PALETTE } from '../core/constants.js';
import { drawRoundedRect } from '../rendering/drawUtils.js';

/**
 * Smooth non-blocking level introduction banner with objective and controls.
 */
export class LevelIntro {
  constructor({ level, duration = 2.6 } = {}) {
    this.level = level;
    this.duration = duration;
    this.elapsed = 0;
  }

  get isFinished() {
    return this.elapsed >= this.duration;
  }

  update(deltaTime) {
    if (!this.isFinished) {
      this.elapsed += deltaTime;
    }
  }

  render(ctx) {
    if (!this.level || this.isFinished) {
      return;
    }

    const fadeIn = 0.35;
    const fadeOut = 0.45;
    let alpha = 1;
    if (this.elapsed < fadeIn) {
      alpha = this.elapsed / fadeIn;
    } else if (this.elapsed > this.duration - fadeOut) {
      alpha = Math.max(0, (this.duration - this.elapsed) / fadeOut);
    }

    ctx.save();
    ctx.globalAlpha = alpha;

    const cardW = 480;
    const cardH = 112;
    const cardX = (CANVAS_WIDTH - cardW) / 2;
    const cardY = 104 - (1 - Math.min(alpha, 1)) * 10;

    ctx.fillStyle = 'rgba(10, 15, 26, 0.90)';
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 12);
    ctx.fill();

    ctx.strokeStyle = this.level.accentColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = this.level.accentColor;
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      `CHAMBER 0${this.level.id}  •  ${this.level.subtitle.toUpperCase()}`,
      CANVAS_WIDTH / 2,
      cardY + 24
    );

    ctx.fillStyle = PALETTE.textPrimary;
    ctx.font = '700 24px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(this.level.name.toUpperCase(), CANVAS_WIDTH / 2, cardY + 52);

    const cores = this.level.totalCollectibles;
    ctx.fillStyle = PALETTE.textMuted;
    ctx.font = '500 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      `Objective: Collect ${cores} Energy Cores & reach the Exit Portal`,
      CANVAS_WIDTH / 2,
      cardY + 84
    );

    ctx.restore();
  }
}
