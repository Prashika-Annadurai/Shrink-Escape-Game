import { PALETTE } from '../core/constants.js';
import { PLAYER_FORMS } from '../entities/player.js';
import { LevelBase } from './levelBase.js';

/**
 * Level 1: MACRO THRESHOLD
 * Beginner-friendly two-step puzzle teaching Large platforming & Tiny tunnel traversal.
 */
export class Level1 extends LevelBase {
  update(deltaTime, player) {
    super.update(deltaTime, player);
    if (!player) {
      return;
    }

    const cpReached = this.checkpoints.some((cp) => cp.activated);
    for (const hint of this.hints) {
      if (hint.id === 'step1') {
        hint.active = !cpReached;
        hint.accentColor = PALETTE.accentCyan;
      } else if (hint.id === 'step2') {
        hint.active = cpReached;
        hint.accentColor =
          player.form === PLAYER_FORMS.TINY ? PALETTE.accentEmerald : '#fbbf24';
      }
    }
  }
}
