/**
 * Lightweight Web Audio synthesizer for subtle gameplay feedback.
 * Safely no-ops in environments without Web Audio API.
 */
export class SoundEffects {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureContext() {
    if (this.muted || typeof window === 'undefined') {
      return null;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone({ freqStart, freqEnd = freqStart, duration = 0.12, type = 'sine', gain = 0.08, delay = 0 }) {
    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 20), now + duration);
    }

    vol.gain.setValueAtTime(0.0001, now);
    vol.gain.linearRampToValueAtTime(gain, now + 0.012);
    vol.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(vol);
    vol.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playJump() {
    this.playTone({ freqStart: 240, freqEnd: 460, duration: 0.11, type: 'triangle', gain: 0.06 });
  }

  playTransform(toTiny) {
    if (toTiny) {
      this.playTone({ freqStart: 560, freqEnd: 260, duration: 0.15, type: 'sine', gain: 0.08 });
    } else {
      this.playTone({ freqStart: 260, freqEnd: 560, duration: 0.16, type: 'sine', gain: 0.08 });
    }
  }

  playBlocked() {
    this.playTone({ freqStart: 150, freqEnd: 110, duration: 0.08, type: 'square', gain: 0.04 });
    this.playTone({ freqStart: 130, freqEnd: 95, duration: 0.09, type: 'square', gain: 0.04, delay: 0.08 });
  }

  playCollect() {
    this.playTone({ freqStart: 587, freqEnd: 587, duration: 0.09, type: 'sine', gain: 0.08 });
    this.playTone({ freqStart: 880, freqEnd: 880, duration: 0.16, type: 'sine', gain: 0.08, delay: 0.07 });
  }

  playCheckpoint() {
    this.playTone({ freqStart: 440, duration: 0.1, type: 'triangle', gain: 0.07 });
    this.playTone({ freqStart: 554, duration: 0.1, type: 'triangle', gain: 0.07, delay: 0.08 });
    this.playTone({ freqStart: 659, duration: 0.18, type: 'triangle', gain: 0.07, delay: 0.16 });
  }

  playPortalComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.playTone({ freqStart: freq, duration: 0.22, type: 'sine', gain: 0.08, delay: i * 0.08 });
    });
  }
}
