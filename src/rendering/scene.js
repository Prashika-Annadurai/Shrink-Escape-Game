import { LAYER_ORDER } from '../core/constants.js';

/**
 * Manages layered scene renderables in deterministic draw order.
 */
export class RenderScene {
  constructor() {
    this.layers = new Map();
    for (const layer of LAYER_ORDER) {
      this.layers.set(layer, []);
    }
  }

  add(layer, renderable, zIndex = 0) {
    const bucket = this.layers.get(layer);
    if (!bucket) {
      throw new Error(`Unknown render layer: "${layer}"`);
    }
    const entry = { renderable, zIndex };
    bucket.push(entry);
    bucket.sort((a, b) => a.zIndex - b.zIndex);
    return entry;
  }

  remove(layer, renderable) {
    const bucket = this.layers.get(layer);
    if (!bucket) {
      return;
    }
    const index = bucket.findIndex((entry) => entry.renderable === renderable);
    if (index !== -1) {
      bucket.splice(index, 1);
    }
  }

  clearLayer(layer) {
    const bucket = this.layers.get(layer);
    if (bucket) {
      bucket.length = 0;
    }
  }

  clear() {
    for (const bucket of this.layers.values()) {
      bucket.length = 0;
    }
  }

  update(deltaTime) {
    for (const layer of LAYER_ORDER) {
      const bucket = this.layers.get(layer);
      for (const { renderable } of bucket) {
        if (typeof renderable.update === 'function') {
          renderable.update(deltaTime);
        }
      }
    }
  }

  render(ctx, contextInfo) {
    for (const layer of LAYER_ORDER) {
      const bucket = this.layers.get(layer);
      for (const { renderable } of bucket) {
        if (typeof renderable.render === 'function') {
          renderable.render(ctx, contextInfo);
        }
      }
    }
  }
}
