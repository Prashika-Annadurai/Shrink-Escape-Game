import { PALETTE } from '../core/constants.js';
import { LevelBase } from './levelBase.js';

/**
 * Level 3: OPTICAL PRISM LAB
 * Combines rotatable light-beam prisms, optical receivers, timed barriers, and moving lasers.
 */
export class Level3 extends LevelBase {
  update(deltaTime, player, input) {
    super.update(deltaTime, player, input);
    if (!player) {
      return;
    }

    for (const hint of this.hints) {
      if (hint.id === 'optics') {
        hint.active = !this.areReceiversComplete;
        hint.accentColor = '#a78bfa';
      } else if (hint.id === 'receivers') {
        hint.active = !this.areReceiversComplete;
        hint.accentColor = this.areReceiversComplete ? PALETTE.accentEmerald : '#fbbf24';
      }
    }
  }
}
