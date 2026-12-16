// Pretty Worms — Main Application Bootstrap, Game Loop & LocalStorage Persistence

import { TOTAL_LEVELS } from './config/levels.js';
import { Simulation } from './engine/Simulation.js';
import { SceneManager } from './render/SceneManager.js';
import { WormRenderer } from './render/WormRenderer.js';
import { ItemRenderer } from './render/ItemRenderer.js';
import { EffectsManager } from './render/EffectsManager.js';
import { InputManager } from './input/InputManager.js';
import { SoundManager } from './audio/SoundManager.js';
import { HUDManager } from './ui/HUDManager.js';

const STORAGE_KEY = 'pretty_worms_progress_v1';

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        unlockedLevel: Math.max(1, Math.min(TOTAL_LEVELS, Number(parsed.unlockedLevel) || 1)),
        bestLengths: parsed.bestLengths || {},
        muted: !!parsed.muted,
      };
    }
  } catch {
    // ignore storage errors
  }
  return { unlockedLevel: 1, bestLengths: {}, muted: false };
}

function saveProgress(progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage errors
  }
}

class PrettyWormsApp {
  constructor() {
    this.progress = loadProgress();
    this.canvasContainer = document.getElementById('canvas-container');

    this.sceneManager = new SceneManager(this.canvasContainer);
    this.wormRenderer = new WormRenderer(this.sceneManager.scene);
    this.itemRenderer = new ItemRenderer(this.sceneManager.scene);
    this.effectsManager = new EffectsManager(this.sceneManager.scene);
    this.inputManager = new InputManager(this.sceneManager.renderer.domElement);
    this.soundManager = new SoundManager();
    this.soundManager.setMuted(this.progress.muted);

    this.sim = null;
    this.paused = false;
    this.lastRunOptions = null;
    this.lastTickSecond = -1;
    this.sparkleAccum = 0;

    this.hud = new HUDManager({
      onStartLevel: (opts) => this.startLevel(opts),
      onRestartLevel: () => this.restartLevel(),
      onNextLevel: () => this.nextLevel(),
      onReturnMenu: () => this.returnToMenu(),
      onToggleMute: () => this.toggleMute(),
      onTogglePause: () => this.togglePause(),
    });

    this.hud.setMuted(this.progress.muted);
    this.hud.selectLevel(this.progress.unlockedLevel, this.progress);
    this.hud.showMenu(this.progress);

    // Build a lively background preview arena behind the main menu
    this._startMenuPreview();

    window.addEventListener('resize', () => this.sceneManager.resize());
    window.addEventListener('keydown', (e) => {
      if ((e.code === 'Escape' || e.code === 'KeyP') && this.sim && this.sim.status === 'playing' && !this.inMenuPreview) {
        this.togglePause();
      }
    });

    this.lastFrameTime = performance.now();
    requestAnimationFrame((t) => this._loop(t));
  }

  _startMenuPreview() {
    this.inMenuPreview = true;
    this.paused = false;
    this.wormRenderer.clear();
    this.itemRenderer.clear();
    this.effectsManager.clear();

    this.sim = new Simulation({
      levelNumber: this.hud.selectedLevelNumber || 1,
      playerCount: 1,
      p1SkinId: this.hud.p1SkinId,
    });
    // Let preview player wander like a bot while on the menu
    this.sim.players[0].isPlayer = false;
    this.sceneManager.buildArena(this.sim.level);
  }

  startLevel(opts) {
    this.inMenuPreview = false;
    this.paused = false;
    this.lastRunOptions = { ...opts };
    this.lastTickSecond = -1;

    this.wormRenderer.clear();
    this.itemRenderer.clear();
    this.effectsManager.clear();

    this.sim = new Simulation(opts);
    this.sceneManager.buildArena(this.sim.level);
    this.hud.showGameplay(this.sim.playerCount);
    this.hud.showToast(`Lv ${this.sim.level.number}: Reach Len ${this.sim.level.queenLength} before time ends!`, 'info');
  }

  restartLevel() {
    if (this.lastRunOptions) {
      this.startLevel(this.lastRunOptions);
    }
  }

  nextLevel() {
    if (!this.lastRunOptions) return;
    const nextNum = Math.min(TOTAL_LEVELS, this.lastRunOptions.levelNumber + 1);
    this.startLevel({ ...this.lastRunOptions, levelNumber: nextNum });
  }

  returnToMenu() {
    this.paused = false;
    this.hud.selectLevel(this.lastRunOptions ? this.lastRunOptions.levelNumber : this.progress.unlockedLevel, this.progress);
    this.hud.showMenu(this.progress);
    this._startMenuPreview();
  }

  toggleMute() {
    this.progress.muted = !this.progress.muted;
    this.soundManager.setMuted(this.progress.muted);
    this.hud.setMuted(this.progress.muted);
    saveProgress(this.progress);
  }

  togglePause() {
    if (!this.sim || this.sim.status !== 'playing' || this.inMenuPreview) return;
    this.paused = !this.paused;
    this.hud.setPaused(this.paused);
  }

