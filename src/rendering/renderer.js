import { CANVAS_HEIGHT, CANVAS_WIDTH } from '../core/constants.js';

/**
 * Dedicated 2D Canvas renderer maintaining consistent 1000x600 logical scaling,
 * delta-time frame tracking, and decaying screen shake.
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

    this.shakeIntensity = 0;
    this.shakeDuration = 0;
    this.shakeTimer = 0;
  }

  triggerShake(intensity = 4, duration = 0.15) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeDuration = Math.max(duration, 0.01);
    this.shakeTimer = this.shakeDuration;
  }

  beginFrame(deltaTime = 0) {
    this.elapsedTime += deltaTime;
    this.frameCount += 1;

    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.logicalWidth, this.logicalHeight);

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - deltaTime);
      const decay = this.shakeTimer / this.shakeDuration;
      const mag = this.shakeIntensity * decay;
      const offsetX = Math.sin(this.elapsedTime * 75) * mag;
      const offsetY = Math.cos(this.elapsedTime * 62) * mag * 0.75;
      this.ctx.translate(offsetX, offsetY);

      if (this.shakeTimer === 0) {
        this.shakeIntensity = 0;
      }
    }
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
