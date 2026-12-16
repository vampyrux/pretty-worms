// InputManager — Desktop (1P Mouse/WASD/Arrows, 2P WASD + Arrows/Mouse) & Mobile Multi-Touch Floating Joysticks

export class InputManager {
  constructor(domElement) {
    this.domElement = domElement;
    this.keys = new Set();
    this.mouseActive = false;
    this.mouseX = window.innerWidth / 2;
    this.mouseY = window.innerHeight / 2;
    this.lastMouseMoveTime = 0;

    // Multi-touch floating joystick state per player (supports 1P full-screen & 2P left/right halves)
    this.touchSticks = [
      { pointerId: null, originX: 0, originY: 0, currX: 0, currY: 0, angle: null, active: false },
      { pointerId: null, originX: 0, originY: 0, currX: 0, currY: 0, angle: null, active: false },
    ];
    this.playerCount = 1;
    this.stickEls = [
      document.getElementById('touch-stick-p1'),
      document.getElementById('touch-stick-p2'),
    ];

    this._onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      this.keys.add(e.code);
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this._onPointerDown = (e) => {
      if (e.pointerType !== 'touch') return;
      // Ignore touches on UI buttons/modals
      if (e.target.closest('button, .menu-card, .modal-card')) return;

      const slot = this.playerCount === 2 && e.clientX >= window.innerWidth * 0.5 ? 1 : 0;
      const stick = this.touchSticks[slot];
      if (stick.pointerId !== null) return;

      stick.pointerId = e.pointerId;
      stick.originX = e.clientX;
      stick.originY = e.clientY;
      stick.currX = e.clientX;
      stick.currY = e.clientY;
      stick.active = true;
      stick.angle = null;
      this._renderStickVisual(slot);
    };

    this._onPointerMove = (e) => {
      if (e.pointerType === 'touch') {
        for (let i = 0; i < 2; i++) {
          const stick = this.touchSticks[i];
          if (stick.pointerId === e.pointerId) {
            stick.currX = e.clientX;
            stick.currY = e.clientY;
            const dx = stick.currX - stick.originX;
            const dy = stick.currY - stick.originY;
            if (dx * dx + dy * dy > 100) {
              stick.angle = Math.atan2(dy, dx);
            }
            this._renderStickVisual(i);
            break;
          }
        }
        return;
      }

      // Desktop mouse steering
      this.mouseX = e.clientX;
      this.mouseY = e.clientY;
      this.mouseActive = true;
      this.lastMouseMoveTime = performance.now();
    };

    this._onPointerUpOrCancel = (e) => {
      if (e.pointerType !== 'touch') return;
      for (let i = 0; i < 2; i++) {
        const stick = this.touchSticks[i];
        if (stick.pointerId === e.pointerId) {
          stick.pointerId = null;
          stick.active = false;
          stick.angle = null;
          this._renderStickVisual(i);
          break;
        }
      }
    };

    this._onBlur = () => {
      this.keys.clear();
      this.resetTouches();
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('pointerdown', this._onPointerDown, { passive: true });
    window.addEventListener('pointermove', this._onPointerMove, { passive: true });
    window.addEventListener('pointerup', this._onPointerUpOrCancel, { passive: true });
    window.addEventListener('pointercancel', this._onPointerUpOrCancel, { passive: true });
    window.addEventListener('blur', this._onBlur);
  }

  resetTouches() {
    for (let i = 0; i < 2; i++) {
      this.touchSticks[i].pointerId = null;
      this.touchSticks[i].active = false;
      this.touchSticks[i].angle = null;
      this._renderStickVisual(i);
    }
  }

  _renderStickVisual(slot) {
    const el = this.stickEls[slot];
    if (!el) return;
    const stick = this.touchSticks[slot];
    if (!stick.active) {
      el.classList.add('hidden');
      return;
    }

    el.classList.remove('hidden');
    el.style.left = `${stick.originX}px`;
    el.style.top = `${stick.originY}px`;

    const knob = el.querySelector('.touch-knob');
    if (knob) {
      const dx = stick.currX - stick.originX;
      const dy = stick.currY - stick.originY;
      const maxR = 42;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(maxR, dist);
      const kx = dist > 0.001 ? (dx / dist) * clamped : 0;
      const ky = dist > 0.001 ? (dy / dist) * clamped : 0;
      knob.style.transform = `translate(${kx}px, ${ky}px)`;
    }
  }

  _getKeyboardAngle(up, down, left, right) {
    let dx = 0;
    let dz = 0;
    if (this.keys.has(up)) dz -= 1;
    if (this.keys.has(down)) dz += 1;
    if (this.keys.has(left)) dx -= 1;
    if (this.keys.has(right)) dx += 1;
    if (dx === 0 && dz === 0) return null;
    return Math.atan2(dz, dx);
  }

  applyToSimulation(sim) {
    this.playerCount = sim.playerCount;
    if (sim.status !== 'playing') {
      this.resetTouches();
      return;
    }

    const w = window.innerWidth;
    const h = window.innerHeight;

    if (sim.playerCount === 1) {
      // 1P: Touch joystick > Keyboard > Mouse cursor
      if (this.touchSticks[0].active && this.touchSticks[0].angle !== null) {
        sim.setPlayerTargetAngle(0, this.touchSticks[0].angle);
        return;
      }

      const wasd = this._getKeyboardAngle('KeyW', 'KeyS', 'KeyA', 'KeyD');
      const arrows = this._getKeyboardAngle('ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight');
      const keyAngle = wasd !== null ? wasd : arrows;

      if (keyAngle !== null) {
        sim.setPlayerTargetAngle(0, keyAngle);
      } else if (this.mouseActive) {
        const dx = this.mouseX - w * 0.5;
        const dy = this.mouseY - h * 0.5;
        if (dx * dx + dy * dy > 100) {
          sim.setPlayerTargetAngle(0, Math.atan2(dy, dx));
        }
      }
    } else {
      // 2P Local Split-Screen:
      // Player 1 = Left-half touch joystick OR WASD
      if (this.touchSticks[0].active && this.touchSticks[0].angle !== null) {
        sim.setPlayerTargetAngle(0, this.touchSticks[0].angle);
      } else {
        const p1Angle = this._getKeyboardAngle('KeyW', 'KeyS', 'KeyA', 'KeyD');
        if (p1Angle !== null) {
          sim.setPlayerTargetAngle(0, p1Angle);
        }
      }

      // Player 2 = Right-half touch joystick OR Arrow Keys OR Mouse in right half
      if (this.touchSticks[1].active && this.touchSticks[1].angle !== null) {
        sim.setPlayerTargetAngle(1, this.touchSticks[1].angle);
      } else {
        const p2KeyAngle = this._getKeyboardAngle('ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight');
        if (p2KeyAngle !== null) {
          sim.setPlayerTargetAngle(1, p2KeyAngle);
        } else if (this.mouseActive && this.mouseX > w * 0.5 && performance.now() - this.lastMouseMoveTime < 3000) {
          const centerX = w * 0.75;
          const centerY = h * 0.5;
          const dx = this.mouseX - centerX;
          const dy = this.mouseY - centerY;
          if (dx * dx + dy * dy > 100) {
            sim.setPlayerTargetAngle(1, Math.atan2(dy, dx));
          }
        }
      }
    }
  }
}
