// HUDManager — Main Menu, 50-Level Chapter Selector, Live HUD, Minimap, and Queen Clash Showdown

import { BIOMES, LEVELS, TOTAL_LEVELS } from '../config/levels.js';
import { WORM_SKINS } from '../config/skins.js';

export class HUDManager {
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.selectedBiomeIndex = 0;
    this.selectedLevelNumber = 1;
    this.selectedPlayerCount = 1;
    this.p1SkinId = WORM_SKINS[0].id;
    this.p2SkinId = WORM_SKINS[1].id;

    this._cacheElements();
    this._bindEvents();
    this._buildSkinPickers();
    this._buildBiomeTabs();
  }

  _cacheElements() {
    this.elMenu = document.getElementById('screen-menu');
    this.elHud = document.getElementById('hud-overlay');
    this.elSplitDivider = document.getElementById('split-divider');
    this.elPauseModal = document.getElementById('modal-pause');
    this.elGameOverModal = document.getElementById('modal-gameover');
    this.elQueenModal = document.getElementById('modal-queen');

    this.elBiomeTabs = document.getElementById('biome-tabs');
    this.elLevelGrid = document.getElementById('level-grid');
    this.elP1Skins = document.getElementById('p1-skins');
    this.elP2Skins = document.getElementById('p2-skins');
    this.elP2SkinRow = document.getElementById('p2-skin-row');

    this.elMode1P = document.getElementById('btn-mode-1p');
    this.elMode2P = document.getElementById('btn-mode-2p');
    this.elPlayBtn = document.getElementById('btn-play');

    // HUD elements
    this.elHudLevelName = document.getElementById('hud-level-name');
    this.elHudTimer = document.getElementById('hud-timer');
    this.elHudQueenTarget = document.getElementById('hud-queen-target');
    this.elHudQueenBar = document.getElementById('hud-queen-bar');
    this.elHudWormsCount = document.getElementById('hud-worms-count');

    this.elP1Card = document.getElementById('hud-p1-card');
    this.elP1Length = document.getElementById('hud-p1-length');
    this.elP1Score = document.getElementById('hud-p1-score');
    this.elP1Buffs = document.getElementById('hud-p1-buffs');

    this.elP2Card = document.getElementById('hud-p2-card');
    this.elP2Length = document.getElementById('hud-p2-length');
    this.elP2Score = document.getElementById('hud-p2-score');
    this.elP2Buffs = document.getElementById('hud-p2-buffs');

    this.elLeaderboard = document.getElementById('hud-leaderboard');
    this.elMinimap = document.getElementById('hud-minimap');
    this.minimapCtx = this.elMinimap.getContext('2d');
    this.elToasts = document.getElementById('hud-toasts');

    this.elBtnMute = document.getElementById('btn-mute');
    this.elBtnPause = document.getElementById('btn-pause');

    // Game Over
    this.elGoSubtitle = document.getElementById('go-subtitle');
    this.elGoStats = document.getElementById('go-stats');

    // Queen Clash Modal
    this.elQueenTitle = document.getElementById('queen-title');
    this.elQueenStage = document.getElementById('queen-stage');
    this.elQueenPlayerName = document.getElementById('queen-player-name');
    this.elQueenPlayerLen = document.getElementById('queen-player-len');
    this.elQueenBossName = document.getElementById('queen-boss-name');
    this.elQueenBossLen = document.getElementById('queen-boss-len');
    this.elQueenPlayerWorm = document.getElementById('queen-player-worm');
    this.elQueenBossWorm = document.getElementById('queen-boss-worm');
    this.elQueenResultBanner = document.getElementById('queen-result-banner');
    this.elQueenStats = document.getElementById('queen-stats');
    this.elBtnNextLevel = document.getElementById('btn-queen-next');
  }

  _bindEvents() {
    this.elMode1P.addEventListener('click', () => this.setPlayerCount(1));
    this.elMode2P.addEventListener('click', () => this.setPlayerCount(2));

    this.elPlayBtn.addEventListener('click', () => {
      this.callbacks.onStartLevel({
        levelNumber: this.selectedLevelNumber,
        playerCount: this.selectedPlayerCount,
        p1SkinId: this.p1SkinId,
        p2SkinId: this.p2SkinId,
      });
    });

    this.elBtnMute.addEventListener('click', () => this.callbacks.onToggleMute());
    this.elBtnPause.addEventListener('click', () => this.callbacks.onTogglePause());

    document.getElementById('btn-resume').addEventListener('click', () => this.callbacks.onTogglePause());
    document.getElementById('btn-pause-restart').addEventListener('click', () => this.callbacks.onRestartLevel());
    document.getElementById('btn-pause-menu').addEventListener('click', () => this.callbacks.onReturnMenu());

    document.getElementById('btn-go-retry').addEventListener('click', () => this.callbacks.onRestartLevel());
    document.getElementById('btn-go-menu').addEventListener('click', () => this.callbacks.onReturnMenu());

    document.getElementById('btn-queen-retry').addEventListener('click', () => this.callbacks.onRestartLevel());
    document.getElementById('btn-queen-menu').addEventListener('click', () => this.callbacks.onReturnMenu());
    this.elBtnNextLevel.addEventListener('click', () => this.callbacks.onNextLevel());
  }

  setPlayerCount(count) {
    this.selectedPlayerCount = count === 2 ? 2 : 1;
    this.elMode1P.classList.toggle('active', this.selectedPlayerCount === 1);
    this.elMode2P.classList.toggle('active', this.selectedPlayerCount === 2);
    this.elP2SkinRow.classList.toggle('hidden', this.selectedPlayerCount !== 2);
  }

  _buildSkinPickers() {
    const renderPicker = (container, selectedId, onSelect) => {
      container.innerHTML = '';
      for (const skin of WORM_SKINS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'skin-swatch' + (skin.id === selectedId ? ' selected' : '');
        btn.title = skin.name;
        btn.style.background = `linear-gradient(135deg, ${skin.colors[0]}, ${skin.colors[1]}, ${skin.colors[2]})`;
        btn.addEventListener('click', () => {
          onSelect(skin.id);
          renderPicker(container, skin.id, onSelect);
        });
        container.appendChild(btn);
      }
    };

    renderPicker(this.elP1Skins, this.p1SkinId, (id) => {
      this.p1SkinId = id;
    });
    renderPicker(this.elP2Skins, this.p2SkinId, (id) => {
      this.p2SkinId = id;
    });
  }

  _buildBiomeTabs() {
    this.elBiomeTabs.innerHTML = '';
    BIOMES.forEach((biome, idx) => {
      const startLv = idx * 5 + 1;
      const endLv = startLv + 4;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'biome-tab' + (idx === this.selectedBiomeIndex ? ' active' : '');
      btn.innerHTML = `<span class="biome-dot" style="background:${biome.groundColor}"></span>${startLv}-${endLv}`;
      btn.title = `${biome.name} (Levels ${startLv}–${endLv})`;
      btn.addEventListener('click', () => {
        this.selectedBiomeIndex = idx;
        this._updateBiomeTabsActive();
        this.refreshLevelGrid(this._lastProgress);
      });
      this.elBiomeTabs.appendChild(btn);
    });
  }

  _updateBiomeTabsActive() {
    const tabs = this.elBiomeTabs.querySelectorAll('.biome-tab');
    tabs.forEach((t, idx) => t.classList.toggle('active', idx === this.selectedBiomeIndex));
  }

  refreshLevelGrid(progress) {
    this._lastProgress = progress || { unlockedLevel: 1, bestLengths: {} };
    const { unlockedLevel, bestLengths } = this._lastProgress;
    const biome = BIOMES[this.selectedBiomeIndex];
    const startIdx = this.selectedBiomeIndex * 5;

    this.elLevelGrid.innerHTML = '';

    const biomeHeader = document.createElement('div');
    biomeHeader.className = 'biome-header';
    biomeHeader.innerHTML = `
      <span class="biome-title">${biome.name}</span>
      <span class="biome-queen-tag">👑 ${biome.queenTitle}</span>
    `;
    this.elLevelGrid.appendChild(biomeHeader);

    const cardsWrap = document.createElement('div');
    cardsWrap.className = 'level-cards-row';

    for (let i = startIdx; i < startIdx + 5; i++) {
      const lv = LEVELS[i];
      const unlocked = lv.number <= unlockedLevel;
      const best = bestLengths[lv.number] || 0;
      const cleared = best >= lv.queenLength;

      const card = document.createElement('button');
      card.type = 'button';
      card.className =
        'level-card' +
        (lv.number === this.selectedLevelNumber ? ' selected' : '') +
        (unlocked ? '' : ' locked') +
        (cleared ? ' cleared' : '');
      card.disabled = !unlocked;

      card.innerHTML = `
        <div class="lv-num">Lv ${lv.number} ${cleared ? '✓' : unlocked ? '' : '🔒'}</div>
        <div class="lv-meta">👑 ${lv.queenLength} · ⏱ ${lv.durationSeconds}s</div>
        <div class="lv-best">${best > 0 ? `Best: ${best}` : `Bots: ${lv.minWorms}+`}</div>
      `;

      card.addEventListener('click', () => {
        if (!unlocked) return;
        this.selectedLevelNumber = lv.number;
        this.refreshLevelGrid(this._lastProgress);
      });

      cardsWrap.appendChild(card);
    }

    this.elLevelGrid.appendChild(cardsWrap);
  }

  selectLevel(levelNumber, progress) {
    this.selectedLevelNumber = Math.max(1, Math.min(TOTAL_LEVELS, levelNumber));
    this.selectedBiomeIndex = Math.floor((this.selectedLevelNumber - 1) / 5);
    this._updateBiomeTabsActive();
    this.refreshLevelGrid(progress);
  }

  showMenu(progress) {
    this.elMenu.classList.remove('hidden');
    this.elHud.classList.add('hidden');
    this.elSplitDivider.classList.add('hidden');
    this.elPauseModal.classList.add('hidden');
    this.elGameOverModal.classList.add('hidden');
    this.elQueenModal.classList.add('hidden');
    this.refreshLevelGrid(progress);
  }

  showGameplay(playerCount) {
    this.elMenu.classList.add('hidden');
    this.elHud.classList.remove('hidden');
    this.elPauseModal.classList.add('hidden');
    this.elGameOverModal.classList.add('hidden');
    this.elQueenModal.classList.add('hidden');
    this.elSplitDivider.classList.toggle('hidden', playerCount !== 2);
    this.elP2Card.classList.toggle('hidden', playerCount !== 2);
  }

  setPaused(paused) {
    this.elPauseModal.classList.toggle('hidden', !paused);
  }

  setMuted(muted) {
    this.elBtnMute.textContent = muted ? '🔇' : '🔊';
  }

  showToast(text, tone = 'info') {
    const el = document.createElement('div');
    el.className = `toast toast-${tone}`;
    el.textContent = text;
    this.elToasts.appendChild(el);
    setTimeout(() => {
      el.classList.add('fade-out');
      setTimeout(() => el.remove(), 350);
    }, 1700);
  }

  updateHUD(sim) {
    const lv = sim.level;
    this.elHudLevelName.textContent = `Lv ${lv.number} · ${lv.name}`;

    const secs = Math.ceil(sim.timeRemaining);
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    this.elHudTimer.textContent = `${mins}:${rem.toString().padStart(2, '0')}`;
    this.elHudTimer.classList.toggle('urgent', secs <= 10);

    const p1 = sim.players[0];
    const p2 = sim.players[1];

    const bestLen = Math.max(
      p1 && p1.alive ? p1.length : 0,
      p2 && p2.alive ? p2.length : 0
    );
    const pct = Math.min(100, Math.round((bestLen / lv.queenLength) * 100));
    this.elHudQueenTarget.textContent = `👑 Queen: ${bestLen} / ${lv.queenLength}`;
    this.elHudQueenBar.style.width = `${pct}%`;
    this.elHudQueenBar.classList.toggle('ready', bestLen >= lv.queenLength);

    this.elHudWormsCount.textContent = `Worms: ${sim.getLivingWorms().length}`;

    // P1 card
    if (p1) {
      this.elP1Length.textContent = p1.alive ? `Len ${p1.length}` : `Respawn ${Math.ceil(p1.respawnTimer)}s`;
      this.elP1Score.textContent = `Score ${p1.score} · Breaks ${p1.breaks}`;
      this.elP1Buffs.innerHTML = this._renderBuffBadges(p1);
    }

    // P2 card
    if (p2) {
      this.elP2Length.textContent = p2.alive ? `Len ${p2.length}` : `Respawn ${Math.ceil(p2.respawnTimer)}s`;
      this.elP2Score.textContent = `Score ${p2.score} · Breaks ${p2.breaks}`;
      this.elP2Buffs.innerHTML = this._renderBuffBadges(p2);
    }

    // Leaderboard
    const top = sim.getLeaderboard(5);
    this.elLeaderboard.innerHTML = top
      .map(
        (w, idx) => `
        <div class="lb-row ${w.isPlayer ? 'is-player' : ''}">
          <span class="lb-rank">${idx === 0 ? '👑' : idx + 1}</span>
          <span class="lb-dot" style="background:${w.skin.colors[0]}"></span>
          <span class="lb-name">${w.name}</span>
          <span class="lb-len">${w.length}</span>
        </div>`
      )
      .join('');

    this._renderMinimap(sim);
  }

  _renderBuffBadges(worm) {
    const parts = [];
    if (worm.speedTimer > 0) {
      parts.push(`<span class="buff-pill speed">⚡ SPEED ${worm.speedTimer.toFixed(1)}s</span>`);
    }
    if (worm.powerTimer > 0) {
      parts.push(`<span class="buff-pill power">💎 POWER 2× ${worm.powerTimer.toFixed(1)}s</span>`);
    }
    if (worm.spawnShieldTimer > 0 && worm.alive) {
      parts.push(`<span class="buff-pill shield">🛡 SHIELD</span>`);
    }
    return parts.join('');
  }

  _renderMinimap(sim) {
    const ctx = this.minimapCtx;
    const size = this.elMinimap.width;
    const half = size / 2;
    const radius = half - 6;
    const scale = radius / sim.level.arenaRadius;

    ctx.clearRect(0, 0, size, size);

    // Arena circle
    ctx.fillStyle = 'rgba(18, 22, 38, 0.72)';
    ctx.beginPath();
    ctx.arc(half, half, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Obstacles
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    for (const obs of sim.level.obstacles) {
      ctx.beginPath();
      ctx.arc(half + obs.x * scale, half + obs.z * scale, Math.max(2, obs.radius * scale), 0, Math.PI * 2);
      ctx.fill();
    }

    // Power-ups
    for (const item of sim.items) {
      if (!item.active) continue;
      if (item.type === 'speed' || item.type === 'power') {
        ctx.fillStyle = item.type === 'speed' ? '#fde047' : '#e879f9';
        ctx.beginPath();
        ctx.arc(half + item.x * scale, half + item.z * scale, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Worms (bots as small dots, players as bright ringed dots)
    for (const w of sim.worms) {
      if (!w.alive) continue;
      const mx = half + w.x * scale;
      const my = half + w.z * scale;
      if (w.isPlayer) {
        ctx.fillStyle = w.playerIndex === 0 ? '#38bdf8' : '#4ade80';
        ctx.beginPath();
        ctx.arc(mx, my, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else {
        ctx.fillStyle = w.skin.colors[0];
        ctx.beginPath();
        ctx.arc(mx, my, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  showGameOver({ player, killer, level }) {
    this.elGameOverModal.classList.remove('hidden');
    this.elGoSubtitle.textContent = killer
      ? `You clashed into ${killer.name} (Length ${killer.length})!`
      : 'Your worm was broken!';
    this.elGoStats.innerHTML = `
      <div class="stat-box"><span>Level</span><strong>${level.number} · ${level.name}</strong></div>
      <div class="stat-box"><span>Final Length</span><strong>${player.length} / 👑 ${level.queenLength}</strong></div>
      <div class="stat-box"><span>Score</span><strong>${player.score}</strong></div>
      <div class="stat-box"><span>Clash Breaks</span><strong>${player.breaks}</strong></div>
    `;
  }

  showQueenClash({ passed, level, queenLength, bestPlayer, bestLength, players }) {
    this.elQueenModal.classList.remove('hidden');
    this.elQueenTitle.textContent = `Level ${level.number} — Queen Clash!`;
    this.elQueenPlayerName.textContent = bestPlayer.name;
    this.elQueenPlayerLen.textContent = `Length ${bestLength}`;
    this.elQueenBossName.textContent = `👑 ${level.biome.queenTitle}`;
    this.elQueenBossLen.textContent = `Length ${queenLength}`;

    // Build stylized segmented worm graphics for the showdown bar
    const buildSegmentsHTML = (colors, count) => {
      const segs = Math.min(8, Math.max(4, Math.round(count / 5)));
      let html = '';
      for (let i = 0; i < segs; i++) {
        const c = colors[i % colors.length];
        html += `<span class="q-seg" style="background:${c}"></span>`;
      }
      return html;
    };

    this.elQueenPlayerWorm.innerHTML = buildSegmentsHTML(bestPlayer.skin.colors, bestLength);
    this.elQueenBossWorm.innerHTML = buildSegmentsHTML(level.biome.queenColors, queenLength);

    // Reset animation state
    this.elQueenStage.classList.remove('clash-win', 'clash-lose');
    this.elQueenResultBanner.className = 'queen-result pending';
    this.elQueenResultBanner.textContent = 'Clashing with the Level Queen...';
    this.elBtnNextLevel.classList.add('hidden');

    // Trigger dramatic clash resolution after charge
    setTimeout(() => {
      this.elQueenStage.classList.add(passed ? 'clash-win' : 'clash-lose');
      this.elQueenResultBanner.className = `queen-result ${passed ? 'win' : 'lose'}`;
      this.elQueenResultBanner.textContent = passed
        ? level.number === TOTAL_LEVELS
          ? '🏆 ALL 50 LEVELS CONQUERED! YOU ARE THE GRAND WORM!'
          : `🎉 VICTORY! You broke ${level.biome.queenTitle} and unlocked Level ${level.number + 1}!`
        : `💥 DEFEATED! You needed Length ${queenLength} to break ${level.biome.queenTitle}.`;

      if (passed && level.number < TOTAL_LEVELS) {
        this.elBtnNextLevel.classList.remove('hidden');
      }
    }, 950);

    // Player stats summary
    this.elQueenStats.innerHTML = players
      .map(
        (p) => `
        <div class="stat-box">
          <span>${p.name}</span>
          <strong>Len ${p.length} · Score ${p.score} · Breaks ${p.breaks}</strong>
        </div>`
      )
      .join('');
  }
}
