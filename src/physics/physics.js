import { CANVAS_HEIGHT, CANVAS_WIDTH } from '../core/constants.js';

/**
 * Moves a scalar value toward a target by at most maxDelta.
 */
export function moveToward(current, target, maxDelta) {
  if (Math.abs(target - current) <= maxDelta) {
    return target;
  }
  return current + Math.sign(target - current) * maxDelta;
}

/**
 * Standard 2D AABB overlap check.
 */
export function overlapsAABB(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

/**
 * Checks whether a candidate AABB overlaps any solid collider or leaves world bounds.
 */
export function hasSolidOverlap(rect, colliders = [], bounds = { width: CANVAS_WIDTH, height: CANVAS_HEIGHT }) {
  if (
    rect.x < 0 ||
    rect.x + rect.width > bounds.width ||
    rect.y < 0 ||
    rect.y + rect.height > bounds.height
  ) {
    return true;
  }

  for (const collider of colliders) {
    if (overlapsAABB(rect, collider)) {
      return true;
    }
  }

  return false;
}

/**
 * Advances horizontal and vertical motion with separated-axis AABB platform
 * collision resolution and reliable ground detection.
 */
export function stepPlatformerPhysics(entity, platforms, deltaTime, bounds = { width: CANVAS_WIDTH, height: CANVAS_HEIGHT }) {
  entity.wasGrounded = entity.isGrounded;
  entity.isGrounded = false;

  // 1. Horizontal integration + X-axis platform resolution
  entity.x += entity.vx * deltaTime;

  for (const platform of platforms) {
    if (!overlapsAABB(entity, platform)) {
      continue;
    }
    if (entity.vx > 0) {
      entity.x = platform.x - entity.width;
      entity.vx = 0;
    } else if (entity.vx < 0) {
      entity.x = platform.x + platform.width;
      entity.vx = 0;
    }
  }

  // Clamp to horizontal world bounds
  if (entity.x < 0) {
    entity.x = 0;
    if (entity.vx < 0) entity.vx = 0;
  } else if (entity.x + entity.width > bounds.width) {
    entity.x = bounds.width - entity.width;
    if (entity.vx > 0) entity.vx = 0;
  }

  // 2. Vertical integration + Y-axis platform resolution
  entity.y += entity.vy * deltaTime;

  for (const platform of platforms) {
    if (!overlapsAABB(entity, platform)) {
      continue;
    }
    if (entity.vy > 0) {
      entity.y = platform.y - entity.height;
      entity.vy = 0;
      entity.isGrounded = true;
    } else if (entity.vy < 0) {
      entity.y = platform.y + platform.height;
      entity.vy = 0;
    }
  }

  // Safety floor bound at bottom of canvas
  if (entity.y + entity.height >= bounds.height) {
    entity.y = bounds.height - entity.height;
    entity.vy = 0;
    entity.isGrounded = true;
  }

  entity.justLanded = !entity.wasGrounded && entity.isGrounded;
}
