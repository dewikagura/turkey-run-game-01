// The farmer — Tom's pursuer. He patrols the farm, chases when he spots the
// turkey in the open, and searches the last place he saw it when the trail
// goes cold. He is a little slower than a dashing turkey but faster than a
// walking one, so the chase stays tense without being unfair.
import { CFG } from './config.js';

export class Farmer {
  constructor() {
    this.w = 56;
    this.h = 96;
    this.reset(0);
  }

  reset(turkeyX) {
    this.x = turkeyX - 380;
    this.y = CFG.groundY - this.h;
    this.vx = 0;
    this.vy = 0;
    this.state = 'patrol';
    this.facing = 1;
    this.patrolDir = 1;
    this.patrolAnchor = this.x;
    this.lastSeenX = this.x;
    this.loseTimer = 0;
    this.searchTimer = 0;
    this.walkPhase = 0;
    this.spotFlash = 0;
    this.onGround = true;
  }

  get cx() {
    return this.x + this.w / 2;
  }

  // Can the farmer see the turkey right now? Hiding in corn or hay breaks
  // the line of sight, as does being far above or below him.
  canSee(turkey, world) {
    if (turkey.hidden || turkey.dead) return false;
    const dx = turkey.cx - this.cx;
    if (Math.abs(dx) > CFG.sightRange) return false;
    if (Math.abs(turkey.cy - (this.y + this.h / 2)) > 170) return false;
    if (world.coverBetween(this.cx, turkey.cx, this.y + 40)) return false;
    return true;
  }

  update(dt, turkey, world) {
    if (this.spotFlash > 0) this.spotFlash -= dt;
    const sees = this.canSee(turkey, world);

    if (this.state === 'patrol') {
      // A turkey flashing from a recent hit is not worth chasing yet — the
      // farmer lets it go and the player gets a breath to recover.
      if (sees && turkey.invulnerable <= 0) {
        this.state = 'chase';
        this.spotFlash = 0.9;
        this.lastSeenX = turkey.cx;
      } else {
        // Stroll back and forth around the anchor point.
        this.vx = this.patrolDir * CFG.farmerPatrol;
        this.x += this.vx * dt;
        if (this.x > this.patrolAnchor + 260) this.patrolDir = -1;
        if (this.x < this.patrolAnchor - 260) this.patrolDir = 1;
        this.facing = this.patrolDir;
      }
    }

    if (this.state === 'chase') {
      if (sees) {
        this.lastSeenX = turkey.cx;
        this.loseTimer = 0;
      } else {
        this.loseTimer += dt;
        if (this.loseTimer > CFG.sightLoseTime) {
          this.state = 'search';
          this.searchTimer = CFG.searchTime;
        }
      }
      // Run at the turkey, hopping small obstacles in the way.
      const dir = turkey.cx > this.cx ? 1 : -1;
      this.facing = dir;
      this.vx = dir * CFG.farmerChase;
      this.x += this.vx * dt;
      const bump = world.obstacleAhead(this, dir);
      if (bump && this.onGround) {
        this.vy = -760;
        this.onGround = false;
      }
    }

    if (this.state === 'search') {
      this.searchTimer -= dt;
      const dx = this.lastSeenX - this.cx;
      if (Math.abs(dx) > 24) {
        const dir = dx > 0 ? 1 : -1;
        this.facing = dir;
        this.vx = dir * CFG.farmerSearch;
        this.x += this.vx * dt;
      } else {
        this.vx = 0;
        // Look around: turn, sniff the air, then give up.
        this.facing = Math.floor(this.searchTimer * 2) % 2 === 0 ? 1 : -1;
      }
      if (sees && turkey.invulnerable <= 0) {
        this.state = 'chase';
        this.spotFlash = 0.9;
      } else if (this.searchTimer <= 0) {
        this.state = 'patrol';
        this.patrolAnchor = this.x;
        this.patrolDir = this.facing;
      }
    }

    // Gravity and the ground line.
    this.vy += CFG.gravity * dt;
    this.y += this.vy * dt;
    const ground = world.groundHeightAt(this.cx);
    if (this.y + this.h >= ground) {
      this.y = ground - this.h;
      this.vy = 0;
      this.onGround = true;
    }
    if (this.x < 0) this.x = 0;

    this.walkPhase += Math.abs(this.vx) * dt * 0.05;
  }

  get chasing() {
    return this.state === 'chase';
  }

  // How far behind the turkey the farmer is, in metres — the renderer shows
  // a warning when he gets close.
  gapMetres(turkey) {
    return Math.abs(turkey.cx - this.cx) / CFG.metrePx;
  }
}

