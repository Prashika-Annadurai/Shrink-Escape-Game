import { CANVAS_HEIGHT, CANVAS_WIDTH } from '../core/constants.js';

/**
 * Dedicated 2D Canvas renderer maintaining consistent 1000x600 logical scaling
 * and smooth delta-time frame rendering.
 */
export class Renderer {
  constructor(canvas, { width = CANVAS_WIDTH, height = CANVAS_HEIGHT } = {}) {
    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new Error('Renderer requires a valid HTMLCanvasElement.');
    }

    this.canvas = canvas;
    this.logicalWidth = width;
    this.logicalHeight = height;

    this.canvas.width = this.logicalWidth;
    this.canvas.height = this.logicalHeight;

    this.ctx = this.canvas.getContext('2d');
    if (!this.ctx) {
      throw new Error('Failed to acquire 2D rendering context.');
    }

    this.elapsedTime = 0;
    this.frameCount = 0;
  }

  beginFrame(deltaTime = 0) {
    this.elapsedTime += deltaTime;
    this.frameCount += 1;

    // Guarantee consistent 1000x600 logical coordinate space every frame
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.logicalWidth, this.logicalHeight);
  }

  renderScene(scene, deltaTime = 0, extra = {}) {
    this.beginFrame(deltaTime);

    const frameInfo = {
      width: this.logicalWidth,
      height: this.logicalHeight,
      deltaTime,
      elapsedTime: this.elapsedTime,
      frameCount: this.frameCount,
      ...extra,
    };

    scene.render(this.ctx, frameInfo);
  }
}
