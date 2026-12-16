// Autonomous Bot AI — Foraging, Hunting, Fleeing, Obstacle & Wall Avoidance

import { normalizeAngle } from './Worm.js';

export const BOT_PERSONALITIES = ['forager', 'hunter', 'opportunist', 'wanderer'];

export function updateBotAI(worm, sim, dt) {
  if (!worm.alive || worm.isPlayer) return;

  const difficulty = sim.level.botDifficulty;
  worm.aiState.wanderPhase += dt * worm.aiState.wanderFreq;

  // Throttle heavy sensing slightly for smooth organic steering
  worm.aiState.decisionTimer -= dt;
  if (worm.aiState.decisionTimer > 0) return;
  worm.aiState.decisionTimer = 0.08 + (1 - difficulty) * 0.12;

  const arenaRadius = sim.level.arenaRadius;
  const myPower = worm.getEffectivePower();

  let steerX = Math.cos(worm.angle) * 0.6;
  let steerZ = Math.sin(worm.angle) * 0.6;

  // 1. Gentle organic wander (more relaxed wandering on early levels)
  const wanderAngle = worm.angle + Math.sin(worm.aiState.wanderPhase) * 0.85;
  const wanderWeight = (worm.personality === 'wanderer' ? 1.4 : 0.45) + (1 - difficulty) * 0.9;
  steerX += Math.cos(wanderAngle) * wanderWeight;
  steerZ += Math.sin(wanderAngle) * wanderWeight;

  // 2. Arena boundary avoidance
  const distFromCenter = Math.hypot(worm.x, worm.z);
  const wallBuffer = 10;
  if (distFromCenter > arenaRadius - wallBuffer) {
    const urgency = (distFromCenter - (arenaRadius - wallBuffer)) / wallBuffer;
    const toCenterAngle = Math.atan2(-worm.z, -worm.x);
    steerX += Math.cos(toCenterAngle) * (3.5 + urgency * 5.0);
    steerZ += Math.sin(toCenterAngle) * (3.5 + urgency * 5.0);
  }

  // 3. Obstacle avoidance
  const obstacles = sim.level.obstacles;
  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    const dx = worm.x - obs.x;
    const dz = worm.z - obs.z;
    const dist = Math.hypot(dx, dz);
    const avoidDist = obs.radius + worm.getHeadRadius() + 4.5;
    if (dist < avoidDist && dist > 0.001) {
      const weight = ((avoidDist - dist) / avoidDist) * 5.0;
      steerX += (dx / dist) * weight;
      steerZ += (dz / dist) * weight;
    }
  }

  // 4. Worm threat avoidance & hunting
  const senseRadius = 16 + difficulty * 10;
  let nearestThreat = null;
  let nearestThreatDist = senseRadius;
  let nearestPrey = null;
  let nearestPreyDist = senseRadius * 0.9;

  for (let i = 0; i < sim.worms.length; i++) {
    const other = sim.worms[i];
    if (!other.alive || other.id === worm.id || other.spawnShieldTimer > 0) continue;

    const dx = other.x - worm.x;
    const dz = other.z - worm.z;
    const dist = Math.hypot(dx, dz);
    if (dist > senseRadius) continue;

    const otherPower = other.getEffectivePower();
    if (otherPower > myPower) {
      if (dist < nearestThreatDist) {
        nearestThreatDist = dist;
        nearestThreat = other;
      }
    } else if (myPower > otherPower) {
      if (dist < nearestPreyDist) {
        nearestPreyDist = dist;
        nearestPrey = other;
      }
    }
  }

  if (nearestThreat) {
    const fleeAngle = Math.atan2(worm.z - nearestThreat.z, worm.x - nearestThreat.x);
    const urgency = 1 - nearestThreatDist / senseRadius;
    const fleeWeight = (2.2 + difficulty * 2.8) * (0.5 + urgency);
    steerX += Math.cos(fleeAngle) * fleeWeight;
    steerZ += Math.sin(fleeAngle) * fleeWeight;
  }

  if (nearestPrey && difficulty > 0.14 && (!nearestThreat || nearestThreatDist > 9)) {
    const huntBias =
      worm.personality === 'hunter'
        ? 2.2
        : worm.personality === 'opportunist'
          ? 1.6
          : 0.75;
    if (Math.random() < difficulty * 0.85) {
      const chaseAngle = Math.atan2(nearestPrey.z - worm.z, nearestPrey.x - worm.x);
      steerX += Math.cos(chaseAngle) * huntBias * (0.35 + difficulty * 0.9);
      steerZ += Math.sin(chaseAngle) * huntBias * (0.35 + difficulty * 0.9);
    }
  }

  // 5. Food & Power-up foraging (gentler on early levels so players can grow ahead)
  const foodRadius = 13 + difficulty * 13;
  const nearbyItems = sim.itemGrid.query(worm.x, worm.z, foodRadius);
  let bestItem = null;
  let bestScore = -Infinity;

  for (let i = 0; i < nearbyItems.length; i++) {
    const item = nearbyItems[i];
    if (!item.active) continue;
    const d = Math.hypot(item.x - worm.x, item.z - worm.z);
    if (d > foodRadius) continue;

    let value = 1.0;
    if (item.type === 'burst') value = 2.0;
    else if (item.type === 'egg') value = 1.25;
    else if (item.type === 'speed' || item.type === 'power') {
      value = worm.personality === 'opportunist' ? 3.5 : 2.4;
    }

    const score = value / (d + 2.5);
    if (score > bestScore) {
      bestScore = score;
      bestItem = item;
    }
  }

  if (bestItem) {
    const foodAngle = Math.atan2(bestItem.z - worm.z, bestItem.x - worm.x);
    const forageWeight = (worm.personality === 'forager' ? 2.4 : 1.7) * (0.45 + difficulty * 0.65);
    steerX += Math.cos(foodAngle) * forageWeight;
    steerZ += Math.sin(foodAngle) * forageWeight;
  }

  worm.targetAngle = normalizeAngle(Math.atan2(steerZ, steerX));
}
