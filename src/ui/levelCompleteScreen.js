import { CANVAS_HEIGHT, CANVAS_WIDTH, PALETTE, TOTAL_LEVELS } from '../core/constants.js';
import { drawRoundedRect } from '../rendering/drawUtils.js';

/**
 * Polished level-complete modal displaying score breakdown and next-level / replay actions.
 */
export class LevelCompleteScreen {
  constructor({ level, onNextLevel, onReplay } = {}) {
    this.level = level;
    this.onNextLevel = onNextLevel;
    this.onReplay = onReplay;
    this.elapsed = 0;

    this.nextButtonRect = { x: CANVAS_WIDTH / 2 - 168, y: 392, width: 164, height: 42 };
    this.replayButtonRect = { x: CANVAS_WIDTH / 2 + 8, y: 392, width: 160, height: 42 };
  }

  update(deltaTime) {
    this.elapsed += deltaTime;
  }

  handleClick(x, y) {
    if (this.hitTest(x, y, this.nextButtonRect)) {
      this.onNextLevel?.();
      return 'next';
    }
    if (this.hitTest(x, y, this.replayButtonRect)) {
      this.onReplay?.();
      return 'replay';
    }
    return null;
  }

  hitTest(x, y, rect) {
    return x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height;
  }

  render(ctx) {
    if (!this.level) {
      return;
    }

    const alpha = Math.min(1, this.elapsed / 0.28);
    const breakdown = this.level.getScoreBreakdown();
    const hasNext = this.level.id < TOTAL_LEVELS;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Dimmed backdrop
    ctx.fillStyle = 'rgba(4, 8, 16, 0.72)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Modal card
    const cardW = 430;
    const cardH = 310;
    const cardX = (CANVAS_WIDTH - cardW) / 2;
    const cardY = (CANVAS_HEIGHT - cardH) / 2;

    ctx.fillStyle = '#0d1422';
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 14);
    ctx.fill();

    ctx.strokeStyle = PALETTE.accentEmerald;
    ctx.lineWidth = 1.75;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = PALETTE.accentEmerald;
    ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`CHAMBER 0${this.level.id} COMPLETE`, CANVAS_WIDTH / 2, cardY + 32);

    ctx.fillStyle = PALETTE.textPrimary;
    ctx.font = '700 26px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(this.level.name.toUpperCase(), CANVAS_WIDTH / 2, cardY + 62);

    // Score breakdown rows
    const rows = [
      ['Energy Cores', `${this.level.collectedCount}/${this.level.totalCollectibles} (+${breakdown.coresScore})`],
      ...(this.level.totalTargets > 0
        ? [['Dual Targets', breakdown.targetsScore > 0 ? `+${breakdown.targetsScore}` : '+0']]
        : []),
      ...(this.level.totalReceivers > 0
        ? [['Optical Receivers', breakdown.receiversScore > 0 ? `+${breakdown.receiversScore}` : '+0']]
        : []),
      ...(this.level.totalNodes > 0
        ? [['Circuit Nodes', breakdown.nodesScore > 0 ? `+${breakdown.nodesScore}` : '+0']]
        : []),
      ['Time Bonus', `+${breakdown.timeBonus} (${breakdown.elapsedTime.toFixed(1)}s)`],
      ['Zero-Fall Bonus', breakdown.noFallBonus > 0 ? `+${breakdown.noFallBonus}` : '+0'],
    ];

    let rowY = cardY + 114;
    for (const [label, value] of rows) {
      ctx.textAlign = 'left';
      ctx.fillStyle = PALETTE.textMuted;
      ctx.font = '500 13px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(label, cardX + 42, rowY);

      ctx.textAlign = 'right';
      ctx.fillStyle = PALETTE.textPrimary;
      ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(value, cardX + cardW - 42, rowY);
      rowY += 28;
    }

    // Divider
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cardX + 40, rowY + 4);
    ctx.lineTo(cardX + cardW - 40, rowY + 4);
    ctx.stroke();

    // Total Score
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.textPrimary;
    ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('TOTAL SCORE', cardX + 42, rowY + 26);

    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.accentCyan;
    ctx.font = '700 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(String(breakdown.total), cardX + cardW - 42, rowY + 26);

    // Next Level Button
    ctx.fillStyle = PALETTE.accentEmerald;
    drawRoundedRect(
      ctx,
      this.nextButtonRect.x,
      this.nextButtonRect.y,
      this.nextButtonRect.width,
      this.nextButtonRect.height,
      8
    );
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#06120e';
    ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      hasNext ? 'NEXT LEVEL [ENTER]' : 'PLAY AGAIN [ENTER]',
      this.nextButtonRect.x + this.nextButtonRect.width / 2,
      this.nextButtonRect.y + this.nextButtonRect.height / 2
    );

    // Replay Button
    ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
    drawRoundedRect(
      ctx,
      this.replayButtonRect.x,
      this.replayButtonRect.y,
      this.replayButtonRect.width,
      this.replayButtonRect.height,
      8
    );
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = PALETTE.textPrimary;
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      'REPLAY [R]',
      this.replayButtonRect.x + this.replayButtonRect.width / 2,
      this.replayButtonRect.y + this.replayButtonRect.height / 2
    );

    ctx.restore();
  }
}