  _handleSimEvents(events) {
    for (const ev of events) {
      if (ev.type === 'itemPicked') {
        const burstColor =
          ev.itemType === 'speed'
            ? '#fde047'
            : ev.itemType === 'power'
              ? '#e879f9'
              : ev.color || '#ffffff';
        this.effectsManager.spawnBurst(ev.x, ev.z, burstColor, ev.itemType === 'speed' || ev.itemType === 'power' ? 16 : 6, 7, 0.45);

        if (!this.inMenuPreview && ev.worm.isPlayer) {
          if (ev.itemType === 'speed') {
            this.soundManager.playPowerUp('speed');
            this.hud.showToast(`${ev.worm.name}: ⚡ SPEED BOOST!`, 'speed');
          } else if (ev.itemType === 'power') {
            this.soundManager.playPowerUp('power');
            this.hud.showToast(`${ev.worm.name}: 💎 POWER 2×!`, 'power');
          } else {
            this.soundManager.playEat(ev.itemType);
          }
        }
      } else if (ev.type === 'wormBroken') {
        this.effectsManager.spawnBurst(ev.x, ev.z, ev.victim.skin.burstColor, 24, 14, 0.75);
        if (!this.inMenuPreview) {
          if (ev.winner && ev.winner.isPlayer) {
            this.soundManager.playBreak(true);
            this.hud.showToast(`💥 ${ev.winner.name} broke ${ev.victim.name}!`, 'break');
          } else if (ev.victim.isPlayer) {
            this.soundManager.playBreak(false);
          }
        }
      } else if (ev.type === 'clashBounce') {
        this.effectsManager.spawnBurst(ev.x, ev.z, '#ffffff', 10, 9, 0.35);
        if (!this.inMenuPreview && (ev.wormA.isPlayer || ev.wormB.isPlayer)) {
          this.soundManager.playBounce();
        }
      } else if (ev.type === 'playerDown2P') {
        if (!this.inMenuPreview) {
          this.hud.showToast(`${ev.player.name} broken! Respawning in ${ev.respawnDelay.toFixed(1)}s...`, 'warn');
        }
      } else if (ev.type === 'playerRespawned') {
        if (!this.inMenuPreview) {
          this.hud.showToast(`${ev.worm.name} is back in the arena!`, 'info');
        }
      } else if (ev.type === 'gameOver') {
        if (!this.inMenuPreview) {
          this._recordBestLength(ev.level.number, ev.player.maxLength);
          this.hud.showGameOver(ev);
        }
      } else if (ev.type === 'queenClash') {
        if (!this.inMenuPreview) {
          this._recordBestLength(ev.level.number, ev.bestLength);
          if (ev.passed && ev.level.number >= this.progress.unlockedLevel && ev.level.number < TOTAL_LEVELS) {
            this.progress.unlockedLevel = ev.level.number + 1;
            saveProgress(this.progress);
          }
          this.hud.showQueenClash(ev);
          setTimeout(() => this.soundManager.playQueenResult(ev.passed), 950);
        }
      }
    }
  }

  _recordBestLength(levelNumber, length) {
    const prev = this.progress.bestLengths[levelNumber] || 0;
    if (length > prev) {
      this.progress.bestLengths[levelNumber] = length;
      saveProgress(this.progress);
    }
  }

  _loop(now) {
    requestAnimationFrame((t) => this._loop(t));

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    if (!this.sim) return;

    if (!this.paused) {
      if (!this.inMenuPreview) {
        this.inputManager.applyToSimulation(this.sim);
      } else {
        // Keep preview running endlessly
        this.sim.timeRemaining = this.sim.level.durationSeconds;
      }

      this.sim.step(dt);
      this._handleSimEvents(this.sim.consumeEvents());

      // Final 5-second countdown ticks
      if (!this.inMenuPreview && this.sim.status === 'playing' && this.sim.timeRemaining <= 5 && this.sim.timeRemaining > 0) {
        const sec = Math.ceil(this.sim.timeRemaining);
        if (sec !== this.lastTickSecond) {
          this.lastTickSecond = sec;
          this.soundManager.playTick();
        }
      }

      // Speed boost / Power surge sparkle trails
      this.sparkleAccum += dt;
      if (this.sparkleAccum > 0.08) {
        this.sparkleAccum = 0;
        for (const w of this.sim.worms) {
          if (!w.alive) continue;
          if (w.speedTimer > 0) {
            this.effectsManager.spawnSparkle(w.x, w.z, '#fde047');
          } else if (w.powerTimer > 0) {
            this.effectsManager.spawnSparkle(w.x, w.z, '#e879f9');
          }
        }
      }

      this.effectsManager.update(dt);
      this.wormRenderer.sync(this.sim.worms, this.sim.elapsed);
      this.itemRenderer.sync(this.sim.items, this.sim.elapsed);

      if (!this.inMenuPreview) {
        this.hud.updateHUD(this.sim);
      }
    }

    this.sceneManager.render(
      this.inMenuPreview ? 1 : this.sim.playerCount,
      this.sim.players,
      this.wormRenderer,
      dt
    );
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new PrettyWormsApp();
});
