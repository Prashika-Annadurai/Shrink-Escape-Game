const PREVENTED_CODES = new Set([
  'Space',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
]);

/**
 * Tracks keyboard input for player movement and jumping.
 */
export class InputManager {
  constructor(target = window) {
    this.target = target;
    this.heldKeys = new Set();
    this.jumpQueued = false;
    this.transformQueued = false;
    this.restartQueued = false;
    this.confirmQueued = false;
    this.interactQueued = false;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleBlur = this.handleBlur.bind(this);

    if (this.target && typeof this.target.addEventListener === 'function') {
      this.target.addEventListener('keydown', this.handleKeyDown);
      this.target.addEventListener('keyup', this.handleKeyUp);
      this.target.addEventListener('blur', this.handleBlur);
    }
  }

  handleKeyDown(event) {
    if (PREVENTED_CODES.has(event.code)) {
      event.preventDefault();
    }

    const wasHeld = this.heldKeys.has(event.code);
    this.heldKeys.add(event.code);

    if (event.code === 'Space' && !wasHeld) {
      this.jumpQueued = true;
    }
    if (event.code === 'KeyE' && !wasHeld) {
      this.transformQueued = true;
    }
    if (event.code === 'KeyR' && !wasHeld) {
      this.restartQueued = true;
    }
    if (event.code === 'Enter' && !wasHeld) {
      this.confirmQueued = true;
    }
    if (event.code === 'KeyF' && !wasHeld) {
      this.interactQueued = true;
    }
  }

  handleKeyUp(event) {
    this.heldKeys.delete(event.code);
  }

  handleBlur() {
    this.heldKeys.clear();
    this.jumpQueued = false;
    this.transformQueued = false;
    this.restartQueued = false;
    this.confirmQueued = false;
    this.interactQueued = false;
  }

  getHorizontalAxis() {
    const left = this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft');
    const right = this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight');
    return (right ? 1 : 0) - (left ? 1 : 0);
  }

  isJumpHeld() {
    return this.heldKeys.has('Space');
  }

  consumeJumpPress() {
    const queued = this.jumpQueued;
    this.jumpQueued = false;
    return queued;
  }

  consumeTransformPress() {
    const queued = this.transformQueued;
    this.transformQueued = false;
    return queued;
  }

  consumeRestartPress() {
    const queued = this.restartQueued;
    this.restartQueued = false;
    return queued;
  }

  consumeConfirmPress() {
    const queued = this.confirmQueued;
    this.confirmQueued = false;
    return queued;
  }

  consumeInteractPress() {
    const queued = this.interactQueued;
    this.interactQueued = false;
    return queued;
  }

  destroy() {
    if (this.target && typeof this.target.removeEventListener === 'function') {
      this.target.removeEventListener('keydown', this.handleKeyDown);
      this.target.removeEventListener('keyup', this.handleKeyUp);
      this.target.removeEventListener('blur', this.handleBlur);
    }
    this.heldKeys.clear();
    this.jumpQueued = false;
    this.transformQueued = false;
  }
}
