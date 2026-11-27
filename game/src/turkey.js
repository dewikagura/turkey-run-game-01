// Tom the turkey — the player. A simple platformer body: run, jump (with
// coyote time and a buffered jump), dash, and hide inside corn or haystacks
// while holding DOWN. The turkey only ever moves on the world's flat ground
// line; obstacles are boxes it can land on or bump into.
import { CFG } from './config.js';

export class Turkey {
  constructor() {
    this.w = 54;
    this.h = 62;
    this.reset();
  }

  reset() {
    this.x = 600;
    this.y = CFG.groundY - this.h;
    this.vx = 0;
    this.vy = 0;
    this.onGround = true;
    this.facing = 1;
    this.lives = CFG.lives;
    this.invulnerable = 0;
    this.dashTime = 0;
    this.dashCooldown = 0;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumpAge = 0;
    this.hidden = false;
    this.hiding = false;
    this.walkPhase = 0;
    this.dead = false;
  }

  get cx() {
    return this.x + this.w / 2;
  }

  get cy() {
    return this.y + this.h / 2;
  }

  get metres() {
    return Math.max(0, this.cx / CFG.metrePx);
  }

  // Lose a life with a knockback away from `fromX`. Returns false when the
  // turkey has no lives left.
  hurt(fromX) {
    if (this.invulnerable > 0 || this.dead) return this.lives > 0;
    this.lives -= 1;
    this.invulnerable = CFG.hurtInvulnerable;
    this.vy = -520;
    this.vx = this.cx < fromX ? -340 : 340;
    this.onGround = false;
    if (this.lives <= 0) this.dead = true;
    return this.lives > 0;
  }

  update(dt, input, world) {
    if (this.dead) return;
    if (this.invulnerable > 0) this.invulnerable -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;

    const wantLeft = input.left ? -1 : 0;
    const wantRight = input.right ? 1 : 0;
    const move = wantLeft + wantRight;

    // Hiding: hold DOWN while overlapping a corn clump or a haystack.
    this.hiding = false;
    if (input.down && this.onGround) {
      const cover = world.coverAt(this.cx, this.cy);
      if (cover) {
        this.hidden = true;
        this.hiding = true;
      }
    }
    if (!this.hiding && !input.down) this.hidden = false;

    // Horizontal movement.
    if (this.dashTime > 0) {
      this.dashTime -= dt;
      this.vx = this.facing * CFG.dashSpeed;
    } else if (this.hidden) {
      this.vx = 0;
    } else if (move !== 0) {
      this.facing = move;
      const accel = this.onGround ? CFG.runAccel : CFG.airAccel;
      this.vx += move * accel * dt;
      const cap = this.onGround ? CFG.runMax : CFG.runMax * 0.94;
      if (this.vx > cap) this.vx = cap;
      if (this.vx < -cap) this.vx = -cap;
    } else if (this.onGround) {
      // Friction on the ground.
      const stop = CFG.runAccel * 1.6 * dt;
      if (Math.abs(this.vx) <= stop) this.vx = 0;
      else this.vx -= Math.sign(this.vx) * stop;
    }

    // Dash on a fresh press, only while moving and off cooldown.
    if (input.dashPressed && this.dashCooldown <= 0 && move !== 0 && !this.hidden) {
      this.dashTime = CFG.dashTime;
      this.dashCooldown = CFG.dashCooldown;
      this.facing = move;
    }

    // Jump: coyote time plus an input buffer, so jumps feel fair.
    if (this.onGround) this.coyote = CFG.coyote;
    else this.coyote -= dt;
    if (input.jumpPressed) this.jumpBuffer = CFG.jumpBuffer;
    else this.jumpBuffer -= dt;
    if (this.jumpBuffer > 0 && this.coyote > 0 && !this.hidden) {
      this.vy = CFG.jumpVel;
      this.onGround = false;
      this.coyote = 0;
      this.jumpBuffer = 0;
      this.jumpAge = 0;
    }
    // A short hop when the jump key is released early — but only after the
    // turkey has risen for a moment, so even the quickest tap clears a
    // fence. Without the delay a 2 ms tap was cut to a 20 px hop and the
    // turkey could never get past the first fence.
    if (!this.onGround) this.jumpAge += dt;
    if (!input.jumpHeld && this.vy < -320 && this.jumpAge > 0.12) this.vy = -320;

    // Gravity and integration.
    this.vy += CFG.gravity * dt;
    if (this.vy > 1500) this.vy = 1500;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.x < 0) {
      this.x = 0;
      if (this.vx < 0) this.vx = 0;
    }

    // Land on the ground line.
    const ground = world.groundHeightAt(this.cx);
    if (this.y + this.h >= ground) {
      this.y = ground - this.h;
      this.vy = 0;
      this.onGround = true;
    }

    // Obstacles: land on top, or get pushed back at the side.
    for (const ob of world.obstaclesNear(this.x - 40, this.x + this.w + 40)) {
      if (!ob.solid) continue;
      const top = CFG.groundY - ob.h;
      const overlapX = this.x < ob.x + ob.w && this.x + this.w > ob.x;
      const overlapY = this.y < CFG.groundY && this.y + this.h > top;
      if (!overlapX || !overlapY) continue;
      const prevBottom = this.y + this.h - this.vy * dt;
      if (prevBottom <= top + 14 && this.vy >= 0) {
        this.y = top - this.h;
        this.vy = 0;
        this.onGround = true;
      } else if (this.vx > 0 && this.x + this.w - ob.x < 30) {
        this.x = ob.x - this.w;
        this.vx = 0;
      } else if (this.vx < 0 && ob.x + ob.w - this.x < 30) {
        this.x = ob.x + ob.w;
        this.vx = 0;
      }
    }

    // Mud slows the turkey down.
    if (world.mudAt(this.cx, this.y + this.h - 4)) {
      this.vx *= 1 - Math.min(1, 2.2 * dt);
    }

    this.walkPhase += Math.abs(this.vx) * dt * 0.045;
  }

  // A small rectangle the renderer uses for the dash trail.
  get dashing() {
    return this.dashTime > 0;
  }

  get blink() {
    // Flicker while invulnerable after a hit.
    return this.invulnerable > 0 && Math.floor(this.invulnerable * 12) % 2 === 0;
  }
}

