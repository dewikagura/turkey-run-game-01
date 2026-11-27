// The world Tom runs through: a 1500-metre strip built once from a seed.
// Obstacles, hiding cover, pickups and the falling carving knives all live
// here, together with the small collision queries the turkey and the farmer
// ask each frame. The ground itself is flat; the verticality comes from the
// things standing on it.
import { CFG, STAGES, SIZES, stageAt } from './config.js';
import { makeRng } from './rng.js';

const WORLD_END_PX = CFG.finishMetres * CFG.metrePx;

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed,
    rng,
    obstacles: [],
    pickups: [],
    knives: [],
    knifeTimer: 2.0,
    clouds: [],
    leaves: [],
    time: 0,
  };

  // Drifting clouds and falling leaves, placed once from the seed.
  for (let i = 0; i < 14; i += 1) {
    world.clouds.push({
      x: rng.range(0, WORLD_END_PX),
      y: rng.range(40, 200),
      s: rng.range(0.7, 1.6),
      speed: rng.range(6, 18),
    });
  }
  for (let i = 0; i < 40; i += 1) {
    world.leaves.push({
      x: rng.range(0, WORLD_END_PX),
      y: rng.range(0, CFG.groundY),
      s: rng.range(3, 7),
      speed: rng.range(20, 55),
      sway: rng.range(0.5, 1.5),
      phase: rng.range(0, Math.PI * 2),
      color: rng.pick(['#d97b2b', '#e8a33d', '#b8502e', '#c98a2e']),
    });
  }

  // Lay out obstacles and pickups in 25-metre slices, stage by stage. The
  // first fence waits until x = 900 so the player gets moving first.
  let x = 900;
  while (x < WORLD_END_PX - 400) {
    const metres = x / CFG.metrePx;
    const stage = stageAt(metres);
    const kind = rng.pick(stage.obstacles);
    const size = SIZES[kind];
    const solid = kind !== 'mud' && kind !== 'hot';
    world.obstacles.push({
      kind,
      x,
      w: size.w,
      h: size.h,
      solid,
      seed: rng.range(0, 100),
    });
    // A corn kernel or two near most obstacles, to reward the jump.
    if (rng.chance(0.6)) {
      const n = rng.int(1, 3);
      for (let i = 0; i < n; i += 1) {
        world.pickups.push({
          kind: 'corn',
          x: x + rng.range(-30, size.w + 30),
          y: CFG.groundY - rng.range(90, 170),
          taken: false,
          phase: rng.range(0, Math.PI * 2),
        });
      }
    }
    // A rare golden feather or a pie slice, well off the obstacle line.
    if (rng.chance(0.09)) {
      world.pickups.push({
        kind: rng.chance(0.7) ? 'feather' : 'pie',
        x: x + rng.range(120, 260),
        y: CFG.groundY - rng.range(110, 190),
        taken: false,
        phase: rng.range(0, Math.PI * 2),
      });
    }
    x += rng.range(300, 620);
  }

  world.groundHeightAt = function groundHeightAt() {
    return CFG.groundY;
  };

  world.obstaclesNear = function obstaclesNear(x0, x1) {
    return world.obstacles.filter((ob) => ob.x + ob.w > x0 && ob.x < x1);
  };

  // The first solid obstacle directly ahead of an entity moving in `dir`.
  world.obstacleAhead = function obstacleAhead(ent, dir) {
    const front = dir > 0 ? ent.x + ent.w : ent.x;
    for (const ob of world.obstacles) {
      if (!ob.solid) continue;
      if (dir > 0 && ob.x >= front && ob.x - front < 46) return ob;
      if (dir < 0 && ob.x + ob.w <= front && front - (ob.x + ob.w) < 46) return ob;
    }
    return null;
  };

  // Cover the turkey can hide in: a corn clump or a haystack.
  world.coverAt = function coverAt(cx, cy) {
    for (const ob of world.obstacles) {
      if (ob.kind !== 'corn' && ob.kind !== 'hay') continue;
      if (cx > ob.x && cx < ob.x + ob.w && cy > CFG.groundY - ob.h - 20) return ob;
    }
    return null;
  };

  // Does a corn clump stand between two x positions at eye height? It blocks
  // the farmer's line of sight.
  world.coverBetween = function coverBetween(x0, x1, eyeY) {
    const lo = Math.min(x0, x1);
    const hi = Math.max(x0, x1);
    for (const ob of world.obstacles) {
      if (ob.kind !== 'corn') continue;
      if (ob.x + ob.w > lo && ob.x < hi && eyeY > CFG.groundY - ob.h) return true;
    }
    return false;
  };

  world.mudAt = function mudAt(cx, y) {
    if (y < CFG.groundY - 18) return false;
    for (const ob of world.obstacles) {
      if (ob.kind !== 'mud') continue;
      if (cx > ob.x && cx < ob.x + ob.w) return true;
    }
    return false;
  };

  world.hotAt = function hotAt(cx, y) {
    if (y < CFG.groundY - 18) return false;
    for (const ob of world.obstacles) {
      if (ob.kind !== 'hot') continue;
      if (cx > ob.x && cx < ob.x + ob.w) return true;
    }
    return false;
  };

  return world;
}

