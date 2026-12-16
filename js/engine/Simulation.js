// Pure 2D Simulation Engine for Pretty Worms

import { getLevel } from '../config/levels.js';
import { WORM_SKINS, BOT_NAMES, getSkinById } from '../config/skins.js';
import { SpatialGrid } from './SpatialGrid.js';
import { Worm, INITIAL_LENGTH } from './Worm.js';
import { updateBotAI, BOT_PERSONALITIES } from './BotAI.js';

export const PLAYER_RESPAWN_DELAY = 2.5;
export const POWER_MAGNET_RADIUS = 7.0;

export class Simulation {
  constructor(options = {}) {
    this.level = getLevel(options.levelNumber || 1);
    this.playerCount = options.playerCount === 2 ? 2 : 1;
    this.playerSkins = [
      getSkinById(options.p1SkinId || WORM_SKINS[0].id),
      getSkinById(options.p2SkinId || WORM_SKINS[1].id),
    ];

    this.status = 'playing'; // 'playing' | 'queen_clash' | 'game_over'
    this.elapsed = 0;
    this.timeRemaining = this.level.durationSeconds;

    this.worms = [];
    this.players = [];
    this.items = [];
    this.itemGrid = new SpatialGrid(8);

    this._nextWormId = 1;
    this._nextItemId = 1;
    this._botNameCursor = Math.floor(Math.random() * BOT_NAMES.length);
    this._powerSpawnCooldown = 3.0;
    this._events = [];

    this._initArena();
  }

  _emit(type, payload = {}) {
    this._events.push({ type, ...payload });
  }

  consumeEvents() {
    const out = this._events;
    this._events = [];
    return out;
  }

  _initArena() {
    // Spawn human player(s)
    if (this.playerCount === 1) {
      const p1 = this._createWorm({
        name: 'You',
        skin: this.playerSkins[0],
        x: 0,
        z: 0,
        angle: -Math.PI / 2,
        isPlayer: true,
        playerIndex: 0,
      });
      this.players.push(p1);
    } else {
      const p1 = this._createWorm({
        name: 'Player 1',
        skin: this.playerSkins[0],
        x: -7,
        z: 0,
        angle: -Math.PI / 2,
        isPlayer: true,
        playerIndex: 0,
      });
      const p2 = this._createWorm({
        name: 'Player 2',
        skin: this.playerSkins[1],
        x: 7,
        z: 0,
        angle: -Math.PI / 2,
        isPlayer: true,
        playerIndex: 1,
      });
      this.players.push(p1, p2);
    }

    // Backfill bots to guarantee at least level.minWorms
    this.ensureMinimumWorms();

    // Populate initial standard flowers & eggs
    for (let i = 0; i < this.level.maxFood; i++) {
      this._spawnStandardFood();
    }

    // Populate initial power-ups
    const initialPowerUps = Math.max(2, Math.floor(this.level.maxPowerUps * 0.7));
    for (let i = 0; i < initialPowerUps; i++) {
      this._spawnPowerUp();
    }

    this._rebuildItemGrid();
  }

  _createWorm(opts) {
    const worm = new Worm({
      id: this._nextWormId++,
      ...opts,
    });
    this.worms.push(worm);
    this._emit('wormSpawned', { worm });
    return worm;
  }

