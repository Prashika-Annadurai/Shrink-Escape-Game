import { PALETTE } from '../core/constants.js';
import { FORM_SPECS, PLAYER_FORMS } from '../entities/player.js';
import { drawRoundedRect } from '../rendering/drawUtils.js';

/**
 * Renders the top HUD displaying the player's current form and transform status.
 */
export class GameHUD {
  constructor({ player, level }) {
    this.player = player;
    this.level = level;
  }

  render(ctx) {
    ctx.save();

    const spec = FORM_SPECS[this.player.form];
    const isTiny = this.player.form === PLAYER_FORMS.TINY;
    const isBlocked = this.player.blockedTimer > 0;

    // Top-left form status card
    const cardX = 18;
    const cardY = 16;
    const cardW = 248;
    const cardH = 52;

    ctx.fillStyle = 'rgba(13, 18, 29, 0.82)';
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 10);
    ctx.fill();

    ctx.strokeStyle = isBlocked ? 'rgba(248, 113, 113, 0.85)' : 'rgba(148, 163, 184, 0.24)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Form scale indicator icon
    const iconCenterX = cardX + 26;
    const iconCenterY = cardY + cardH / 2;
    ctx.fillStyle = spec.accentColor;
    const iconW = isTiny ? 10 : 16;
    const iconH = isTiny ? 14 : 24;
    drawRoundedRect(ctx, iconCenterX - iconW / 2, iconCenterY - iconH / 2, iconW, iconH, 3);
    ctx.fill();

    // Form label
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.textMuted;
    ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('CURRENT FORM', cardX + 48, cardY + 17);

    ctx.fillStyle = isBlocked ? '#f87171' : spec.accentColor;
    ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(isBlocked ? `${spec.label} (BLOCKED)` : spec.label, cardX + 48, cardY + 35);

    // [E] Keycap hint on right side of card
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
    drawRoundedRect(ctx, cardX + cardW - 68, cardY + 14, 56, 24, 6);
    ctx.fill();

    ctx.fillStyle = PALETTE.textPrimary;
    ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('[E] SWAP', cardX + cardW - 18, cardY + 26.5);

    // Subtle controls / level & objective status top-right
    if (this.level) {
      const total = this.level.totalCollectibles;
      const collected = this.level.collectedCount;
      const portalText = this.level.portalReached
        ? 'PORTAL REACHED'
        : this.level.isPortalUnlocked
          ? 'EXIT READY'
          : 'EXIT LOCKED';

      ctx.textAlign = 'right';
      ctx.fillStyle = PALETTE.textPrimary;
      ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(
        `CORES ${collected}/${total}  •  ${portalText}`,
        980,
        28
      );

      ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
      ctx.font = '500 11px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(
        `${this.level.name.toUpperCase()}  •  A/D Move  •  Space Jump  •  E Transform`,
        980,
        46
      );
    }

    ctx.restore();
  }
}
