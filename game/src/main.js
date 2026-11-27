// Gobble Dash — the game itself. Owns the loop, the run state (title, play,
// paused, caught, escaped), the camera, scoring, collisions between the
// turkey and the farmer/knives/hot tiles, stage banners and the deterministic
// screenshot modes (?shot=title|chase|kitchen|escaped) the maker uses to
// capture the entry's images.
import { CFG, stageAt } from './config.js';
import { Turkey } from './turkey.js';
import { Farmer } from './farmer.js';
import { createWorld, updateWorld } from './world.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { drawScene } from './render.js';

const START_BUTTON = { x: 490, y: 380, w: 300, h: 64 };
const AGAIN_BUTTON = { x: 510, y: 500, w: 260, h: 60 };

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.canvas.width = CFG.viewW;
    this.canvas.height = CFG.viewH;
    this.input = new Input(canvas);
    this.sounds = new SoundBank();
    this.state = 'title';
    this.time = 0;
    this.elapsed = 0;
    this.score = 0;
    this.pickupScore = 0;
    this.distance = 0;
    this.cornCount = 0;
    this.best = 0;
    this.camX = 0;
    this.banner = '';
    this.bannerHint = '';
    this.bannerT = 0;
    this.currentStage = null;
    this.raf = 0;
    this.lastTs = 0;
    this.shotMode = new URLSearchParams(window.location.search).get('shot');
    this.seed = Number(new URLSearchParams(window.location.search).get('seed') || 7);
    this.world = createWorld(this.seed);
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.statusEl = document.getElementById('status');
    this.onKey = () => this.sounds.ensure();
    window.addEventListener('keydown', this.onKey, { once: true });
    window.addEventListener('mousedown', this.onKey, { once: true });
    this.setupShot();
  }

  // Deterministic scenes for screenshots: the title, a farmyard chase, the
  // kitchen at full tilt, and the escaped end screen.
  setupShot() {
    if (!this.shotMode) return;
    if (this.shotMode === 'title') {
      this.state = 'title';
      return;
    }
    if (this.shotMode === 'chase') {
      this.startRun();
      this.turkey.x = this.clearSpot(220 * CFG.metrePx);
      this.turkey.y = CFG.groundY - this.turkey.h;
      this.farmer.x = this.turkey.x - 190;
      this.farmer.y = CFG.groundY - this.farmer.h;
      this.farmer.state = 'chase';
      this.farmer.lastSeenX = this.turkey.cx;
      this.world.knives.push(
        { x: this.turkey.cx + 120, y: 120, vy: 200, state: 'falling', t: 0, spin: 0.6 },
        { x: this.turkey.cx + 260, y: -20, vy: 60, state: 'telegraph', t: 0.5, spin: 0 },
      );
      this.distance = this.turkey.metres;
      this.score = Math.floor(this.distance) * CFG.distanceScore;
      this.currentStage = stageAt(this.distance);
      this.banner = this.currentStage.name;
      this.bannerHint = this.currentStage.hint;
      this.bannerT = 3;
      this.camX = Math.max(0, this.turkey.cx - 420);
      return;
    }
    if (this.shotMode === 'kitchen') {
      this.startRun();
      this.turkey.x = this.clearSpot(1150 * CFG.metrePx);
      this.turkey.y = CFG.groundY - this.turkey.h;
      this.turkey.vx = 300;
      this.farmer.x = this.turkey.x - 320;
      this.farmer.y = CFG.groundY - this.farmer.h;
      this.farmer.state = 'chase';
      this.farmer.lastSeenX = this.turkey.cx;
      this.world.knives.push(
        { x: this.turkey.cx + 90, y: 200, vy: 300, state: 'falling', t: 0, spin: 1.1 },
        { x: this.turkey.cx + 300, y: -20, vy: 60, state: 'telegraph', t: 0.4, spin: 0 },
      );
      this.distance = this.turkey.metres;
      this.score = Math.floor(this.distance) * CFG.distanceScore;
      this.currentStage = stageAt(this.distance);
      this.banner = this.currentStage.name;
      this.bannerHint = this.currentStage.hint;
      this.bannerT = 3;
      this.camX = Math.max(0, this.turkey.cx - 420);
      return;
    }
    if (this.shotMode === 'escaped') {
      this.startRun();
      this.score = 18450;
      this.distance = CFG.finishMetres;
      this.cornCount = 23;
      this.elapsed = 96.4;
      this.state = 'escaped';
      this.best = 18450;
    }
  }

  // Find a patch of ground near `x` with no obstacle on it, so a staged
  // screenshot never parks the turkey inside a hay bale.
  clearSpot(x) {
    let spot = x;
    for (let tries = 0; tries < 20; tries += 1) {
      const blocked = this.world.obstacles.some(
        (ob) => spot + 60 > ob.x - 120 && spot < ob.x + ob.w + 120,
      );
      if (!blocked) return spot;
      spot += 90;
    }
    return spot;
  }

  startRun() {
    this.world = createWorld(this.seed);
    this.turkey.reset();
    this.farmer.reset(this.turkey.x);
    this.state = 'play';
    this.elapsed = 0;
    this.score = 0;
    this.pickupScore = 0;
    this.distance = 0;
    this.cornCount = 0;
    this.camX = 0;
    this.currentStage = stageAt(0);
    this.banner = this.currentStage.name;
    this.bannerHint = this.currentStage.hint;
    this.bannerT = 3;
    this.sounds.gobble();
    this.announce('The escape begins. Run right, jump the fences, dodge the knives.');
  }

  endRun(escaped) {
    this.state = escaped ? 'escaped' : 'caught';
    if (this.score > this.best) this.best = this.score;
    try {
      const stored = Number(window.localStorage.getItem('gobble-dash-best') || 0);
      if (this.score > stored) window.localStorage.setItem('gobble-dash-best', String(this.score));
      this.best = Math.max(this.best, stored, this.score);
    } catch (err) {
      // Storage may be unavailable; the in-memory best still stands.
    }
    if (escaped) this.sounds.win();
    else this.sounds.lose();
    this.announce(
      escaped
        ? `Escaped! Final score ${this.score}.`
        : `Caught! Final score ${this.score}. Press R to run again.`,
    );
  }

  announce(text) {
    if (this.statusEl) this.statusEl.textContent = text;
  }

  start() {
    try {
      this.best = Number(window.localStorage.getItem('gobble-dash-best') || 0);
    } catch (err) {
      this.best = 0;
    }
    this.input.attach();
    this.lastTs = performance.now();
    const loop = (ts) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      this.frame(dt);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  frame(dt) {
    this.time += dt;
    if (this.bannerT > 0) this.bannerT -= dt;
    this.input.beginFrame();

    if (this.input.mutePressed) {
      this.sounds.ensure();
      const muted = this.sounds.toggleMute();
      this.announce(muted ? 'Sound off.' : 'Sound on.');
    }

    if (this.state === 'title') {
      if (this.input.startPressed || this.input.clickedRect(START_BUTTON)) {
        this.sounds.ensure();
        this.startRun();
      }
    } else if (this.state === 'play') {
      if (this.input.pausePressed) {
        this.state = 'paused';
        this.announce('Paused. Press P to keep running.');
      } else if (this.shotMode) {
        // A screenshot scene stays frozen: the chase, the knives and the
        // farmer hold their pose while the page is captured.
      } else {
        this.updatePlay(dt);
      }
    } else if (this.state === 'paused') {
      if (this.input.pausePressed) {
        this.state = 'play';
        this.announce('Running again.');
      }
    } else if (this.state === 'caught' || this.state === 'escaped') {
      if (this.input.restartPressed || this.input.clickedRect(AGAIN_BUTTON)) {
        this.sounds.ensure();
        this.startRun();
      }
    }

    drawScene(this.ctx, this);
    this.input.endFrame();
  }

  updatePlay(dt) {
    this.elapsed += dt;
    const wasChasing = this.farmer.chasing;
    this.turkey.update(dt, this.input, this.world);
    this.farmer.update(dt, this.turkey, this.world);
    if (this.farmer.chasing && !wasChasing) {
      this.sounds.spotted();
      this.announce('Spotted! The farmer is chasing you!');
    }

    const events = { pickups: [], knifeHits: [] };
    updateWorld(this.world, dt, this.turkey, this.farmer, events);
    for (const pk of events.pickups) {
      if (pk.kind === 'corn') {
        this.pickupScore += CFG.cornScore;
        this.cornCount += 1;
        this.sounds.pickup();
      } else if (pk.kind === 'feather') {
        this.pickupScore += CFG.featherScore;
        this.sounds.feather();
      } else {
        this.turkey.lives = Math.min(CFG.lives, this.turkey.lives + 1);
        this.sounds.feather();
        this.announce('Pumpkin pie! A life back.');
      }
    }
    for (const knife of events.knifeHits) {
      this.sounds.knife();
      this.hurtTurkey(knife.x);
    }

    // Hot stove tiles in the kitchen cost a life on touch.
    if (this.world.hotAt(this.turkey.cx, this.turkey.y + this.turkey.h - 4) && this.turkey.onGround) {
      if (this.turkey.invulnerable <= 0) {
        this.sounds.sizzle();
        this.hurtTurkey(this.turkey.cx - 60);
      }
    }

    // The farmer catching the turkey costs a life — then he loses the trail
    // in the scuffle and drops back to searching, so the player gets room.
    const overlapX = this.turkey.x < this.farmer.x + this.farmer.w && this.turkey.x + this.turkey.w > this.farmer.x;
    const overlapY = this.turkey.y < this.farmer.y + this.farmer.h && this.turkey.y + this.turkey.h > this.farmer.y + 20;
    if (overlapX && overlapY && !this.turkey.dead && this.turkey.invulnerable <= 0) {
      this.hurtTurkey(this.farmer.cx);
      this.farmer.state = 'search';
      this.farmer.searchTimer = CFG.searchTime;
      // He looks the wrong way after the scuffle, so the player gets a
      // real head start instead of an instant re-catch.
      this.farmer.lastSeenX = this.turkey.cx - 300;
    }
    if (this.turkey.dead) {
      this.endRun(false);
      return;
    }

    // Distance and score tick up with the run: ten points a metre, plus
    // whatever the pickups added.
    this.distance = Math.max(this.distance, this.turkey.metres);
    this.score = this.pickupScore + Math.floor(this.distance) * CFG.distanceScore;

    // Stage banners as the escape moves on.
    const stage = stageAt(this.distance);
    if (this.currentStage && stage.key !== this.currentStage.key) {
      this.currentStage = stage;
      this.banner = stage.name;
      this.bannerHint = stage.hint;
      this.bannerT = 3;
      this.sounds.tick();
      this.announce(`${stage.name}. ${stage.hint}`);
    }

    // Freedom: reach the end of the woods.
    if (this.distance >= CFG.finishMetres) {
      this.endRun(true);
      return;
    }

    // The camera follows the turkey, keeping it left of centre.
    const target = Math.max(0, this.turkey.cx - 420);
    this.camX += (target - this.camX) * Math.min(1, dt * 6);
  }

  hurtTurkey(fromX) {
    const alive = this.turkey.hurt(fromX);
    if (!alive) return;
    this.sounds.hurt();
    this.announce(`Ouch! ${this.turkey.lives} ${this.turkey.lives === 1 ? 'life' : 'lives'} left.`);
  }
}

// Boot the game when the page loads. The instance is also reachable as
// window.__game so automated play-tests can drive and inspect it.
const canvas = document.getElementById('game');
if (canvas) {
  const game = new Game(canvas);
  window.__game = game;
  game.start();
}