  _findSafeSpawnPoint(minPlayerDist = 14) {
    const maxR = this.level.arenaRadius - 6;
    for (let attempt = 0; attempt < 40; attempt++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.sqrt(Math.random()) * maxR;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;

      // Avoid obstacles
      let blocked = false;
      for (let i = 0; i < this.level.obstacles.length; i++) {
        const obs = this.level.obstacles[i];
        const minGap = obs.radius + 3.2;
        if ((x - obs.x) ** 2 + (z - obs.z) ** 2 < minGap * minGap) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;

      // Avoid spawning right on top of living players
      for (let i = 0; i < this.players.length; i++) {
        const p = this.players[i];
        if (!p.alive) continue;
        if ((x - p.x) ** 2 + (z - p.z) ** 2 < minPlayerDist * minPlayerDist) {
          blocked = true;
          break;
        }
      }
      if (!blocked) return { x, z };
    }
    return { x: (Math.random() - 0.5) * maxR, z: (Math.random() - 0.5) * maxR };
  }

  spawnBot() {
    const pos = this._findSafeSpawnPoint(22);
    const skin = WORM_SKINS[Math.floor(Math.random() * WORM_SKINS.length)];
    const name = BOT_NAMES[this._botNameCursor++ % BOT_NAMES.length];
    const personality = BOT_PERSONALITIES[Math.floor(Math.random() * BOT_PERSONALITIES.length)];
    return this._createWorm({
      name,
      skin,
      x: pos.x,
      z: pos.z,
      angle: Math.random() * Math.PI * 2,
      isPlayer: false,
      playerIndex: -1,
      personality,
    });
  }

  getLivingWorms() {
    return this.worms.filter((w) => w.alive);
  }

  ensureMinimumWorms() {
    let livingCount = 0;
    for (let i = 0; i < this.worms.length; i++) {
      if (this.worms[i].alive) livingCount++;
    }
    while (livingCount < this.level.minWorms) {
      this.spawnBot();
      livingCount++;
    }
  }

  _spawnItem(type, x, z, extra = {}) {
    const item = {
      id: this._nextItemId++,
      type, // 'flower' | 'egg' | 'burst' | 'speed' | 'power'
      x,
      z,
      active: true,
      phase: Math.random() * Math.PI * 2,
      color: extra.color || null,
      petalColor: extra.petalColor || null,
      ttl: extra.ttl || null,
    };
    this.items.push(item);
    return item;
  }

  _spawnStandardFood() {
    const pos = this._findSafeSpawnPoint(3);
    const isEgg = Math.random() < 0.36;
    if (isEgg) {
      const eggColors = ['#fff5d6', '#ffd6e8', '#d6f5ff', '#e0ffd6', '#ede0ff'];
      return this._spawnItem('egg', pos.x, pos.z, {
        color: eggColors[Math.floor(Math.random() * eggColors.length)],
      });
    } else {
      const flowerColors = ['#ff7eb3', '#ffd166', '#ff9f68', '#a78bfa', '#38bdf8', '#ff6b6b'];
      return this._spawnItem('flower', pos.x, pos.z, {
        petalColor: flowerColors[Math.floor(Math.random() * flowerColors.length)],
      });
    }
  }

  _spawnPowerUp() {
    const pos = this._findSafeSpawnPoint(6);
    const type = Math.random() < 0.52 ? 'speed' : 'power';
    return this._spawnItem(type, pos.x, pos.z);
  }

  _rebuildItemGrid() {
    this.itemGrid.clear();
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      if (item.active) {
        this.itemGrid.insert(item, item.x, item.z);
      }
    }
  }

  setPlayerTargetAngle(playerIndex, angle) {
    const p = this.players[playerIndex];
    if (p && p.alive && Number.isFinite(angle)) {
      p.targetAngle = angle;
    }
  }

  step(dt) {
    if (this.status !== 'playing') return;

    const clampedDt = Math.min(0.05, Math.max(0, dt));
    this.elapsed += clampedDt;
    this.timeRemaining = Math.max(0, this.timeRemaining - clampedDt);

    // Handle 2P player respawn countdowns
    if (this.playerCount === 2) {
      for (let i = 0; i < this.players.length; i++) {
        const p = this.players[i];
        if (!p.alive && p.respawnTimer > 0) {
          p.respawnTimer -= clampedDt;
          if (p.respawnTimer <= 0) {
            const pos = this._findSafeSpawnPoint(12);
            p.resetAt(pos.x, pos.z);
            this._emit('playerRespawned', { worm: p });
          }
        }
      }
    }

    // Update bot AI decisions
    for (let i = 0; i < this.worms.length; i++) {
      const w = this.worms[i];
      if (w.alive && !w.isPlayer) {
        updateBotAI(w, this, clampedDt);
      }
    }

    // Advance worm physics (bots are gently slower on early levels, ramping up with difficulty)
    const botSpeedFactor = 0.78 + this.level.botDifficulty * 0.24;
    for (let i = 0; i < this.worms.length; i++) {
      const w = this.worms[i];
      if (w.alive) {
        w.update(clampedDt, this.level.arenaRadius, this.level.obstacles, botSpeedFactor);
      }
    }

    // Rebuild spatial grid for items & process pickups / magnet pull
    this._rebuildItemGrid();
    this._processItemPickups(clampedDt);

    // Process worm-to-worm clashes
    this._processClashes();

    // Clean up consumed / expired items and dead bots
    this._cleanupAndReplenish(clampedDt);

    // Guarantee minimum number of active worms at all times
    this.ensureMinimumWorms();

    // Check round timer -> Queen Clash pass/fail showdown
    if (this.status === 'playing' && this.timeRemaining <= 0) {
      this._triggerQueenClash();
    }
  }

