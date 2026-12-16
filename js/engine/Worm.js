// Pure 2D Worm entity with smooth spine path history, growth, and buff timers

export const INITIAL_LENGTH = 5;
export const BASE_SPEED = 11.5;
export const SPEED_BOOST_MULTIPLIER = 1.6;
export const SPEED_BOOST_DURATION = 6.0;
export const POWER_SURGE_MULTIPLIER = 2.0;
export const POWER_SURGE_DURATION = 7.0;
export const SPAWN_SHIELD_DURATION = 2.0;
export const TURN_RATE = 5.4; // radians per second
export const SEGMENT_SPACING = 0.92;

export function normalizeAngle(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export class Worm {
  constructor({
    id,
    name,
    skin,
    x,
    z,
    angle = 0,
    isPlayer = false,
    playerIndex = -1,
    personality = 'balanced',
  }) {
    this.id = id;
    this.name = name;
    this.skin = skin;
    this.isPlayer = isPlayer;
    this.playerIndex = playerIndex;
    this.personality = personality;

    this.alive = true;
    this.respawnTimer = 0;

    this.length = INITIAL_LENGTH;
    this.score = 0;
    this.breaks = 0;
    this.maxLength = INITIAL_LENGTH;

    this.x = x;
    this.z = z;
    this.angle = angle;
    this.targetAngle = angle;

    this.speedTimer = 0;
    this.powerTimer = 0;
    this.spawnShieldTimer = SPAWN_SHIELD_DURATION;
    this.clashCooldown = 0;
    this.knockbackX = 0;
    this.knockbackZ = 0;

    // Spine history (ordered from head at index 0 to tail)
    this.segments = [];
    this._initSegments(x, z, angle);

    // Bot AI scratch state
    this.aiState = {
      wanderPhase: Math.random() * Math.PI * 2,
      wanderFreq: 0.6 + Math.random() * 0.7,
      decisionTimer: 0,
    };
  }

  _initSegments(x, z, angle) {
    this.segments = [];
    const backX = -Math.cos(angle);
    const backZ = -Math.sin(angle);
    for (let i = 0; i < this.length; i++) {
      this.segments.push({
        x: x + backX * i * SEGMENT_SPACING,
        z: z + backZ * i * SEGMENT_SPACING,
      });
    }
  }

  resetAt(x, z, angle = Math.random() * Math.PI * 2) {
    this.alive = true;
    this.respawnTimer = 0;
    this.length = INITIAL_LENGTH;
    this.x = x;
    this.z = z;
    this.angle = angle;
    this.targetAngle = angle;
    this.speedTimer = 0;
    this.powerTimer = 0;
    this.spawnShieldTimer = SPAWN_SHIELD_DURATION + 0.5;
    this.clashCooldown = 0;
    this.knockbackX = 0;
    this.knockbackZ = 0;
    this._initSegments(x, z, angle);
  }

  getHeadRadius() {
    // Gently grows thicker with length so visual size reflects actual length from afar
    return 0.72 + Math.min(0.75, Math.sqrt(Math.max(0, this.length - INITIAL_LENGTH)) * 0.085);
  }

  getSegmentRadius(index) {
    const headR = this.getHeadRadius();
    if (index === 0) return headR;
    const t = index / Math.max(1, this.segments.length - 1);
    // Slight taper near the tail
    const taper = 1 - Math.pow(t, 2.2) * 0.42;
    return headR * 0.92 * taper;
  }

  getSpeed(botSpeedFactor = 1.0) {
    let speed = BASE_SPEED;
    // Subtle slight speed adjustment so giant worms feel weighty but nimble
    const sizeFactor = Math.max(0.86, 1 - (this.length - INITIAL_LENGTH) * 0.0018);
    speed *= sizeFactor;
    if (!this.isPlayer) {
      speed *= botSpeedFactor;
    }
    if (this.speedTimer > 0) {
      speed *= SPEED_BOOST_MULTIPLIER;
    }
    return speed;
  }

  getEffectivePower() {
    return this.powerTimer > 0 ? this.length * POWER_SURGE_MULTIPLIER : this.length;
  }

  grow(amount = 1) {
    const add = Math.max(0, Math.floor(amount));
    if (add === 0) return;
    this.length += add;
    if (this.length > this.maxLength) {
      this.maxLength = this.length;
    }
    const tail = this.segments[this.segments.length - 1] || { x: this.x, z: this.z };
    for (let i = 0; i < add; i++) {
      this.segments.push({ x: tail.x, z: tail.z });
    }
  }

  activateSpeedBoost(duration = SPEED_BOOST_DURATION) {
    this.speedTimer = Math.max(this.speedTimer, duration);
  }

  activatePowerSurge(duration = POWER_SURGE_DURATION) {
    this.powerTimer = Math.max(this.powerTimer, duration);
  }

  applyKnockback(vx, vz) {
    this.knockbackX = vx;
    this.knockbackZ = vz;
    this.clashCooldown = 0.35;
  }

  update(dt, arenaRadius, obstacles, botSpeedFactor = 1.0) {
    if (!this.alive) return;

    if (this.speedTimer > 0) this.speedTimer = Math.max(0, this.speedTimer - dt);
    if (this.powerTimer > 0) this.powerTimer = Math.max(0, this.powerTimer - dt);
    if (this.spawnShieldTimer > 0) this.spawnShieldTimer = Math.max(0, this.spawnShieldTimer - dt);
    if (this.clashCooldown > 0) this.clashCooldown = Math.max(0, this.clashCooldown - dt);

    // Smooth steering toward targetAngle
    const diff = normalizeAngle(this.targetAngle - this.angle);
    const maxTurn = TURN_RATE * (this.speedTimer > 0 ? 1.15 : 1.0) * dt;
    if (Math.abs(diff) <= maxTurn) {
      this.angle = this.targetAngle;
    } else {
      this.angle += Math.sign(diff) * maxTurn;
    }
    this.angle = normalizeAngle(this.angle);

    // Forward movement + knockback decay
    const speed = this.getSpeed(botSpeedFactor);
    this.x += (Math.cos(this.angle) * speed + this.knockbackX) * dt;
    this.z += (Math.sin(this.angle) * speed + this.knockbackZ) * dt;

    const decay = Math.exp(-8 * dt);
    this.knockbackX *= decay;
    this.knockbackZ *= decay;

    // Keep inside circular arena boundary with gentle steering deflection
    const headR = this.getHeadRadius();
    const maxDist = arenaRadius - headR - 0.5;
    const distSq = this.x * this.x + this.z * this.z;
    if (distSq > maxDist * maxDist) {
      const dist = Math.sqrt(distSq);
      const nx = this.x / dist;
      const nz = this.z / dist;
      this.x = nx * maxDist;
      this.z = nz * maxDist;
      // Steer smoothly tangent / inward
      const inwardAngle = Math.atan2(-nz, -nx);
      this.angle = normalizeAngle(this.angle + normalizeAngle(inwardAngle - this.angle) * 0.28);
    }

    // Obstacle collision deflection
    if (obstacles && obstacles.length > 0) {
      for (let i = 0; i < obstacles.length; i++) {
        const obs = obstacles[i];
        const dx = this.x - obs.x;
        const dz = this.z - obs.z;
        const minDist = obs.radius + headR;
        const dSq = dx * dx + dz * dz;
        if (dSq < minDist * minDist) {
          const d = Math.sqrt(dSq) || 0.001;
          const nx = dx / d;
          const nz = dz / d;
          this.x = obs.x + nx * minDist;
          this.z = obs.z + nz * minDist;
          const pushAngle = Math.atan2(nz, nx);
          this.angle = normalizeAngle(this.angle + normalizeAngle(pushAngle - this.angle) * 0.25);
        }
      }
    }

    // Update spine segments using fixed-distance constraint following
    this.segments[0].x = this.x;
    this.segments[0].z = this.z;
    const spacing = Math.max(SEGMENT_SPACING, headR * 1.05);

    for (let i = 1; i < this.segments.length; i++) {
      const prev = this.segments[i - 1];
      const curr = this.segments[i];
      const dx = curr.x - prev.x;
      const dz = curr.z - prev.z;
      const d = Math.sqrt(dx * dx + dz * dz);
      if (d > spacing) {
        const ratio = spacing / d;
        curr.x = prev.x + dx * ratio;
        curr.z = prev.z + dz * ratio;
      }
    }
  }
}