// Advance knives, pickups and ambience. `events` collects what happened so
// the game can score it and play sounds: { pickups: [], knifeHits: [] }.
export function updateWorld(world, dt, turkey, farmer, events) {
  world.time += dt;

  // Leaves drift down and sideways, looping above the ground.
  for (const leaf of world.leaves) {
    leaf.y += leaf.speed * dt;
    leaf.x += Math.sin(world.time * leaf.sway + leaf.phase) * 22 * dt;
    if (leaf.y > CFG.groundY + 10) {
      leaf.y = -10;
      leaf.x = turkey.x + world.rng.range(-200, 1400);
    }
  }
  for (const cloud of world.clouds) {
    cloud.x += cloud.speed * dt;
    if (cloud.x > WORLD_END_PX + 300) cloud.x = -300;
  }

  // Falling carving knives: a shadow telegraphs the drop, then it falls.
  const stage = stageAt(turkey.metres);
  world.knifeTimer -= dt;
  if (world.knifeTimer <= 0 && turkey.metres < CFG.finishMetres - 5) {
    const [lo, hi] = stage.knifeEvery;
    world.knifeTimer = world.rng.range(lo, hi);
    world.knives.push({
      x: turkey.cx + world.rng.range(-60, 340),
      y: -40,
      vy: 0,
      state: 'telegraph',
      t: CFG.knifeTelegraph,
      spin: world.rng.range(0, Math.PI * 2),
    });
  }
  for (const knife of world.knives) {
    if (knife.state === 'telegraph') {
      knife.t -= dt;
      if (knife.t <= 0) {
        knife.state = 'falling';
        knife.vy = 60;
      }
    } else {
      knife.vy += CFG.knifeFall * 1.6 * dt;
      knife.y += knife.vy * dt;
      knife.spin += dt * 9;
      const dx = knife.x - turkey.cx;
      const dy = knife.y - turkey.cy;
      if (Math.abs(dx) < 34 && Math.abs(dy) < 52 && turkey.invulnerable <= 0) {
        events.knifeHits.push(knife);
        knife.state = 'done';
      }
      if (knife.y > CFG.groundY + 30) knife.state = 'done';
    }
  }
  world.knives = world.knives.filter((k) => k.state !== 'done');

  // Pickups: a bobbing corn kernel, feather or pie slice the turkey touches.
  for (const pk of world.pickups) {
    if (pk.taken) continue;
    const bob = Math.sin(world.time * 3 + pk.phase) * 6;
    const dx = pk.x - turkey.cx;
    const dy = pk.y + bob - turkey.cy;
    if (Math.abs(dx) < 44 && Math.abs(dy) < 56) {
      pk.taken = true;
      events.pickups.push(pk);
    }
  }
}

// How far along the escape a distance is, 0..1, for progress bars.
export function progressOf(metres) {
  return Math.max(0, Math.min(1, metres / CFG.finishMetres));
}

// The obstacles and pickups a camera at `camX` can see, for the renderer.
export function visibleIn(world, camX, margin = 120) {
  const x0 = camX - margin;
  const x1 = camX + CFG.viewW + margin;
  return {
    obstacles: world.obstacles.filter((ob) => ob.x + ob.w > x0 && ob.x < x1),
    pickups: world.pickups.filter((pk) => !pk.taken && pk.x > x0 && pk.x < x1),
    knives: world.knives.filter((k) => k.x > x0 && k.x < x1),
  };
}

