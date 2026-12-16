// Pretty Worms — Worm Skins & Queen Royal Palettes

export const WORM_SKINS = [
  {
    id: 'sakura',
    name: 'Sakura Blossom',
    colors: ['#ff8fb8', '#ffb3d1', '#ffd6e8', '#ff6fa3'],
    accent: '#fff0f6',
    burstColor: '#ff77aa',
    cheekColor: '#ff4d88',
  },
  {
    id: 'mint',
    name: 'Mint Macaron',
    colors: ['#4be3b5', '#7ef2ce', '#b7fae4', '#2cc99b'],
    accent: '#e9fff7',
    burstColor: '#3ee0b0',
    cheekColor: '#ff8da1',
  },
  {
    id: 'peach',
    name: 'Sunset Peach',
    colors: ['#ff8a5b', '#ffad7a', '#ffd0a6', '#ff6d42'],
    accent: '#fff3e6',
    burstColor: '#ff8552',
    cheekColor: '#ff5266',
  },
  {
    id: 'lavender',
    name: 'Lavender Dream',
    colors: ['#a78bfa', '#c4b5fd', '#ddd6fe', '#8b5cf6'],
    accent: '#f5f3ff',
    burstColor: '#a884ff',
    cheekColor: '#ff88c2',
  },
  {
    id: 'ocean',
    name: 'Ocean Pearl',
    colors: ['#38bdf8', '#7dd3fc', '#bae6fd', '#0ea5e9'],
    accent: '#f0f9ff',
    burstColor: '#35baf7',
    cheekColor: '#ff96b0',
  },
  {
    id: 'honey',
    name: 'Golden Honey',
    colors: ['#fbbf24', '#fcd34d', '#fde68a', '#f59e0b'],
    accent: '#fffbeb',
    burstColor: '#ffc229',
    cheekColor: '#ff7878',
  },
  {
    id: 'berry',
    name: 'Berry Sorbet',
    colors: ['#f43f5e', '#fb7185', '#fda4af', '#e11d48'],
    accent: '#fff1f2',
    burstColor: '#f84c6b',
    cheekColor: '#ffd166',
  },
  {
    id: 'aurora',
    name: 'Aurora Prism',
    colors: ['#34d399', '#38bdf8', '#a78bfa', '#f472b6'],
    accent: '#ffffff',
    burstColor: '#67e8f9',
    cheekColor: '#ff90c0',
  },
];

export const BOT_NAMES = [
  'Pip', 'Mochi', 'Noodle', 'Boba', 'Petal', 'Lulu', 'Taffy', 'Wiggle',
  'Ziggy', 'Clover', 'Pebble', 'Mimi', 'Coco', 'Sunny', 'Dewdrop', 'Twinkle',
  'Jelly', 'Puff', 'Sprout', 'Daisy', 'Kiwi', 'Mango', 'Berry', 'Sparkle',
  'Sora', 'Bambi', 'Marshmallow', 'Fizz', 'Glimmer', 'Nectar',
];

export function getSkinById(id) {
  return WORM_SKINS.find((s) => s.id === id) || WORM_SKINS[0];
}
