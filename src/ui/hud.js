import { CANVAS_HEIGHT, CANVAS_WIDTH, PALETTE } from '../core/constants.js';
import { FORM_SPECS, PLAYER_FORMS } from '../entities/player.js';
import { drawRoundedRect } from '../rendering/drawUtils.js';

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Renders the top HUD displaying active form, objective progress, timer, and controls.
 */
export class GameHUD {
  constructor({ player, level }) {
    this.player = player;
    this.level = level;
  }

  render(ctx) {
    ctx.save();

    this.renderFormCard(ctx);
    if (this.level) {
      this.renderObjectiveCard(ctx);
      this.renderLevelStatusCard(ctx);
    }
    this.renderControlsFooter(ctx);

    ctx.restore();
  }

  renderFormCard(ctx) {
    const spec = FORM_SPECS[this.player.form];
    const isTiny = this.player.form === PLAYER_FORMS.TINY;
    const isBlocked = this.player.blockedTimer > 0;

    const cardX = 18;
    const cardY = 14;
    const cardW = 236;
    const cardH = 50;

    ctx.fillStyle = 'rgba(13, 18, 29, 0.84)';
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 10);
    ctx.fill();

    ctx.strokeStyle = isBlocked ? 'rgba(248, 113, 113, 0.9)' : 'rgba(148, 163, 184, 0.24)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    const iconCenterX = cardX + 24;
    const iconCenterY = cardY + cardH / 2;
    ctx.fillStyle = spec.accentColor;
    const iconW = isTiny ? 10 : 16;
    const iconH = isTiny ? 14 : 24;
    drawRoundedRect(ctx, iconCenterX - iconW / 2, iconCenterY - iconH / 2, iconW, iconH, 3);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.textMuted;
    ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('CURRENT FORM', cardX + 44, cardY + 16);

    ctx.fillStyle = isBlocked ? '#f87171' : spec.accentColor;
    ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(isBlocked ? `${spec.label} (BLOCKED)` : spec.label, cardX + 44, cardY + 34);

    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
    drawRoundedRect(ctx, cardX + cardW - 64, cardY + 13, 52, 24, 6);
    ctx.fill();

    ctx.fillStyle = PALETTE.textPrimary;
    ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('[E] SWAP', cardX + cardW - 38, cardY + 25.5);
  }

  renderObjectiveCard(ctx) {
    const total = this.level.totalCollectibles;
    const collected = this.level.collectedCount;
    const hasTargets = this.level.totalTargets > 0;
    const targetsLocked = this.level.areTargetsComplete;
    const activeTargets = this.level.activeTargetsCount;
    const hasReceivers = this.level.totalReceivers > 0;
    const receiversDone = this.level.areReceiversComplete;
    const activeReceivers = this.level.activeReceiversCount;
    const hasNodes = this.level.totalNodes > 0;
    const nodesDone = this.level.areNodesComplete;
    const poweredNodes = this.level.poweredNodesCount;
    const unlocked = this.level.isPortalUnlocked;

    const cardW = hasTargets || hasReceivers || hasNodes ? 300 : 246;
    const cardH = 50;
    const cardX = (CANVAS_WIDTH - cardW) / 2;
    const cardY = 14;

    ctx.fillStyle = 'rgba(13, 18, 29, 0.84)';
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 10);
    ctx.fill();

    ctx.strokeStyle = unlocked ? 'rgba(52, 211, 153, 0.5)' : 'rgba(148, 163, 184, 0.24)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = unlocked ? PALETTE.accentEmerald : PALETTE.textMuted;
    ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';

    let headerText = `OBJECTIVE: COLLECT CORES (${collected}/${total})`;
    if (unlocked) {
      headerText = 'OBJECTIVE: REACH EXIT PORTAL';
    } else if (hasTargets && !targetsLocked) {
      headerText = `CORES ${collected}/${total}  •  TARGETS ${activeTargets}/${this.level.totalTargets}`;
    } else if (hasTargets && targetsLocked) {
      headerText = `CORES ${collected}/${total}  •  TARGETS LOCKED`;
    } else if (hasReceivers && !receiversDone) {
      headerText = `CORES ${collected}/${total}  •  RECEIVERS ${activeReceivers}/${this.level.totalReceivers}`;
    } else if (hasReceivers && receiversDone) {
      headerText = `CORES ${collected}/${total}  •  RECEIVERS LINKED`;
    } else if (hasNodes && !nodesDone) {
      headerText = `CORES ${collected}/${total}  •  NODES ${poweredNodes}/${this.level.totalNodes}`;
    } else if (hasNodes && nodesDone) {
      headerText = `CORES ${collected}/${total}  •  CIRCUIT POWERED`;
    }

    ctx.fillText(headerText, CANVAS_WIDTH / 2, cardY + 16);

    // Visual core pips
    const pipSpacing = 22;
    const startX = CANVAS_WIDTH / 2 - ((total - 1) * pipSpacing) / 2;
    const pipY = cardY + 34;

    for (let i = 0; i < total; i += 1) {
      const px = startX + i * pipSpacing;
      const filled = i < collected;
      ctx.beginPath();
      ctx.moveTo(px, pipY - 6);
      ctx.lineTo(px + 5.5, pipY);
      ctx.lineTo(px, pipY + 6);
      ctx.lineTo(px - 5.5, pipY);
      ctx.closePath();

      if (filled) {
        ctx.fillStyle = '#818cf8';
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }
  }

  renderLevelStatusCard(ctx) {
    const cardW = 210;
    const cardH = 50;
    const cardX = CANVAS_WIDTH - cardW - 18;
    const cardY = 14;

    ctx.fillStyle = 'rgba(13, 18, 29, 0.84)';
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 10);
    ctx.fill();

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = this.level.accentColor;
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      `0${this.level.id} • ${this.level.name.toUpperCase()}`,
      cardX + cardW - 14,
      cardY + 16
    );

    const score =
      this.level.collectedCount * 100 +
      (this.level.totalTargets > 0 && this.level.areTargetsComplete ? 200 : 0) +
      (this.level.totalReceivers > 0 && this.level.areReceiversComplete ? 250 : 0) +
      (this.level.totalNodes > 0 && this.level.areNodesComplete ? 250 : 0);
    ctx.fillStyle = PALETTE.textPrimary;
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      `TIME ${formatTime(this.level.elapsedTime)}  •  SCORE ${score}`,
      cardX + cardW - 14,
      cardY + 34
    );
  }

  renderControlsFooter(ctx) {
    const hasPrisms = this.level && this.level.prisms && this.level.prisms.length > 0;
    const extra = hasPrisms ? '   •   [F] Rotate Prism' : '';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.62)';
    ctx.font = '500 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      `[A / D] or [← / →] Move   •   [Space] Jump   •   [E] Shrink / Grow${extra}   •   [R] Restart`,
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT - 16
    );
  }
}
