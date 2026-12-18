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
 * Circle-vs-AABB overlap check for collectibles and exit portals.
 */
export function overlapsCircleAABB(circle, rect) {
  const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));
  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  return dx * dx + dy * dy <= circle.radius * circle.radius;
}

/**
 * Determines whether a collider is solid for the given player form.
 * Height gates block forms that do not match `allowedForm`.
 */
export function isColliderSolidForForm(collider, form) {
  if (collider.type === 'heightGate' && collider.allowedForm) {
    return form !== collider.allowedForm;
  }
  return true;
}

/**
 * Checks whether a candidate AABB overlaps any solid collider or leaves world bounds.
 */
export function hasSolidOverlap(
  rect,
  colliders = [],
  bounds = { width: CANVAS_WIDTH, height: CANVAS_HEIGHT }
) {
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
 * Advances horizontal and vertical motion using sub-stepped separated-axis AABB
 * collision resolution to prevent tunneling and clipping at any speed or form size.
 */
export function stepPlatformerPhysics(
  entity,
  colliders,
  deltaTime,
  bounds = { width: CANVAS_WIDTH, height: CANVAS_HEIGHT, clampBottom: true }
) {
  entity.wasGrounded = entity.isGrounded;
  entity.isGrounded = false;

  const maxStepSize = 8;
  const totalDx = Math.abs(entity.vx * deltaTime);
  const totalDy = Math.abs(entity.vy * deltaTime);
  const substeps = Math.min(
    16,
    Math.max(1, Math.ceil(Math.max(totalDx, totalDy) / maxStepSize))
  );
  const stepDt = deltaTime / substeps;

  for (let step = 0; step < substeps; step += 1) {
    // 1. Horizontal integration + X-axis resolution
    entity.x += entity.vx * stepDt;

    for (const collider of colliders) {
      if (!overlapsAABB(entity, collider)) {
        continue;
      }
      if (entity.vx > 0) {
        entity.x = collider.x - entity.width;
        entity.vx = 0;
      } else if (entity.vx < 0) {
        entity.x = collider.x + collider.width;
        entity.vx = 0;
      }
    }

    if (entity.x < 0) {
      entity.x = 0;
      if (entity.vx < 0) entity.vx = 0;
    } else if (entity.x + entity.width > bounds.width) {
      entity.x = bounds.width - entity.width;
      if (entity.vx > 0) entity.vx = 0;
    }

    // 2. Vertical integration + Y-axis resolution
    entity.y += entity.vy * stepDt;

    for (const collider of colliders) {
      if (!overlapsAABB(entity, collider)) {
        continue;
      }
      if (entity.vy > 0) {
        entity.y = collider.y - entity.height;
        entity.vy = 0;
        entity.isGrounded = true;
      } else if (entity.vy < 0) {
        entity.y = collider.y + collider.height;
        entity.vy = 0;
      }
    }

    if (entity.y < 0) {
      entity.y = 0;
      if (entity.vy < 0) entity.vy = 0;
    } else if (bounds.clampBottom !== false && entity.y + entity.height >= bounds.height) {
      entity.y = bounds.height - entity.height;
      entity.vy = 0;
      entity.isGrounded = true;
    }
  }

  entity.justLanded = !entity.wasGrounded && entity.isGrounded;
}
