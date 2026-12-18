import { PALETTE } from '../core/constants.js';
import { LevelBase } from './levelBase.js';

/**
 * Level 4: MICRO-CIRCUIT VAULT
 * Features sequential circuit switches (1->2->3), conductors, power nodes, and electric barriers.
 */
export class Level4 extends LevelBase {
  update(deltaTime, player, input) {
    super.update(deltaTime, player, input);
    if (!player) {
      return;
    }

    const cpReached = this.checkpoints.some((cp) => cp.activated);
    for (const hint of this.hints) {
      if (hint.id === 'circuit-seq') {
        hint.active = !this.areNodesComplete;
        hint.accentColor = this.areNodesComplete ? PALETTE.accentEmerald : '#34d399';
      } else if (hint.id === 'electric-warn') {
        hint.active = !cpReached;
        hint.accentColor = '#38bdf8';
      }
    }
  }
}