  _processItemPickups(dt) {
    for (let i = 0; i < this.worms.length; i++) {
      const w = this.worms[i];
      if (!w.alive) continue;

      const pickupRadius = w.getHeadRadius() + 0.95;
      const queryRadius = w.powerTimer > 0 ? POWER_MAGNET_RADIUS : pickupRadius + 0.5;
      const nearby = this.itemGrid.query(w.x, w.z, queryRadius);

      for (let j = 0; j < nearby.length; j++) {
        const item = nearby[j];
        if (!item.active) continue;

        const dx = w.x - item.x;
        const dz = w.z - item.z;
        const distSq = dx * dx + dz * dz;

        // Gentle magnet pull toward head when Power Surge is active
        if (w.powerTimer > 0 && distSq < POWER_MAGNET_RADIUS * POWER_MAGNET_RADIUS && distSq > pickupRadius * pickupRadius) {
          const dist = Math.sqrt(distSq) || 0.001;
          const pull = 12 * dt;
          item.x += (dx / dist) * pull;
          item.z += (dz / dist) * pull;
        }

        if (distSq <= pickupRadius * pickupRadius) {
          item.active = false;
          this._applyItemEffect(w, item);
        }
      }
    }
  }

  _applyItemEffect(worm, item) {
    if (item.type === 'flower') {
      worm.grow(1);
      worm.score += 10;
    } else if (item.type === 'egg') {
      worm.grow(1);
      worm.score += 15;
    } else if (item.type === 'burst') {
      worm.grow(1);
      worm.score += 20;
    } else if (item.type === 'speed') {
      worm.activateSpeedBoost();
      worm.score += 25;
    } else if (item.type === 'power') {
      worm.activatePowerSurge();
      worm.score += 30;
    }

    this._emit('itemPicked', {
      worm,
      itemType: item.type,
      x: item.x,
      z: item.z,
      color: item.color || item.petalColor,
    });
  }

  _processClashes() {
    const living = this.getLivingWorms();
    const count = living.length;

    for (let i = 0; i < count; i++) {
      const a = living[i];
      if (!a.alive || a.spawnShieldTimer > 0 || a.clashCooldown > 0) continue;

      const aHeadR = a.getHeadRadius();

      for (let j = i + 1; j < count; j++) {
        const b = living[j];
        if (!b.alive || b.spawnShieldTimer > 0 || b.clashCooldown > 0) continue;

        const bHeadR = b.getHeadRadius();
        let collided = false;
        let hitX = (a.x + b.x) * 0.5;
        let hitZ = (a.z + b.z) * 0.5;

        // 1. Head-to-head check
        const hdx = a.x - b.x;
        const hdz = a.z - b.z;
        const headTouch = (aHeadR + bHeadR) * 0.92;
        if (hdx * hdx + hdz * hdz <= headTouch * headTouch) {
          collided = true;
        }

        // 2. A's head into B's body
        if (!collided) {
          for (let s = 1; s < b.segments.length; s++) {
            const seg = b.segments[s];
            const r = aHeadR + b.getSegmentRadius(s) * 0.85;
            const dx = a.x - seg.x;
            const dz = a.z - seg.z;
            if (dx * dx + dz * dz <= r * r) {
              collided = true;
              hitX = a.x;
              hitZ = a.z;
              break;
            }
          }
        }

        // 3. B's head into A's body
        if (!collided) {
          for (let s = 1; s < a.segments.length; s++) {
            const seg = a.segments[s];
            const r = bHeadR + a.getSegmentRadius(s) * 0.85;
            const dx = b.x - seg.x;
            const dz = b.z - seg.z;
            if (dx * dx + dz * dz <= r * r) {
              collided = true;
              hitX = b.x;
              hitZ = b.z;
              break;
            }
          }
        }

        if (!collided) continue;

        const powerA = a.getEffectivePower();
        const powerB = b.getEffectivePower();

        if (powerA > powerB) {
          this._breakWorm(b, a, hitX, hitZ);
        } else if (powerB > powerA) {
          this._breakWorm(a, b, hitX, hitZ);
          break; // 'a' is now dead
        } else {
          // Equal effective power: lively bounce apart
          const dx = a.x - b.x;
          const dz = a.z - b.z;
          const d = Math.hypot(dx, dz) || 1;
          const nx = dx / d;
          const nz = dz / d;
          a.applyKnockback(nx * 16, nz * 16);
          b.applyKnockback(-nx * 16, -nz * 16);
          this._emit('clashBounce', { x: hitX, z: hitZ, wormA: a, wormB: b });
        }
      }
    }
  }

