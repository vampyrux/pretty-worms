// Pretty Worms — 50 Time-Limited Levels across 10 Themed Biomes

export const BIOMES = [
  {
    id: 'meadow',
    name: 'Sunlit Meadow',
    queenTitle: 'Meadow Queen Flora',
    queenColors: ['#ff66a3', '#ffb3d1', '#ffd700'],
    groundColor: '#7fd17a',
    groundAccent: '#6bc466',
    gridColor: '#8ee089',
    skyColor: '#b7ebff',
    fogColor: '#c9f0ff',
    borderColor: '#4fa84b',
    obstacleType: 'bush',
    obstacleColor: '#3f9645',
    obstacleAccent: '#ff9ec4',
  },
  {
    id: 'sakura',
    name: 'Sakura Garden',
    queenTitle: 'Empress Sakura',
    queenColors: ['#ff5c93', '#ff9ec4', '#ffe4ef'],
    groundColor: '#f5c7d7',
    groundAccent: '#ebb3c7',
    gridColor: '#fad7e3',
    skyColor: '#ffe3ee',
    fogColor: '#ffebf3',
    borderColor: '#d9789a',
    obstacleType: 'stone',
    obstacleColor: '#9aa4b2',
    obstacleAccent: '#ff9ec4',
  },
  {
    id: 'honeycomb',
    name: 'Honeycomb Orchard',
    queenTitle: 'Queen Melia',
    queenColors: ['#f59e0b', '#fcd34d', '#fffbeb'],
    groundColor: '#f4cf6e',
    groundAccent: '#e6be56',
    gridColor: '#fae08c',
    skyColor: '#fff1c9',
    fogColor: '#fff4d6',
    borderColor: '#d69722',
    obstacleType: 'hexPillar',
    obstacleColor: '#e09f24',
    obstacleAccent: '#fff0b3',
  },
  {
    id: 'coral',
    name: 'Coral Lagoon',
    queenTitle: 'Siren Coralia',
    queenColors: ['#0ea5e9', '#38bdf8', '#f472b6'],
    groundColor: '#56cfe1',
    groundAccent: '#48bfe3',
    gridColor: '#72efdd',
    skyColor: '#b8f3ff',
    fogColor: '#cbf6ff',
    borderColor: '#2a9db8',
    obstacleType: 'coral',
    obstacleColor: '#ff6f7d',
    obstacleAccent: '#ffb3ba',
  },
  {
    id: 'lavender',
    name: 'Lavender Twilight',
    queenTitle: 'Duchess Vespera',
    queenColors: ['#8b5cf6', '#c4b5fd', '#f0abfc'],
    groundColor: '#9b86d6',
    groundAccent: '#8973c7',
    gridColor: '#b3a0e6',
    skyColor: '#d7c8ff',
    fogColor: '#dfd3ff',
    borderColor: '#6d57ab',
    obstacleType: 'mushroom',
    obstacleColor: '#7c4dff',
    obstacleAccent: '#ffe875',
  },
  {
    id: 'crystal',
    name: 'Crystal Cavern',
    queenTitle: 'Arch-Queen Prism',
    queenColors: ['#06b6d4', '#a855f7', '#e0f2fe'],
    groundColor: '#4c5b8c',
    groundAccent: '#3e4c7a',
    gridColor: '#677bb8',
    skyColor: '#2c3559',
    fogColor: '#36416b',
    borderColor: '#7dd3fc',
    obstacleType: 'crystal',
    obstacleColor: '#38bdf8',
    obstacleAccent: '#e879f9',
  },
  {
    id: 'dunes',
    name: 'Sunset Dunes',
    queenTitle: 'Sultana Solis',
    queenColors: ['#ea580c', '#fb923c', '#fde047'],
    groundColor: '#e8a86b',
    groundAccent: '#d99557',
    gridColor: '#f5be84',
    skyColor: '#ffd2a6',
    fogColor: '#ffdbb8',
    borderColor: '#c47435',
    obstacleType: 'mesa',
    obstacleColor: '#c96f3b',
    obstacleAccent: '#6bbf59',
  },
  {
    id: 'bamboo',
    name: 'Emerald Bamboo',
    queenTitle: 'Jade Sovereign',
    queenColors: ['#10b981', '#6ee7b7', '#fef08a'],
    groundColor: '#4eb37f',
    groundAccent: '#3fa16e',
    gridColor: '#68c996',
    skyColor: '#c4f5dc',
    fogColor: '#d4f7e5',
    borderColor: '#2d7d55',
    obstacleType: 'bamboo',
    obstacleColor: '#2f9e44',
    obstacleAccent: '#a9e34b',
  },
  {
    id: 'glacier',
    name: 'Frost Glacier',
    queenTitle: 'Frost Queen Elsaia',
    queenColors: ['#38bdf8', '#bae6fd', '#ffffff'],
    groundColor: '#b5e2fa',
    groundAccent: '#9fd5f5',
    gridColor: '#d6f0ff',
    skyColor: '#e3f6ff',
    fogColor: '#ebf9ff',
    borderColor: '#64b5f6',
    obstacleType: 'iceberg',
    obstacleColor: '#7dd3fc',
    obstacleAccent: '#ffffff',
  },
  {
    id: 'starlight',
    name: 'Starlight Cloudscape',
    queenTitle: 'Celestial Queen Astra',
    queenColors: ['#f472b6', '#a78bfa', '#fde047'],
    groundColor: '#6b5ca5',
    groundAccent: '#5a4c91',
    gridColor: '#8d7cc7',
    skyColor: '#302559',
    fogColor: '#3e3070',
    borderColor: '#facc15',
    obstacleType: 'pillar',
    obstacleColor: '#e2d9f3',
    obstacleAccent: '#facc15',
  },
];

