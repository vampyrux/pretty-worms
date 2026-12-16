// Procedural Web Audio API SoundManager — Zero external audio assets required

export class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  _ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = !!muted;
  }

  _tone(freqStart, freqEnd, duration, type = 'sine', gainPeak = 0.14, delay = 0) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playEat(type = 'flower') {
    if (type === 'burst') {
      this._tone(580, 920, 0.12, 'triangle', 0.14);
      this._tone(880, 1240, 0.12, 'sine', 0.1, 0.04);
    } else if (type === 'egg') {
      this._tone(460, 720, 0.1, 'sine', 0.12);
    } else {
      this._tone(520, 760, 0.09, 'sine', 0.11);
    }
  }

  playPowerUp(type) {
    if (type === 'speed') {
      this._tone(523, 659, 0.1, 'triangle', 0.15, 0);
      this._tone(659, 880, 0.12, 'triangle', 0.15, 0.07);
      this._tone(880, 1175, 0.18, 'sine', 0.16, 0.14);
    } else {
      this._tone(392, 523, 0.12, 'sawtooth', 0.1, 0);
      this._tone(523, 784, 0.14, 'triangle', 0.15, 0.08);
      this._tone(784, 1046, 0.22, 'sine', 0.16, 0.16);
    }
  }

  playBreak(isPlayerWin = true) {
    if (isPlayerWin) {
      this._tone(260, 95, 0.18, 'sawtooth', 0.14, 0);
      this._tone(520, 980, 0.16, 'triangle', 0.14, 0.05);
    } else {
      this._tone(320, 90, 0.28, 'sawtooth', 0.16, 0);
      this._tone(180, 70, 0.32, 'triangle', 0.14, 0.1);
    }
  }

  playBounce() {
    this._tone(240, 390, 0.1, 'sine', 0.12);
  }

  playTick() {
    this._tone(740, 740, 0.06, 'sine', 0.08);
  }

  playQueenResult(passed) {
    if (passed) {
      this._tone(523, 523, 0.14, 'triangle', 0.16, 0);
      this._tone(659, 659, 0.14, 'triangle', 0.16, 0.12);
      this._tone(784, 784, 0.16, 'triangle', 0.16, 0.24);
      this._tone(1046, 1046, 0.38, 'sine', 0.18, 0.38);
    } else {
      this._tone(440, 392, 0.2, 'triangle', 0.15, 0);
      this._tone(370, 311, 0.24, 'triangle', 0.15, 0.2);
      this._tone(294, 220, 0.38, 'sine', 0.15, 0.42);
    }
  }
}
