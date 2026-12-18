import { PALETTE } from '../core/constants.js';
import { LevelBase } from './levelBase.js';

/**
 * Level 2: VENTILATION CONDUIT
 * Features moving platforms, timed/moving hazards, and dual simultaneous targets.
 */
export class Level2 extends LevelBase {
  update(deltaTime, player) {
    super.update(deltaTime, player);
    if (!player) {
      return;
    }

    const cpReached = this.checkpoints.some((cp) => cp.activated);
    for (const hint of this.hints) {
      if (hint.id === 'vent-hazard') {
        hint.active = !cpReached;
        hint.accentColor = '#60a5fa';
      } else if (hint.id === 'dual-targets') {
        hint.active = !this.targetsLocked;
        hint.accentColor = this.targetsLocked ? PALETTE.accentEmerald : '#fbbf24';
      }
    }
  }
}