// Deterministic PRNG for reproducible obstacle layouts per level
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateObstacles(levelNumber, arenaRadius) {
  // Levels 1-2 are completely open so players learn comfortably; obstacles ramp up gently
  if (levelNumber <= 2) return [];

  const rand = mulberry32(levelNumber * 7919 + 1337);
  const count = Math.min(22, Math.floor((levelNumber - 2) * 0.45) + 2);
  const obstacles = [];
  const safeCenterRadius = 18;
  const maxDist = arenaRadius - 12;

  for (let i = 0; i < count; i++) {
    for (let attempt = 0; attempt < 30; attempt++) {
      const angle = rand() * Math.PI * 2;
      const dist = safeCenterRadius + rand() * Math.max(8, maxDist - safeCenterRadius);
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      const radius = 2.0 + rand() * 2.2;

      let overlaps = false;
      for (const o of obstacles) {
        const dx = o.x - x;
        const dz = o.z - z;
        const minGap = o.radius + radius + 6.5;
        if (dx * dx + dz * dz < minGap * minGap) {
          overlaps = true;
          break;
        }
      }

      if (!overlaps) {
        obstacles.push({
          x: Math.round(x * 10) / 10,
          z: Math.round(z * 10) / 10,
          radius: Math.round(radius * 10) / 10,
          height: Math.round((2.6 + rand() * 3.0) * 10) / 10,
          rotation: Math.round(rand() * Math.PI * 2 * 100) / 100,
        });
        break;
      }
    }
  }

  return obstacles;
}

function buildLevels() {
  const levels = [];

  for (let n = 1; n <= 50; n++) {
    const biomeIndex = Math.floor((n - 1) / 5);
    const stageInBiome = ((n - 1) % 5) + 1;
    const biome = BIOMES[biomeIndex];

    // Smooth, approachable progression across 50 levels:
    // Level 1: 75s, Queen length 15, minWorms 6, spacious arenaRadius 85
    // Level 50: 120s, Queen length 85, minWorms 16, arenaRadius 145
    const t = (n - 1) / 49;
    const easeIn = Math.pow(t, 1.3);
    const durationSeconds = Math.round(75 + t * 45);
    const queenLength = Math.round(15 + easeIn * 70);
    const minWorms = Math.min(16, 6 + Math.floor((n - 1) / 5));
    const arenaRadius = Math.round(85 + t * 60);
    const maxFood = Math.round(95 + t * 125);
    const maxPowerUps = Math.min(10, 4 + Math.floor(n / 8));
    const botDifficulty = Math.min(1.0, 0.06 + easeIn * 0.94);

    levels.push({
      number: n,
      stageInBiome,
      name: `${biome.name} ${stageInBiome}`,
      biomeIndex,
      biome,
      durationSeconds,
      queenLength,
      minWorms,
      arenaRadius,
      maxFood,
      maxPowerUps,
      botDifficulty,
      obstacles: generateObstacles(n, arenaRadius),
    });
  }

  return levels;
}

export const LEVELS = buildLevels();
export const TOTAL_LEVELS = LEVELS.length;

export function getLevel(levelNumber) {
  const idx = Math.max(0, Math.min(LEVELS.length - 1, levelNumber - 1));
  return LEVELS[idx];
}
