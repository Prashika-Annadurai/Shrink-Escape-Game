/**
 * requestAnimationFrame-driven game loop with clamped delta time.
 */
export class GameLoop {
  constructor({ update, render, maxDeltaSeconds = 0.05 }) {
    this.update = update;
    this.render = render;
    this.maxDeltaSeconds = maxDeltaSeconds;

    this.rafId = null;
    this.lastTimestamp = 0;
    this.running = false;
    this.tick = this.tick.bind(this);
  }

  start() {
    if (this.running) {
      return;
    }
    this.running = true;
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  stop() {
    if (!this.running) {
      return;
    }
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  tick(timestamp) {
    if (!this.running) {
      return;
    }

    const rawDelta = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const deltaTime = Math.min(Math.max(rawDelta, 0), this.maxDeltaSeconds);

    this.update(deltaTime);
    this.render();

    this.rafId = requestAnimationFrame(this.tick);
  }
}
