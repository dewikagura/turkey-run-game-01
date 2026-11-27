// Everything the player sees, drawn on one canvas: the sky and parallax
// scenery per stage, the ground, obstacles, pickups, knives, Tom, the
// farmer, the HUD and the title/end screens. All art is drawn in code —
// there are no image files in the game.
import { CFG, STAGES, stageAt } from './config.js';
import { progressOf, visibleIn } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, stageIdx, time) {
  const top = CFG.skyTop[stageIdx];
  const bottom = CFG.skyBottom[stageIdx];
  const grad = ctx.createLinearGradient(0, 0, 0, CFG.viewH);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);

  // A low autumn sun with a soft halo.
  const sunX = 1060;
  const sunY = 110 + Math.sin(time * 0.1) * 6;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 130);
  halo.addColorStop(0, 'rgba(255, 236, 170, 0.9)');
  halo.addColorStop(1, 'rgba(255, 236, 170, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = '#ffdf8a';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 42, 0, Math.PI * 2);
  ctx.fill();
}

function drawClouds(ctx, world, camX) {
  ctx.fillStyle = 'rgba(255, 250, 240, 0.85)';
  for (const cloud of world.clouds) {
    const sx = cloud.x - camX * 0.25;
    if (sx < -220 || sx > CFG.viewW + 220) continue;
    ctx.beginPath();
    ctx.ellipse(sx, cloud.y, 70 * cloud.s, 22 * cloud.s, 0, 0, Math.PI * 2);
    ctx.ellipse(sx + 44 * cloud.s, cloud.y + 8, 46 * cloud.s, 17 * cloud.s, 0, 0, Math.PI * 2);
    ctx.ellipse(sx - 48 * cloud.s, cloud.y + 9, 40 * cloud.s, 15 * cloud.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

const HILL_COLORS = [
  ['#a8b878', '#93a86a'],
  ['#8fae62', '#7d9b52'],
  ['#b09a7a', '#9c8a6a'],
  ['#5f7d5a', '#4a6a44'],
];

function drawHills(ctx, stageIdx, camX) {
  const pair = HILL_COLORS[stageIdx] || HILL_COLORS[0];
  for (let layer = 0; layer < 2; layer += 1) {
    ctx.fillStyle = pair[layer];
    ctx.beginPath();
    ctx.moveTo(0, CFG.groundY);
    const base = CFG.groundY - 60 - layer * 46;
    const speed = 0.35 + layer * 0.2;
    for (let sx = 0; sx <= CFG.viewW; sx += 32) {
      const wx = sx + camX * speed;
      const y = base + Math.sin(wx * 0.004 + layer * 2.1) * 34 + Math.sin(wx * 0.011 + layer) * 12;
      ctx.lineTo(sx, y);
    }
    ctx.lineTo(CFG.viewW, CFG.groundY);
    ctx.closePath();
    ctx.fill();
  }
}

function drawStageScenery(ctx, world, stage, camX, time) {
  if (stage.key === 'farmyard') {
    // A red barn far off, and a wooden fence line along the field.
    const bx = 980 - camX * 0.55;
    if (bx > -260 && bx < CFG.viewW + 260) {
      ctx.fillStyle = '#a63d2a';
      ctx.fillRect(bx, CFG.groundY - 190, 200, 190);
      ctx.fillStyle = '#7e2c1e';
      ctx.beginPath();
      ctx.moveTo(bx - 16, CFG.groundY - 190);
      ctx.lineTo(bx + 100, CFG.groundY - 268);
      ctx.lineTo(bx + 216, CFG.groundY - 190);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f3e2c2';
      ctx.fillRect(bx + 78, CFG.groundY - 110, 44, 110);
      ctx.fillStyle = '#3a2a1a';
      ctx.fillRect(bx + 30, CFG.groundY - 160, 34, 34);
      ctx.fillRect(bx + 136, CFG.groundY - 160, 34, 34);
    }
  }
  if (stage.key === 'cornfield') {
    // Tall corn stalks swaying at the back of the field.
    for (let i = 0; i < 26; i += 1) {
      const wx = i * 260 + 90;
      const sx = wx - camX * 0.7;
      if (sx < -60 || sx > CFG.viewW + 60) continue;
      const sway = Math.sin(time * 1.2 + i) * 8;
      ctx.strokeStyle = '#5d7a2e';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(sx, CFG.groundY);
      ctx.quadraticCurveTo(sx + sway, CFG.groundY - 120, sx + sway * 1.6, CFG.groundY - 220);
      ctx.stroke();
      ctx.fillStyle = '#e8c33c';
      ctx.beginPath();
      ctx.ellipse(sx + sway * 1.6 - 12, CFG.groundY - 150, 12, 26, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (stage.key === 'kitchen') {
    // A kitchen wall with a window, a table and the big oven at the back.
    ctx.fillStyle = '#e9dcc3';
    ctx.fillRect(0, 0, CFG.viewW, CFG.groundY - 130);
    ctx.fillStyle = '#d9c8a8';
    for (let ty = 0; ty < CFG.groundY - 130; ty += 46) {
      ctx.fillRect(0, ty, CFG.viewW, 2);
    }
    // Windows along the wall, repeating so one is usually in view.
    for (const winX of [180 - (camX % 900), 1080 - (camX % 900)]) {
      ctx.fillStyle = '#9fc7e8';
      ctx.fillRect(winX, 90, 150, 130);
      ctx.strokeStyle = '#8a6b45';
      ctx.lineWidth = 8;
      ctx.strokeRect(winX, 90, 150, 130);
      ctx.beginPath();
      ctx.moveTo(winX + 75, 90);
      ctx.lineTo(winX + 75, 220);
      ctx.moveTo(winX, 155);
      ctx.lineTo(winX + 150, 155);
      ctx.stroke();
    }
    // The oven: a big dark box with a glowing window. Two of them, a
    // screen apart, so one is usually in view as the turkey runs past.
    for (const ox of [2000 - (camX % 1400), 600 - (camX % 1400)]) {
      ctx.fillStyle = '#4a4a52';
      roundRect(ctx, ox, CFG.groundY - 250, 220, 250, 10);
      ctx.fill();
      const glow = 0.55 + Math.sin(time * 6) * 0.2;
      ctx.fillStyle = `rgba(255, ${Math.floor(120 + glow * 80)}, 30, ${glow})`;
      roundRect(ctx, ox + 30, CFG.groundY - 190, 160, 90, 8);
      ctx.fill();
      ctx.fillStyle = '#2c2c32';
      ctx.fillRect(ox + 30, CFG.groundY - 80, 160, 12);
    }
  }
  if (stage.key === 'woods') {
    // Pine silhouettes closing in around the escape route.
    for (let i = 0; i < 18; i += 1) {
      const wx = i * 320 + 40;
      const sx = wx - camX * 0.8;
      if (sx < -80 || sx > CFG.viewW + 80) continue;
      ctx.fillStyle = i % 2 ? '#3f5a34' : '#4a6a3c';
      ctx.beginPath();
      ctx.moveTo(sx, CFG.groundY - 260);
      ctx.lineTo(sx - 55, CFG.groundY - 90);
      ctx.lineTo(sx + 55, CFG.groundY - 90);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(sx - 8, CFG.groundY - 92, 16, 92);
    }
  }
}

function drawGround(ctx, stageIdx) {
  ctx.fillStyle = CFG.groundTop[stageIdx];
  ctx.fillRect(0, CFG.groundY, CFG.viewW, CFG.viewH - CFG.groundY);
  ctx.fillStyle = CFG.groundBottom[stageIdx];
  ctx.fillRect(0, CFG.groundY + 46, CFG.viewW, CFG.viewH - CFG.groundY - 46);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.fillRect(0, CFG.groundY, CFG.viewW, 4);
  // A dashed path line so the run reads as a route.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  for (let x = 20; x < CFG.viewW; x += 90) {
    ctx.fillRect(x, CFG.groundY + 22, 44, 5);
  }
}

function drawTurkey(ctx, turkey, time) {
  if (turkey.blink) return;
  const x = turkey.x;
  const y = turkey.y;
  const dir = turkey.facing;
  const legSwing = Math.sin(turkey.walkPhase) * (turkey.onGround ? 9 : 0);
  ctx.save();
  ctx.translate(x + turkey.w / 2, y + turkey.h);
  ctx.scale(dir, 1);

  // Tail fan.
  ctx.fillStyle = '#7a4a21';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.32);
    ctx.beginPath();
    ctx.ellipse(-26, -34, 9, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#a8642c';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.32);
    ctx.beginPath();
    ctx.ellipse(-24, -32, 5, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Legs.
  ctx.strokeStyle = '#e8a33c';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -16);
  ctx.lineTo(-4 + legSwing, 0);
  ctx.moveTo(8, -16);
  ctx.lineTo(8 - legSwing, 0);
  ctx.stroke();

  // Body.
  ctx.fillStyle = '#8a5a28';
  ctx.beginPath();
  ctx.ellipse(0, -30, 26, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a9743a';
  ctx.beginPath();
  ctx.ellipse(2, -26, 18, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wing.
  ctx.fillStyle = '#6d4420';
  ctx.beginPath();
  ctx.ellipse(-6, -30, 15, 11, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // Head, beak and wattle.
  ctx.fillStyle = '#8a5a28';
  ctx.beginPath();
  ctx.arc(16, -56, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a33c';
  ctx.beginPath();
  ctx.moveTo(26, -58);
  ctx.lineTo(38, -54);
  ctx.lineTo(26, -50);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.ellipse(22, -46, 4, 7, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath();
  ctx.arc(20, -60, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Dash trail.
  if (turkey.dashing) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.ellipse(-34, -30, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // "HIDDEN" tag while tucked in the corn.
  if (turkey.hidden) {
    ctx.fillStyle = 'rgba(20, 60, 20, 0.8)';
    roundRect(ctx, x - 8, y - 26, 76, 20, 9);
    ctx.fill();
    ctx.fillStyle = '#cfe8a8';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDDEN', x + turkey.w / 2, y - 12);
  }
}

function drawFarmer(ctx, farmer) {
  const x = farmer.x;
  const y = farmer.y;
  const dir = farmer.facing;
  const swing = Math.sin(farmer.walkPhase) * 10;
  ctx.save();
  ctx.translate(x + farmer.w / 2, y + farmer.h);
  ctx.scale(dir, 1);

  // Legs in blue overalls.
  ctx.strokeStyle = '#2e4a7a';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -42);
  ctx.lineTo(-6 + swing, 0);
  ctx.moveTo(8, -42);
  ctx.lineTo(8 - swing, 0);
  ctx.stroke();

  // Body: checked shirt and overalls.
  ctx.fillStyle = '#b03a2e';
  ctx.fillRect(-20, -84, 42, 46);
  ctx.fillStyle = '#2e4a7a';
  ctx.fillRect(-18, -58, 38, 20);
  ctx.fillStyle = '#e8c33c';
  ctx.fillRect(-18, -58, 38, 4);

  // Arms reaching forward when chasing.
  ctx.strokeStyle = '#b03a2e';
  ctx.lineWidth = 8;
  ctx.beginPath();
  if (farmer.chasing) {
    ctx.moveTo(16, -76);
    ctx.lineTo(38, -64 + swing * 0.4);
    ctx.moveTo(16, -70);
    ctx.lineTo(36, -52 - swing * 0.4);
  } else {
    ctx.moveTo(-16, -78);
    ctx.lineTo(-30, -52 + swing * 0.5);
    ctx.moveTo(18, -78);
    ctx.lineTo(30, -52 - swing * 0.5);
  }
  ctx.stroke();

  // Head with a straw hat.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(2, -96, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c33c';
  ctx.beginPath();
  ctx.ellipse(2, -106, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-10, -122, 24, 16);
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath();
  ctx.arc(8, -98, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // Angry brows while chasing, worried ones while searching.
  ctx.strokeStyle = '#1d1d1d';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  if (farmer.chasing) {
    ctx.moveTo(2, -104);
    ctx.lineTo(14, -100);
  } else {
    ctx.moveTo(2, -102);
    ctx.lineTo(14, -104);
  }
  ctx.stroke();
  ctx.restore();

  // "!" flash the moment he spots the turkey.
  if (farmer.spotFlash > 0) {
    const alpha = Math.min(1, farmer.spotFlash * 2);
    ctx.fillStyle = `rgba(200, 30, 30, ${alpha})`;
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', x + farmer.w / 2, y - 16);
  }
}

function drawObstacle(ctx, ob, time) {
  const top = CFG.groundY - ob.h;
  if (ob.kind === 'fence') {
    ctx.fillStyle = '#8a6b45';
    ctx.fillRect(ob.x, top + 8, 6, ob.h - 8);
    ctx.fillRect(ob.x + ob.w - 6, top + 8, 6, ob.h - 8);
    ctx.fillRect(ob.x - 4, top + 14, ob.w + 8, 8);
    ctx.fillRect(ob.x - 4, top + 38, ob.w + 8, 8);
    ctx.fillStyle = '#a5825a';
    ctx.fillRect(ob.x - 4, top + 14, ob.w + 8, 3);
  } else if (ob.kind === 'hay') {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.arc(ob.x + ob.w / 2, CFG.groundY - 6, ob.w / 2, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#b07f2a';
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(ob.x + ob.w / 2 + i * 14, CFG.groundY - ob.h + 8);
      ctx.lineTo(ob.x + ob.w / 2 + i * 14, CFG.groundY - 10);
      ctx.stroke();
    }
  } else if (ob.kind === 'mud') {
    ctx.fillStyle = '#6b4a2a';
    ctx.beginPath();
    ctx.ellipse(ob.x + ob.w / 2, CFG.groundY - 4, ob.w / 2, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.ellipse(ob.x + ob.w / 2 - 18, CFG.groundY - 6, 22, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (ob.kind === 'corn') {
    // A clump of corn the turkey can hide in.
    for (let i = 0; i < 5; i += 1) {
      const sx = ob.x + 14 + i * 26;
      const sway = Math.sin(time * 1.4 + i * 1.3 + ob.seed) * 5;
      ctx.strokeStyle = '#4e6e26';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(sx, CFG.groundY);
      ctx.quadraticCurveTo(sx + sway, CFG.groundY - 60, sx + sway * 1.5, CFG.groundY - ob.h);
      ctx.stroke();
      ctx.fillStyle = '#e8c33c';
      ctx.beginPath();
      ctx.ellipse(sx + sway * 1.5 - 8, CFG.groundY - 62, 8, 18, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (ob.kind === 'pot') {
    ctx.fillStyle = '#3c3c44';
    roundRect(ctx, ob.x, top, ob.w, ob.h, 8);
    ctx.fill();
    ctx.fillStyle = '#565660';
    ctx.fillRect(ob.x + 6, top, ob.w - 12, 10);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(ob.x + 10, top + 18, 10, ob.h - 26);
  } else if (ob.kind === 'hot') {
    const glow = 0.5 + Math.sin(time * 5 + ob.seed) * 0.25;
    ctx.fillStyle = `rgba(255, 90, 20, ${glow})`;
    ctx.fillRect(ob.x, CFG.groundY - 10, ob.w, 12);
    ctx.fillStyle = `rgba(255, 200, 60, ${glow})`;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(ob.x + 16 + i * 30, CFG.groundY - 10);
      ctx.lineTo(ob.x + 26 + i * 30, CFG.groundY - 34 - Math.sin(time * 4 + i) * 6);
      ctx.lineTo(ob.x + 36 + i * 30, CFG.groundY - 10);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawPickup(ctx, pk, time) {
  const bob = Math.sin(time * 3 + pk.phase) * 6;
  const y = pk.y + bob;
  if (pk.kind === 'corn') {
    ctx.fillStyle = '#f2c230';
    ctx.beginPath();
    ctx.ellipse(pk.x, y, 11, 17, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9921e';
    for (let i = -1; i <= 1; i += 1) {
      ctx.fillRect(pk.x + i * 5 - 1, y - 12, 2, 24);
    }
    ctx.fillStyle = '#5d8a2e';
    ctx.beginPath();
    ctx.ellipse(pk.x, y + 16, 12, 6, 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (pk.kind === 'feather') {
    ctx.save();
    ctx.translate(pk.x, y);
    ctx.rotate(Math.sin(time * 2 + pk.phase) * 0.3);
    ctx.fillStyle = '#e8b13c';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff2c0';
    ctx.beginPath();
    ctx.ellipse(0, -4, 4, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    // A slice of pumpkin pie: a life back.
    ctx.fillStyle = '#d97b2b';
    ctx.beginPath();
    ctx.moveTo(pk.x - 16, y + 10);
    ctx.lineTo(pk.x + 16, y + 10);
    ctx.lineTo(pk.x, y - 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f7e8c8';
    ctx.fillRect(pk.x - 16, y + 6, 32, 6);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(pk.x, y - 2, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawKnife(ctx, knife) {
  if (knife.state === 'telegraph') {
    // The shadow on the ground grows darker as the drop nears.
    const alpha = 0.25 + (1 - knife.t / CFG.knifeTelegraph) * 0.5;
    ctx.fillStyle = `rgba(20, 10, 10, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(knife.x, CFG.groundY - 2, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(200, 30, 30, ${alpha})`;
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', knife.x, CFG.groundY - 40);
    return;
  }
  ctx.save();
  ctx.translate(knife.x, knife.y);
  ctx.rotate(knife.spin);
  ctx.fillStyle = '#c8ccd4';
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(7, -4);
  ctx.lineTo(7, 10);
  ctx.lineTo(-7, 10);
  ctx.lineTo(-7, -4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a2c1a';
  ctx.fillRect(-6, 10, 12, 12);
  ctx.restore();
}

function drawLeaves(ctx, world, camX) {
  // Called inside the world transform, so leaves are drawn in world coords.
  for (const leaf of world.leaves) {
    if (leaf.x < camX - 20 || leaf.x > camX + CFG.viewW + 20) continue;
    ctx.save();
    ctx.translate(leaf.x, leaf.y);
    ctx.rotate(Math.sin(world.time * leaf.sway + leaf.phase) * 0.9);
    ctx.fillStyle = leaf.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, leaf.s, leaf.s * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawHud(ctx, game) {
  const { turkey, score, distance } = game;
  // Top bar.
  ctx.fillStyle = 'rgba(30, 20, 12, 0.55)';
  roundRect(ctx, 16, 14, 560, 64, 12);
  ctx.fill();
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${String(score).padStart(6, '0')}`, 34, 42);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#cfe8a8';
  ctx.fillText(`${Math.floor(distance)} m`, 34, 66);
  // Lives as hearts.
  for (let i = 0; i < CFG.lives; i += 1) {
    const hx = 470 + i * 34;
    const hy = 46;
    ctx.fillStyle = i < turkey.lives ? '#e84a4a' : 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.arc(hx - 6, hy - 4, 8, 0, Math.PI * 2);
    ctx.arc(hx + 6, hy - 4, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx - 13, hy - 2);
    ctx.lineTo(hx + 13, hy - 2);
    ctx.lineTo(hx, hy + 12);
    ctx.closePath();
    ctx.fill();
  }
  // Stage + progress bar on the right.
  const stage = stageAt(distance);
  ctx.fillStyle = 'rgba(30, 20, 12, 0.55)';
  roundRect(ctx, CFG.viewW - 396, 14, 380, 64, 12);
  ctx.fill();
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(stage.name.toUpperCase(), CFG.viewW - 34, 42);
  const prog = progressOf(distance);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  roundRect(ctx, CFG.viewW - 362, 54, 312, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#e8a33d';
  roundRect(ctx, CFG.viewW - 362, 54, 312 * prog, 10, 5);
  ctx.fill();
  // Dash cooldown pips under the bar.
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '13px sans-serif';
  const dashReady = turkey.dashCooldown <= 0;
  ctx.fillText(dashReady ? 'DASH READY (Shift)' : 'dash recharging…', CFG.viewW - 34, 76 - 4);

  // SPOTTED warning when the farmer is chasing.
  if (game.farmer.chasing) {
    const pulse = 0.65 + Math.sin(game.time * 8) * 0.35;
    ctx.fillStyle = `rgba(200, 30, 30, ${pulse})`;
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('! SPOTTED — RUN !', CFG.viewW / 2, 130);
  }
  // Stage banner.
  if (game.banner && game.bannerT > 0) {
    const a = Math.min(1, game.bannerT);
    ctx.fillStyle = `rgba(30, 20, 12, ${0.75 * a})`;
    roundRect(ctx, CFG.viewW / 2 - 300, 180, 600, 84, 14);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 233, 184, ${a})`;
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(game.banner, CFG.viewW / 2, 222);
    ctx.fillStyle = `rgba(207, 232, 168, ${a})`;
    ctx.font = '18px sans-serif';
    ctx.fillText(game.bannerHint, CFG.viewW / 2, 250);
  }
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(40, 24, 10, 0.45)';
  ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
  const bob = Math.sin(game.time * 1.6) * 8;
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 76px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GOBBLE DASH', CFG.viewW / 2, 190 + bob);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('The Great Thanksgiving Escape', CFG.viewW / 2, 238 + bob);
  ctx.fillStyle = '#fff6e0';
  ctx.font = '20px sans-serif';
  ctx.fillText('Tom the turkey wakes to the smell of the oven preheating.', CFG.viewW / 2, 300);
  ctx.fillText('Run 1500 metres to the woods — past the farmer, the knives and the kitchen.', CFG.viewW / 2, 330);
  // Start button.
  ctx.fillStyle = '#c0392b';
  roundRect(ctx, CFG.viewW / 2 - 150, 380, 300, 64, 14);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('▶  START THE ESCAPE', CFG.viewW / 2, 421);
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '18px sans-serif';
  ctx.fillText('← → or A / D to run   •   Space / ↑ to jump   •   Shift to dash', CFG.viewW / 2, 490);
  ctx.fillText('Hold ↓ in the corn to hide   •   P pause   •   M mute', CFG.viewW / 2, 518);
  if (game.best > 0) {
    ctx.fillStyle = '#e8a33d';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`Best score so far: ${game.best}`, CFG.viewW / 2, 566);
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.font = '15px sans-serif';
  ctx.fillText('An original game — no turkeys were harmed in the making of this escape.', CFG.viewW / 2, 640);
}

function drawEnd(ctx, game) {
  const escaped = game.state === 'escaped';
  ctx.fillStyle = escaped ? 'rgba(20, 60, 25, 0.55)' : 'rgba(60, 15, 10, 0.55)';
  ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', CFG.viewW / 2, 210);
  ctx.fillStyle = '#fff6e0';
  ctx.font = '24px sans-serif';
  ctx.fillText(
    escaped
      ? 'Tom bursts into the woods, free to gobble another day.'
      : 'The farmer got you — Thanksgiving dinner is served. Almost.',
    CFG.viewW / 2,
    262,
  );
  ctx.fillStyle = 'rgba(30, 20, 12, 0.6)';
  roundRect(ctx, CFG.viewW / 2 - 260, 310, 520, 130, 14);
  ctx.fill();
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`SCORE  ${game.score}`, CFG.viewW / 2, 352);
  ctx.font = '20px sans-serif';
  ctx.fillText(`Distance  ${Math.floor(game.distance)} m   •   Corn  ${game.cornCount}`, CFG.viewW / 2, 388);
  ctx.fillText(`Time  ${game.elapsed.toFixed(1)} s`, CFG.viewW / 2, 416);
  if (game.score > game.best && game.score > 0) {
    ctx.fillStyle = '#e8a33d';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('★ NEW BEST SCORE ★', CFG.viewW / 2, 470);
  }
  ctx.fillStyle = '#c0392b';
  roundRect(ctx, CFG.viewW / 2 - 130, 500, 260, 60, 14);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('↻  RUN AGAIN  (R)', CFG.viewW / 2, 538);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.font = '16px sans-serif';
  ctx.fillText('or press Enter', CFG.viewW / 2, 590);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20, 16, 10, 0.6)';
  ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 52px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', CFG.viewW / 2, CFG.viewH / 2 - 10);
  ctx.fillStyle = '#fff6e0';
  ctx.font = '20px sans-serif';
  ctx.fillText('Press P to keep running', CFG.viewW / 2, CFG.viewH / 2 + 34);
}

// The one entry point the game loop calls each frame. `game` carries the
// turkey, the farmer, the world, the camera and the run state.
export function drawScene(ctx, game) {
  const { world, turkey, farmer, camX, time } = game;
  const stageIdx = Math.min(STAGES.indexOf(stageAt(turkey.metres)), STAGES.length - 1);
  ctx.save();
  drawSky(ctx, stageIdx, time);
  drawClouds(ctx, world, camX);
  drawHills(ctx, stageIdx, camX);
  drawStageScenery(ctx, world, stageAt(turkey.metres), camX, time);
  drawGround(ctx, stageIdx);
  ctx.save();
  ctx.translate(-camX, 0);
  const vis = visibleIn(world, camX);
  for (const ob of vis.obstacles) drawObstacle(ctx, ob, time);
  for (const pk of vis.pickups) drawPickup(ctx, pk, time);
  for (const knife of vis.knives) drawKnife(ctx, knife);
  drawFarmer(ctx, farmer);
  drawTurkey(ctx, turkey, time);
  drawLeaves(ctx, world, camX);
  ctx.restore();
  if (game.state === 'play' || game.state === 'paused') drawHud(ctx, game);
  if (game.state === 'title') drawTitle(ctx, game);
  if (game.state === 'caught' || game.state === 'escaped') drawEnd(ctx, game);
  if (game.state === 'paused') drawPaused(ctx);
  ctx.restore();
}