  _breakWorm(victim, winner, hitX, hitZ) {
    if (!victim.alive) return;
    victim.alive = false;

    if (winner) {
      winner.breaks += 1;
      winner.score += 50 + victim.length * 5;
    }

    // Burst into distinct colored luminous burst spheres (NOT standard eggs!)
    const dropStep = victim.segments.length > 20 ? 2 : 1;
    const maxDrops = 16;
    let dropped = 0;
    for (let i = 0; i < victim.segments.length && dropped < maxDrops; i += dropStep) {
      const seg = victim.segments[i];
      const jitterX = (Math.random() - 0.5) * 1.1;
      const jitterZ = (Math.random() - 0.5) * 1.1;
      this._spawnItem('burst', seg.x + jitterX, seg.z + jitterZ, {
        color: victim.skin.burstColor,
        ttl: 22,
      });
      dropped++;
    }

    this._emit('wormBroken', {
      victim,
      winner,
      x: hitX,
      z: hitZ,
    });

    if (victim.isPlayer) {
      if (this.playerCount === 1) {
        this.status = 'game_over';
        this._emit('gameOver', {
          player: victim,
          killer: winner,
          level: this.level,
        });
      } else {
        // 2P mode: automatic respawn at length 5 after short cooldown
        victim.respawnTimer = PLAYER_RESPAWN_DELAY;
        this._emit('playerDown2P', {
          player: victim,
          respawnDelay: PLAYER_RESPAWN_DELAY,
        });
      }
    }
  }

  _cleanupAndReplenish(dt) {
    // Filter items and decrement burst TTL
    let standardFoodCount = 0;
    let powerUpCount = 0;
    const nextItems = [];

    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      if (!item.active) continue;
      if (item.ttl !== null) {
        item.ttl -= dt;
        if (item.ttl <= 0) continue;
      }
      nextItems.push(item);
      if (item.type === 'flower' || item.type === 'egg') standardFoodCount++;
      else if (item.type === 'speed' || item.type === 'power') powerUpCount++;
    }
    this.items = nextItems;

    // Remove dead bots (keep human players for HUD/respawn)
    this.worms = this.worms.filter((w) => w.alive || w.isPlayer);

    // Replenish standard flowers & eggs
    let spawned = 0;
    while (standardFoodCount < this.level.maxFood && spawned < 4) {
      this._spawnStandardFood();
      standardFoodCount++;
      spawned++;
    }

    // Replenish speed / power crystals periodically
    this._powerSpawnCooldown -= dt;
    if (powerUpCount < this.level.maxPowerUps && this._powerSpawnCooldown <= 0) {
      this._spawnPowerUp();
      this._powerSpawnCooldown = 4.0 + Math.random() * 3.0;
    }
  }

  _triggerQueenClash() {
    this.status = 'queen_clash';
    const queenLength = this.level.queenLength;

    let bestPlayer = this.players[0];
    for (let i = 1; i < this.players.length; i++) {
      const p = this.players[i];
      const pLen = p.alive ? p.length : 0;
      const bestLen = bestPlayer.alive ? bestPlayer.length : 0;
      if (pLen > bestLen) bestPlayer = p;
    }

    const bestLength = bestPlayer.alive ? bestPlayer.length : INITIAL_LENGTH;
    const passed = bestLength >= queenLength;

    this._emit('queenClash', {
      passed,
      level: this.level,
      queenLength,
      bestPlayer,
      bestLength,
      players: this.players.map((p) => ({
        name: p.name,
        length: p.alive ? p.length : INITIAL_LENGTH,
        maxLength: p.maxLength,
        score: p.score,
        breaks: p.breaks,
        skin: p.skin,
      })),
    });
  }

  getLeaderboard(limit = 5) {
    return this.getLivingWorms()
      .sort((a, b) => b.length - a.length || b.score - a.score)
      .slice(0, limit);
  }
}
