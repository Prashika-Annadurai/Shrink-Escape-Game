import { PALETTE } from '../core/constants.js';

/**
 * Evaluates a sequential circuit switch activation.
 * Returns { status: 'activated' | 'out_of_order' | 'already_active', expectedOrder }.
 */
export function activateCircuitSwitch(switches, targetSwitch, nodes = [], conductors = []) {
  if (targetSwitch.activated) {
    return { status: 'already_active', expectedOrder: getNextExpectedOrder(switches) };
  }

  const expectedOrder = getNextExpectedOrder(switches);
  if (targetSwitch.sequenceOrder !== expectedOrder) {
    return { status: 'out_of_order', expectedOrder };
  }

  targetSwitch.activated = true;

  for (const conductor of conductors) {
    if (conductor.fromId === targetSwitch.id) {
      conductor.powered = true;
      const node = nodes.find((n) => n.id === conductor.toId);
      if (node) {
        node.powered = true;
      }
    }
  }

  if (targetSwitch.nodeId) {
    const node = nodes.find((n) => n.id === targetSwitch.nodeId);
    if (node) {
      node.powered = true;
    }
  }

  return { status: 'activated', expectedOrder: expectedOrder + 1 };
}

export function getNextExpectedOrder(switches = []) {
  let maxDone = 0;
  for (const sw of switches) {
    if (sw.activated && sw.sequenceOrder > maxDone) {
      maxDone = sw.sequenceOrder;
    }
  }
  return maxDone + 1;
}

/**
 * Renders animated circuit board conductor traces between switches and power nodes.
 */
export function renderConductors(ctx, conductors = [], elapsedTime = 0) {
  if (conductors.length === 0) {
    return;
  }

  ctx.save();
  for (const c of conductors) {
    if (!c.points || c.points.length < 2) continue;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(c.points[0].x, c.points[0].y);
    for (let i = 1; i < c.points.length; i += 1) {
      ctx.lineTo(c.points[i].x, c.points[i].y);
    }

    if (c.powered) {
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.28)';
      ctx.lineWidth = 7;
      ctx.stroke();

      ctx.strokeStyle = PALETTE.accentEmerald;
      ctx.lineWidth = 2.25;
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = -(elapsedTime * 48);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.20)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  ctx.restore();
}
