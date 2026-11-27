// Gobble Dash — tuning constants and stage definitions.
// The canvas is 1280x720. The ground line sits near y = 620 and one metre is
// 50 px of world distance. Tom the turkey runs to the right; the farmer
// chases from behind. Everything below is plain data, no logic.
export const CFG = {
  viewW: 1280,
  viewH: 720,
  groundY: 620,
  metrePx: 50,
  finishMetres: 1500,

  // Turkey movement.
  gravity: 2600,
  jumpVel: -1020,
  runAccel: 3400,
  runMax: 430,
  airAccel: 2300,
  dashSpeed: 940,
  dashTime: 0.34,
  dashCooldown: 2.4,
  coyote: 0.12,
  jumpBuffer: 0.12,

  // The farmer.
  farmerPatrol: 150,
  farmerChase: 440,
  farmerSearch: 230,
  sightRange: 480,
  sightLoseTime: 1.6,
  searchTime: 2.2,

  // Falling carving knives.
  knifeFall: 980,
  knifeTelegraph: 0.7,

  // Run rules.
  lives: 3,
  hurtInvulnerable: 2.0,
  cornScore: 50,
  featherScore: 200,
  distanceScore: 10,

  // Colours of the autumn palette, shared by the renderer.
  skyTop: ['#ffd9a0', '#ffe3b3', '#f7e8d0', '#cfe3d8'],
  skyBottom: ['#ff9e57', '#f2b879', '#e8c9a0', '#9fc7a8'],
  groundTop: ['#b5773a', '#8a6b3f', '#c98d5f', '#6d7a4a'],
  groundBottom: ['#7d4f22', '#5d4526', '#9c5f36', '#46522f'],
};

// One stage per stretch of the escape. from/to are in metres.
export const STAGES = [
  {
    key: 'farmyard',
    name: 'The Farmyard',
    from: 0,
    to: 500,
    hint: 'Jump the fences — the farmer is right behind you!',
    obstacles: ['fence', 'hay', 'mud'],
    knifeEvery: [2.6, 4.2],
    pickupEvery: 90,
  },
  {
    key: 'cornfield',
    name: 'The Cornfield',
    from: 500,
    to: 1000,
    hint: 'Hold DOWN in the corn to hide from the farmer.',
    obstacles: ['fence', 'hay', 'mud', 'corn'],
    knifeEvery: [2.2, 3.6],
    pickupEvery: 80,
  },
  {
    key: 'kitchen',
    name: 'The Kitchen',
    from: 1000,
    to: 1400,
    hint: 'Mind the hot stove tiles — and the knives!',
    obstacles: ['pot', 'hot', 'fence'],
    knifeEvery: [1.5, 2.6],
    pickupEvery: 70,
  },
  {
    key: 'woods',
    name: 'The Woods',
    from: 1400,
    to: 1500,
    hint: 'Freedom is just ahead — run!',
    obstacles: ['hay', 'mud'],
    knifeEvery: [2.4, 3.8],
    pickupEvery: 60,
  },
];

// Sizes (in px) of the things the world spawns.
export const SIZES = {
  fence: { w: 26, h: 74 },
  hay: { w: 86, h: 62 },
  mud: { w: 120, h: 14 },
  corn: { w: 150, h: 120 },
  pot: { w: 64, h: 58 },
  hot: { w: 130, h: 16 },
};

// Which stage a distance in metres belongs to.
export function stageAt(metres) {
  for (const stage of STAGES) {
    if (metres >= stage.from && metres < stage.to) return stage;
  }
  return STAGES[STAGES.length - 1];
}

// A gentle ease used by banners and the title bob.
export function easeOut(t) {
  return 1 - (1 - t) * (1 - t);
}

