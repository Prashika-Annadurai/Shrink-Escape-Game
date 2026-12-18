import { PALETTE } from '../core/constants.js';

/**
 * Traces a rounded rectangle path on the provided 2D context.
 */
export function drawRoundedRect(ctx, x, y, width, height, radius = 6) {
  const r = Math.min(Math.max(radius, 0), width / 2, height / 2);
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

/**
 * Draws a soft radial glow centered at (x, y).
 */
export function drawGlowCircle(ctx, x, y, radius, color) {
  const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Draws a modular stage platform with beveled surface, top accent trim, and subtle rivets.
 */
export function drawPlatform(
  ctx,
  {
    x,
    y,
    width,
    height,
    accentColor = PALETTE.accentCyan,
    fillColor = '#162235',
    borderColor = 'rgba(148, 163, 184, 0.28)',
    radius = 6,
    phase = 0,
  }
) {
  ctx.save();

  // Subtle drop shadow
  ctx.fillStyle = 'rgba(2, 6, 14, 0.45)';
  drawRoundedRect(ctx, x + 2, y + 4, width, height, radius);
  ctx.fill();

  // Platform body
  const bodyGrad = ctx.createLinearGradient(x, y, x, y + height);
  bodyGrad.addColorStop(0, fillColor);
  bodyGrad.addColorStop(1, '#0c1322');
  ctx.fillStyle = bodyGrad;
  drawRoundedRect(ctx, x, y, width, height, radius);
  ctx.fill();

  // Border
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Top energy/trim strip with subtle animated shimmer
  ctx.fillStyle = accentColor;
  drawRoundedRect(ctx, x + 2, y + 1.5, Math.max(width - 4, 0), Math.min(3, height * 0.25), 2);
  ctx.fill();

  if (width >= 60) {
    const shimmerX = x + 6 + ((phase * 55) % Math.max(width - 28, 12));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(shimmerX, y + 1.5, 16, 2);
  }

  // Subtle corner rivets on wider platforms
  if (width >= 48 && height >= 16) {
    ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
    const rivetY = y + height / 2 + 1;
    ctx.beginPath();
    ctx.arc(x + 10, rivetY, 1.5, 0, Math.PI * 2);
    ctx.arc(x + width - 10, rivetY, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draws a reusable obstacle ('wall', 'lowCeiling', 'narrowTunnel', 'heightGate', 'barrier', 'hazard', or 'laser')
 * with clear visual feedback for blocked paths vs accessible routes.
 */
export function drawObstacle(
  ctx,
  {
    x,
    y,
    width,
    height,
    type = 'barrier',
    phase = 0,
    accentColor = '#f87171',
    allowedForm = null,
    playerForm = 'large',
    active = true,
    warning = false,
  }
) {
  ctx.save();

  const isTiny = playerForm === 'tiny';

  if (type === 'wall') {
    const grad = ctx.createLinearGradient(x, y, x + width, y);
    grad.addColorStop(0, '#1e293b');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    drawRoundedRect(ctx, x, y, width, height, 4);
    ctx.fill();

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Vertical structural seam
    if (width >= 16) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.beginPath();
      ctx.moveTo(x + width / 2, y + 6);
      ctx.lineTo(x + width / 2, y + height - 6);
      ctx.stroke();
    }
  } else if (type === 'lowCeiling' || type === 'narrowTunnel') {
    const grad = ctx.createLinearGradient(x, y, x, y + height);
    grad.addColorStop(0, '#1e293b');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    drawRoundedRect(ctx, x, y, width, height, 4);
    ctx.fill();

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Bottom clearance cue: emerald when Tiny can pass, amber/red when Large is blocked
    const cueColor = isTiny ? PALETTE.accentEmerald : '#f59e0b';
    ctx.fillStyle = cueColor;
    drawRoundedRect(ctx, x + 2, y + height - 3.5, Math.max(width - 4, 0), 2.5, 1.5);
    ctx.fill();

    if (type === 'narrowTunnel' && width >= 60) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isTiny ? 'rgba(52, 211, 153, 0.85)' : 'rgba(251, 191, 36, 0.85)';
      ctx.font = '700 9px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(isTiny ? 'TINY PASSAGE • OPEN' : 'NARROW • SHRINK [E]', x + width / 2, y + height / 2);
    }
  } else if (type === 'heightGate') {
    const accessible = allowedForm ? playerForm === allowedForm : true;
    const pulse = 0.65 + 0.35 * Math.sin(phase * 4);

    if (accessible) {
      // Open passable frame
      ctx.fillStyle = 'rgba(52, 211, 153, 0.08)';
      drawRoundedRect(ctx, x, y, width, height, 4);
      ctx.fill();

      ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (type === 'checkpoint') {
    const activeColor = unlocked ? PALETTE.accentEmerald : '#64748b';
    const pulse = unlocked ? 1 + Math.sin(phase * 3) * 0.08 : 1;

    if (unlocked) {
      drawGlowCircle(ctx, x, y - 20, 22 * pulse, 'rgba(52, 211, 153, 0.24)');
    }

    // Pole
    ctx.strokeStyle = activeColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 34);
    ctx.stroke();

    // Flag / diamond beacon
    ctx.fillStyle = activeColor;
    ctx.beginPath();
    ctx.moveTo(x, y - 34);
    ctx.lineTo(x + 14, y - 27);
    ctx.lineTo(x, y - 20);
    ctx.closePath();
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = activeColor;
    ctx.font = '700 8px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(unlocked ? 'SAVED' : 'CHECKPOINT', x, y - 40);
  } else if (type === 'target') {
    const stateColor = unlocked
      ? PALETTE.accentEmerald
      : reached
        ? '#fbbf24'
        : '#64748b';

    if (unlocked || reached) {
      drawGlowCircle(ctx, x, y, radius * 1.45, unlocked ? 'rgba(52, 211, 153, 0.24)' : 'rgba(251, 191, 36, 0.24)');
    }

    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = stateColor;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Countdown arc while temporarily active before both are locked
    if (reached && !unlocked && progress > 0) {
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, radius + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = stateColor;
    ctx.font = '700 9px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(label || 'SW', x, y);
  } else if (type === 'prism') {
    drawGlowCircle(ctx, x, y, radius * 1.45, 'rgba(167, 139, 250, 0.22)');

    // Diamond crystal body
    ctx.fillStyle = 'rgba(30, 27, 75, 0.88)';
    ctx.beginPath();
    ctx.moveTo(x, y - radius);
    ctx.lineTo(x + radius, y);
    ctx.lineTo(x, y + radius);
    ctx.lineTo(x - radius, y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Direction arrow inside prism
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e0e7ff';
    ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(label || '→', x, y + 0.5);

    if (reached) {
      ctx.fillStyle = '#c4b5fd';
      ctx.font = '700 9px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('[F] ROTATE', x, y - radius - 10);
    }
  } else if (type === 'receiver') {
    const color = unlocked ? PALETTE.accentEmerald : '#a78bfa';
    drawGlowCircle(ctx, x, y, radius * 1.5, unlocked ? 'rgba(52, 211, 153, 0.28)' : 'rgba(167, 139, 250, 0.14)');

    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = color;
    ctx.lineWidth = 2.25;
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.42, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.font = '700 8px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(unlocked ? 'LINKED' : label || 'RECV', x, y + radius + 11);
  } else if (type === 'circuitSwitch') {
    const color = unlocked ? PALETTE.accentEmerald : reached ? '#fbbf24' : '#38bdf8';
    drawGlowCircle(ctx, x, y, radius * 1.4, unlocked ? 'rgba(52, 211, 153, 0.26)' : 'rgba(56, 189, 248, 0.16)');

    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    drawRoundedRect(ctx, x - radius, y - radius, radius * 2, radius * 2, 5);
    ctx.fill();

    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(label || '1', x, y);
  } else if (type === 'powerNode') {
    const color = unlocked ? PALETTE.accentEmerald : '#64748b';
    drawGlowCircle(ctx, x, y, radius * 1.55, unlocked ? 'rgba(52, 211, 153, 0.30)' : 'rgba(100, 116, 139, 0.12)');

    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = color;
    ctx.lineWidth = 2.25;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.font = '700 8px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(unlocked ? 'ON' : label || 'NODE', x, y);
  } else {
      // Solid blocked energy gate
      ctx.fillStyle = `rgba(248, 113, 113, ${0.18 * pulse})`;
      drawRoundedRect(ctx, x, y, width, height, 4);
      ctx.fill();

      ctx.strokeStyle = `rgba(248, 113, 113, ${0.85 * pulse})`;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Horizontal energy bars
      ctx.strokeStyle = 'rgba(254, 202, 202, 0.7)';
      ctx.lineWidth = 1.5;
      for (let by = y + 10; by < y + height - 6; by += 12) {
        ctx.beginPath();
        ctx.moveTo(x + 3, by);
        ctx.lineTo(x + width - 3, by);
        ctx.stroke();
      }
    }
  } else if (type === 'laser') {
    const pulse = 0.65 + 0.35 * Math.sin(phase * 4);
    const midY = y + height / 2;

    // Outer beam glow
    ctx.strokeStyle = `rgba(248, 113, 113, ${0.25 * pulse})`;
    ctx.lineWidth = Math.max(height, 8);
    ctx.beginPath();
    ctx.moveTo(x, midY);
    ctx.lineTo(x + width, midY);
    ctx.stroke();

    // Core beam
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = Math.max(height * 0.35, 2.5);
    ctx.beginPath();
    ctx.moveTo(x, midY);
    ctx.lineTo(x + width, midY);
    ctx.stroke();

    // Emitter caps
    ctx.fillStyle = '#334155';
    drawRoundedRect(ctx, x - 3, midY - 6, 6, 12, 2);
    ctx.fill();
    drawRoundedRect(ctx, x + width - 3, midY - 6, 6, 12, 2);
    ctx.fill();
  } else if (type === 'electricBarrier') {
    const midX = x + width / 2;
    if (active) {
      const pulse = 0.7 + 0.3 * Math.sin(phase * 18);
      ctx.fillStyle = `rgba(56, 189, 248, ${0.18 * pulse})`;
      drawRoundedRect(ctx, x, y, width, height, 4);
      ctx.fill();

      ctx.strokeStyle = `rgba(125, 211, 252, ${0.9 * pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      const segs = 6;
      for (let i = 0; i <= segs; i += 1) {
        const sy = y + (height * i) / segs;
        const jitter = i === 0 || i === segs ? 0 : Math.sin(phase * 28 + i * 2.1) * 4;
        if (i === 0) ctx.moveTo(midX + jitter, sy);
        else ctx.lineTo(midX + jitter, sy);
      }
      ctx.stroke();
    } else if (warning) {
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, x, y, width, height, 4);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.setLineDash([3, 6]);
      ctx.lineWidth = 1;
      drawRoundedRect(ctx, x, y, width, height, 4);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  } else if (type === 'timedBarrier') {
    if (active) {
      ctx.fillStyle = '#1e293b';
      drawRoundedRect(ctx, x, y, width, height, 4);
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.75;
      ctx.stroke();
    } else if (warning) {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
      drawRoundedRect(ctx, x, y, width, height, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.setLineDash([3, 5]);
      ctx.lineWidth = 1.25;
      drawRoundedRect(ctx, x, y, width, height, 4);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  } else if (type === 'timedLaser') {
    const midX = x + width / 2;
    const isVertical = height >= width;

    // Emitter caps
    ctx.fillStyle = '#334155';
    if (isVertical) {
      drawRoundedRect(ctx, midX - 8, y - 3, 16, 6, 2);
      ctx.fill();
      drawRoundedRect(ctx, midX - 8, y + height - 3, 16, 6, 2);
      ctx.fill();
    } else {
      drawRoundedRect(ctx, x - 3, y + height / 2 - 8, 6, 16, 2);
      ctx.fill();
      drawRoundedRect(ctx, x + width - 3, y + height / 2 - 8, 6, 16, 2);
      ctx.fill();
    }

    if (active) {
      const pulse = 0.7 + 0.3 * Math.sin(phase * 14);
      ctx.strokeStyle = `rgba(248, 113, 113, ${0.35 * pulse})`;
      ctx.lineWidth = 12;
      ctx.beginPath();
      if (isVertical) {
        ctx.moveTo(midX, y);
        ctx.lineTo(midX, y + height);
      } else {
        ctx.moveTo(x, y + height / 2);
        ctx.lineTo(x + width, y + height / 2);
      }
      ctx.stroke();

      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 3.5;
      ctx.stroke();
    } else if (warning) {
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (isVertical) {
        ctx.moveTo(midX, y);
        ctx.lineTo(midX, y + height);
      } else {
        ctx.moveTo(x, y + height / 2);
        ctx.lineTo(x + width, y + height / 2);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.setLineDash([3, 6]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (isVertical) {
        ctx.moveTo(midX, y);
        ctx.lineTo(midX, y + height);
      } else {
        ctx.moveTo(x, y + height / 2);
        ctx.lineTo(x + width, y + height / 2);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }
  } else if (type === 'ventBlade') {
    const cx = x + width / 2;
    const cy = y + height / 2;
    const r = Math.min(width, height) * 0.48;

    drawGlowCircle(ctx, cx, cy, r * 1.4, 'rgba(248, 113, 113, 0.22)');

    ctx.translate(cx, cy);
    ctx.rotate(phase * 7);

    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f87171';
    for (let i = 0; i < 4; i += 1) {
      ctx.rotate(Math.PI / 2);
      drawRoundedRect(ctx, -2.5, -r, 5, r * 0.8, 2);
      ctx.fill();
    }
  } else if (type === 'hazard') {
    ctx.fillStyle = '#1e1b2e';
    drawRoundedRect(ctx, x, y, width, height, 4);
    ctx.fill();

    // Diagonal warning stripes clipped to obstacle bounds
    ctx.beginPath();
    drawRoundedRect(ctx, x, y, width, height, 4);
    ctx.clip();

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 4;
    const step = 14;
    for (let sx = x - height; sx < x + width + height; sx += step) {
      ctx.beginPath();
      ctx.moveTo(sx, y + height);
      ctx.lineTo(sx + height, y);
      ctx.stroke();
    }
  } else {
    // Default solid barrier
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, x, y, width, height, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.45)';
    ctx.lineWidth = 1.25;
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws a reusable interactive/decorative game object ('portal', 'shrinkPad', 'collectible', or 'box').
 */
export function drawGameObject(
  ctx,
  {
    x,
    y,
    width = 32,
    height = 32,
    radius = 16,
    type = 'box',
    phase = 0,
    accentColor = PALETTE.accentCyan,
    collected = false,
    unlocked = true,
    reached = false,
    progress = 0,
    label = '',
  }
) {
  if (type === 'collectible' && collected) {
    return;
  }

  ctx.save();

  if (type === 'portal') {
    const pulse = 1 + Math.sin(phase * 2.5) * 0.06;
    const portalColor = reached ? PALETTE.accentEmerald : unlocked ? accentColor : '#64748b';
    const glowColor = reached
      ? 'rgba(52, 211, 153, 0.32)'
      : unlocked
        ? 'rgba(56, 189, 248, 0.24)'
        : 'rgba(100, 116, 139, 0.14)';

    drawGlowCircle(ctx, x, y, radius * 1.65 * pulse, glowColor);

    ctx.strokeStyle = portalColor;
    ctx.lineWidth = 2.75;
    ctx.beginPath();
    ctx.arc(x, y, radius * pulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = unlocked ? 'rgba(224, 242, 254, 0.85)' : 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.68, phase * 1.4, phase * 1.4 + Math.PI * 1.35);
    ctx.stroke();

    if (unlocked) {
      ctx.strokeStyle = portalColor;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(x, y, radius * 0.42, -phase * 2, -phase * 2 + Math.PI * 1.1);
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = portalColor;
    ctx.font = '700 9px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(reached ? 'EXITED' : unlocked ? 'EXIT' : 'LOCKED', x, y + radius + 12);
  } else if (type === 'shrinkPad') {
    ctx.fillStyle = 'rgba(52, 211, 153, 0.16)';
    drawRoundedRect(ctx, x, y, width, height, 5);
    ctx.fill();

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Animated inward chevrons
    const offset = (Math.sin(phase * 3) + 1) * 2;
    const cx = x + width / 2;
    const cy = y + height / 2;
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 8 + offset, cy - 4);
    ctx.lineTo(cx - 3 + offset, cy);
    ctx.lineTo(cx - 8 + offset, cy + 4);
    ctx.moveTo(cx + 8 - offset, cy - 4);
    ctx.lineTo(cx + 3 - offset, cy);
    ctx.lineTo(cx + 8 - offset, cy + 4);
    ctx.stroke();
  } else if (type === 'collectible') {
    const bobY = y + Math.sin(phase * 3.2) * 3.5;
    const pulse = 1 + Math.sin(phase * 4) * 0.08;
    drawGlowCircle(ctx, x, bobY, radius * 1.6 * pulse, 'rgba(129, 140, 248, 0.28)');

    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(x, bobY - radius * 0.72 * pulse);
    ctx.lineTo(x + radius * 0.62 * pulse, bobY);
    ctx.lineTo(x, bobY + radius * 0.72 * pulse);
    ctx.lineTo(x - radius * 0.62 * pulse, bobY);
    ctx.closePath();
    ctx.fill();

    // Inner bright facet + orbiting micro-sparkle
    ctx.fillStyle = 'rgba(224, 231, 255, 0.8)';
    ctx.beginPath();
    ctx.arc(x, bobY, radius * 0.2, 0, Math.PI * 2);
    ctx.fill();

    const orbX = x + Math.cos(phase * 3.5) * (radius * 0.95);
    const orbY = bobY + Math.sin(phase * 3.5) * (radius * 0.45);
    ctx.fillStyle = '#c7d2fe';
    ctx.beginPath();
    ctx.arc(orbX, orbY, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'checkpoint') {
    const activeColor = unlocked ? PALETTE.accentEmerald : '#64748b';
    const pulse = unlocked ? 1 + Math.sin(phase * 3) * 0.08 : 1;

    if (unlocked) {
      drawGlowCircle(ctx, x, y - 20, 22 * pulse, 'rgba(52, 211, 153, 0.24)');
    }

    // Pole
    ctx.strokeStyle = activeColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 34);
    ctx.stroke();

    // Flag / diamond beacon
    ctx.fillStyle = activeColor;
    ctx.beginPath();
    ctx.moveTo(x, y - 34);
    ctx.lineTo(x + 14, y - 27);
    ctx.lineTo(x, y - 20);
    ctx.closePath();
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = activeColor;
    ctx.font = '700 8px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(unlocked ? 'SAVED' : 'CHECKPOINT', x, y - 40);
  } else if (type === 'target') {
    const stateColor = unlocked
      ? PALETTE.accentEmerald
      : reached
        ? '#fbbf24'
        : '#64748b';

    if (unlocked || reached) {
      drawGlowCircle(ctx, x, y, radius * 1.45, unlocked ? 'rgba(52, 211, 153, 0.24)' : 'rgba(251, 191, 36, 0.24)');
    }

    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = stateColor;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Countdown arc while temporarily active before both are locked
    if (reached && !unlocked && progress > 0) {
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, radius + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = stateColor;
    ctx.font = '700 9px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(label || 'SW', x, y);
  } else if (type === 'prism') {
    drawGlowCircle(ctx, x, y, radius * 1.45, 'rgba(167, 139, 250, 0.22)');

    // Diamond crystal body
    ctx.fillStyle = 'rgba(30, 27, 75, 0.88)';
    ctx.beginPath();
    ctx.moveTo(x, y - radius);
    ctx.lineTo(x + radius, y);
    ctx.lineTo(x, y + radius);
    ctx.lineTo(x - radius, y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Direction arrow inside prism
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e0e7ff';
    ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(label || '→', x, y + 0.5);

    if (reached) {
      ctx.fillStyle = '#c4b5fd';
      ctx.font = '700 9px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('[F] ROTATE', x, y - radius - 10);
    }
  } else if (type === 'receiver') {
    const color = unlocked ? PALETTE.accentEmerald : '#a78bfa';
    drawGlowCircle(ctx, x, y, radius * 1.5, unlocked ? 'rgba(52, 211, 153, 0.28)' : 'rgba(167, 139, 250, 0.14)');

    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = color;
    ctx.lineWidth = 2.25;
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.42, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.font = '700 8px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(unlocked ? 'LINKED' : label || 'RECV', x, y + radius + 11);
  } else if (type === 'circuitSwitch') {
    const color = unlocked ? PALETTE.accentEmerald : reached ? '#fbbf24' : '#38bdf8';
    drawGlowCircle(ctx, x, y, radius * 1.4, unlocked ? 'rgba(52, 211, 153, 0.26)' : 'rgba(56, 189, 248, 0.16)');

    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    drawRoundedRect(ctx, x - radius, y - radius, radius * 2, radius * 2, 5);
    ctx.fill();

    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(label || '1', x, y);
  } else if (type === 'powerNode') {
    const color = unlocked ? PALETTE.accentEmerald : '#64748b';
    drawGlowCircle(ctx, x, y, radius * 1.55, unlocked ? 'rgba(52, 211, 153, 0.30)' : 'rgba(100, 116, 139, 0.12)');

    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = color;
    ctx.lineWidth = 2.25;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.font = '700 8px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(unlocked ? 'ON' : label || 'NODE', x, y);
  } else {
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, x, y, width, height, 4);
    ctx.fill();
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.25;
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws an in-world tutorial/instruction badge floating above a puzzle section.
 */
export function drawHintBadge(
  ctx,
  { x, y, title, subtitle = '', accentColor = PALETTE.accentCyan, active = true }
) {
  ctx.save();

  ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
  const titleW = ctx.measureText(title).width;
  ctx.font = '500 10px "Segoe UI", system-ui, sans-serif';
  const subW = subtitle ? ctx.measureText(subtitle).width : 0;

  const boxW = Math.max(titleW, subW) + 22;
  const boxH = subtitle ? 36 : 22;
  const boxX = x - boxW / 2;
  const boxY = y - boxH / 2;

  ctx.fillStyle = active ? 'rgba(13, 18, 29, 0.86)' : 'rgba(13, 18, 29, 0.55)';
  drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 7);
  ctx.fill();

  ctx.strokeStyle = active ? accentColor : 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = active ? accentColor : PALETTE.textMuted;
  ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(title, x, subtitle ? boxY + 12 : y);

  if (subtitle) {
    ctx.fillStyle = active ? PALETTE.textPrimary : PALETTE.textMuted;
    ctx.font = '500 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(subtitle, x, boxY + 25);
  }

  ctx.restore();
}
