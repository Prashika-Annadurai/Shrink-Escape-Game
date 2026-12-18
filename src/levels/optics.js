import { CANVAS_HEIGHT, CANVAS_WIDTH } from '../core/constants.js';

export const OPTICAL_DIRECTIONS = Object.freeze([
  { x: 1, y: 0, label: '→' },
  { x: 0, y: 1, label: '↓' },
  { x: -1, y: 0, label: '←' },
  { x: 0, y: -1, label: '↑' },
]);

/**
 * Computes the shortest ray-vs-AABB hit distance > epsilon along a cardinal direction.
 */
function intersectRayAABB(ox, oy, dx, dy, rect) {
  let tMin = 0;
  let tMax = Infinity;

  if (dx !== 0) {
    const t1 = (rect.x - ox) / dx;
    const t2 = (rect.x + rect.width - ox) / dx;
    tMin = Math.max(tMin, Math.min(t1, t2));
    tMax = Math.min(tMax, Math.max(t1, t2));
  } else if (ox < rect.x || ox > rect.x + rect.width) {
    return null;
  }

  if (dy !== 0) {
    const t1 = (rect.y - oy) / dy;
    const t2 = (rect.y + rect.height - oy) / dy;
    tMin = Math.max(tMin, Math.min(t1, t2));
    tMax = Math.min(tMax, Math.max(t1, t2));
  } else if (oy < rect.y || oy > rect.y + rect.height) {
    return null;
  }

  if (tMax >= tMin && tMin > 4) {
    return tMin;
  }
  return null;
}

/**
 * Checks if a ray along a cardinal axis hits a circular prism/receiver.
 */
function intersectRayCircle(ox, oy, dx, dy, circle) {
  const cx = circle.x;
  const cy = circle.y;
  const r = circle.radius ?? 16;

  if (dx !== 0) {
    if (Math.abs(oy - cy) > r) return null;
    const t = (cx - ox) / dx;
    return t > 6 ? t : null;
  }
  if (dy !== 0) {
    if (Math.abs(ox - cx) > r) return null;
    const t = (cy - oy) / dy;
    return t > 6 ? t : null;
  }
  return null;
}

/**
 * Traces optical light beams from emitters through rotatable prisms toward receivers,
 * stopping on solid geometry and preventing infinite reflection loops.
 */
export function traceOpticalBeams(
  emitters = [],
  prisms = [],
  receivers = [],
  solidColliders = [],
  maxBounces = 10
) {
  const segments = [];
  for (const r of receivers) {
    r.activated = false;
  }

  for (const emitter of emitters) {
    let ox = emitter.x;
    let oy = emitter.y;
    let dx = emitter.dir.x;
    let dy = emitter.dir.y;
    const color = emitter.color ?? '#a78bfa';
    const visitedPrisms = new Set();

    for (let bounce = 0; bounce <= maxBounces; bounce += 1) {
      let bestDist = Infinity;
      let hitKind = 'bounds';
      let hitTarget = null;

      // World boundary distance
      if (dx > 0) bestDist = (CANVAS_WIDTH - ox) / dx;
      else if (dx < 0) bestDist = (0 - ox) / dx;
      else if (dy > 0) bestDist = (CANVAS_HEIGHT - oy) / dy;
      else if (dy < 0) bestDist = (0 - oy) / dy;

      // Solid colliders
      for (const rect of solidColliders) {
        const t = intersectRayAABB(ox, oy, dx, dy, rect);
        if (t !== null && t < bestDist) {
          bestDist = t;
          hitKind = 'wall';
          hitTarget = rect;
        }
      }

      // Prisms
      for (const prism of prisms) {
        if (visitedPrisms.has(prism.id)) continue;
        const t = intersectRayCircle(ox, oy, dx, dy, prism);
        if (t !== null && t < bestDist) {
          bestDist = t;
          hitKind = 'prism';
          hitTarget = prism;
        }
      }

      // Receivers (mark activated if reached before a wall/prism)
      for (const receiver of receivers) {
        const t = intersectRayCircle(ox, oy, dx, dy, receiver);
        if (t !== null && t <= bestDist) {
          receiver.activated = true;
        }
      }

      const endX = hitKind === 'prism' ? hitTarget.x : ox + dx * bestDist;
      const endY = hitKind === 'prism' ? hitTarget.y : oy + dy * bestDist;
      segments.push({ x1: ox, y1: oy, x2: endX, y2: endY, color });

      if (hitKind === 'prism' && hitTarget) {
        visitedPrisms.add(hitTarget.id);
        const nextDir = OPTICAL_DIRECTIONS[hitTarget.dirIndex % OPTICAL_DIRECTIONS.length];
        ox = hitTarget.x;
        oy = hitTarget.y;
        dx = nextDir.x;
        dy = nextDir.y;
      } else {
        break;
      }
    }
  }

  return segments;
}
