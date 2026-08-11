/* ============================================================
   entities.js — player physics, goomba AI, hazards, goal
   Mutates State (player, world, score, coins) and returns
   gameplay events ('died' | 'clear') so main.js can drive the
   state machine. Depends on: core.js, audio.js, particles.js,
   input.js (reads Input.keys at runtime).
   ============================================================ */
import { C, State, util } from './core.js';
import { Audio } from './audio.js';
import { Particles } from './particles.js';
import { Input } from './input.js';

export const Entities = (function () {
  const G = State;
  const sfx = Audio.play;
  const P = Particles;
  let onShake = () => {};   // wired by main.js to screen-shake

  // ===================== helpers =====================

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function collideX(p) {
    const top = Math.floor(p.y / C.TILE), bottom = Math.floor((p.y + p.h - 1) / C.TILE);
    if (p.vx > 0) {
      const right = Math.floor((p.x + p.w) / C.TILE);
      for (let ty = top; ty <= bottom; ty++) {
        if (util.solidAt(G.world, right, ty)) { p.x = right * C.TILE - p.w - 0.01; p.vx = 0; break; }
      }
    } else if (p.vx < 0) {
      const left = Math.floor(p.x / C.TILE);
      for (let ty = top; ty <= bottom; ty++) {
        if (util.solidAt(G.world, left, ty)) { p.x = (left + 1) * C.TILE + 0.01; p.vx = 0; break; }
      }
    }
  }

  function collideY(p, dt) {
    p.onGround = false; p.hitHead = false; p.headRow = -1;
    const left = Math.floor(p.x / C.TILE), right = Math.floor((p.x + p.w - 1) / C.TILE);
    p.y += p.vy * dt;
    if (p.vy > 0) {
      const bottom = Math.floor((p.y + p.h) / C.TILE);
      for (let tx = left; tx <= right; tx++) {
        if (util.solidAt(G.world, tx, bottom)) { p.y = bottom * C.TILE - p.h; p.vy = 0; p.onGround = true; break; }
      }
    } else if (p.vy < 0) {
      const top2 = Math.floor(p.y / C.TILE);
      for (let tx = left; tx <= right; tx++) {
        if (util.solidAt(G.world, tx, top2)) {
          p.y = (top2 + 1) * C.TILE + 0.01; p.vy = 0; p.hitHead = true; p.headRow = top2; break;
        }
      }
    }
  }

  // ===================== enemies =====================

  function updateEnemy(e, dt) {
    if (e.squish > 0) {
      e.squish -= dt;
      if (e.squish <= 0) e.dead = true;   // a squished goomba stays squished
      return;
    }
    e.t += dt;
    // vertical: gravity onto whatever is below
    e.vy = Math.min(e.vy + C.GRAV * dt, C.MAX_FALL);
    e.y += e.vy * dt;
    const below = Math.floor((e.y + e.h) / C.TILE);
    const lx = Math.floor(e.x / C.TILE), rx = Math.floor((e.x + e.w - 1) / C.TILE);
    for (let tx = lx; tx <= rx; tx++) {
      if (util.solidAt(G.world, tx, below)) { e.y = below * C.TILE - e.h; e.vy = 0; break; }
    }
    // horizontal: bounce off walls
    e.x += e.vx * dt;
    const front = e.vx > 0 ? Math.floor((e.x + e.w) / C.TILE) : Math.floor(e.x / C.TILE);
    const frontTy = Math.floor((e.y + e.h - 1) / C.TILE);
    if (util.solidAt(G.world, front, frontTy)) { e.vx *= -1; e.x += e.vx * dt; }
    // turn around at ledges so goombas never walk into pits
    const feetRow = Math.floor((e.y + e.h - 1) / C.TILE);
    const aheadTx = e.vx > 0 ? Math.floor((e.x + e.w + 1) / C.TILE) : Math.floor((e.x - 1) / C.TILE);
    let hasGround;
    if (feetRow + 1 < G.world.h) hasGround = util.solidAt(G.world, aheadTx, feetRow + 1);
    else hasGround = util.solidAt(G.world, aheadTx, feetRow);
    if (!hasGround) e.vx *= -1;
  }

  function updateEnemies(dt) {
    for (const e of G.world.goombas) {
      if (e.dead) continue;
      if (e.x < G.cam.x - 500 || e.x > G.cam.x + C.VIEW_W + 500) continue;
      updateEnemy(e, dt);
    }
  }

  // ===================== death =====================

  /** Set up the classic death animation (spin up, fall away). */
  function die() {
    G.player.vy = -820; G.player.vx = 0;
    G.world.goombas.forEach((g) => { g.vx = 0; });
    sfx.die();
    onShake(6);
  }

  // ===================== main gameplay step =====================

  /**
   * Advance player + enemies by dt.
   * @returns {string|null} 'died' | 'clear' | null (an event for main.js)
   */
  function update(dt) {
    const p = G.player, world = G.world;
    const keys = Input.keys;

    // ---- movement input
    p.vx = (keys.right ? C.MOVE : 0) - (keys.left ? C.MOVE : 0);
    if (p.vx !== 0) p.facing = p.vx > 0 ? 1 : -1;

    // ---- jumping (buffered + coyote time; buffer set by Input via main.js)
    p.jbuff = Math.max(0, p.jbuff - dt);
    p.coyote = p.onGround ? 0.1 : Math.max(0, p.coyote - dt);
    if (p.jbuff > 0 && (p.onGround || p.coyote > 0)) {
      p.vy = C.JUMP_V; p.onGround = false; p.coyote = 0; p.jbuff = 0;
      P.spawn.dust(p.x + p.w / 2, p.y + p.h);
      sfx.jump();
    }

    // ---- physics
    p.vy = Math.min(p.vy + C.GRAV * dt, C.MAX_FALL);
    p.x += p.vx * dt;          // apply horizontal movement, then resolve collisions
    collideX(p);
    collideY(p, dt);           // vertical movement is applied inside collideY

    // ---- walk-cycle animation
    if (p.onGround) p.animT += Math.abs(p.vx) * dt * 0.09;
    else p.animT += dt;

    // ---- head bumps (hit ? block → coin, brick → debris)
    if (p.hitHead) {
      const bx = Math.floor((p.x + p.w / 2) / C.TILE);
      const by = p.headRow;
      if (bx >= 0 && bx < world.w && by >= 0 && by < world.h) {
        const c = world.grid[by][bx];
        if (c === '?') {
          world.grid[by][bx] = 'U';
          P.spawn.coinPop(bx * C.TILE + 16, by * C.TILE);
          G.score += 100;
          sfx.coin();
          P.spawn.text(bx * C.TILE + 16, by * C.TILE, '+100');
        } else if (c === 'B') {
          P.spawn.bump(bx, by);
          sfx.bump();
        }
      }
    }

    // ---- spikes kill on touch
    for (const s of world.spikes) {
      if (rectsOverlap(p, s)) { die(); return 'died'; }
    }

    // ---- goombas: stomp or die
    for (const e of world.goombas) {
      if (e.dead || e.squish > 0) continue;
      if (!rectsOverlap(p, e)) continue;
      // allow one frame of fall travel so landing on a goomba reliably stomps
      const stomp = p.vy > 60 && (p.y + p.h) - e.y < 16 + Math.abs(p.vy) * dt;
      if (stomp) {
        e.squish = 0.4;
        p.vy = -430;
        G.score += 200;
        sfx.stomp();
        P.spawn.sparkle(e.x + e.w / 2, e.y + 6, 6);
        P.spawn.text(e.x + e.w / 2, e.y, '+200');
        onShake(2);
      } else { die(); return 'died'; }
    }

    // ---- coins
    for (const c of world.coins) {
      if (c.taken) continue;
      const cy = c.y + Math.sin(G.time * 4 + c.t) * 3;
      if (Math.abs(p.x + p.w / 2 - c.x) < 22 && Math.abs(p.y + p.h / 2 - cy) < 22) {
        c.taken = true; G.coinsCollected++;
        G.score += 100;
        sfx.coin();
        P.spawn.sparkle(c.x, cy, 5);
        P.spawn.text(c.x, cy, '+100');
      }
    }

    // ---- fell into a pit
    if (p.y > C.VIEW_H + 140) { die(); return 'died'; }

    // ---- goal flag (grab it on the ground or mid-jump, then slide down)
    if (p.x + p.w > world.flagX - 4 && p.y + p.h > world.startY + 32 - 176) {
      p.vx = 0; p.x = world.flagX - p.w + 2;
      sfx.flag();
      return 'clear';
    }

    updateEnemies(dt);
    return null;
  }

  /** Death animation: simple gravity, no collisions (main.js drives the state). */
  function updateDying(dt) {
    const p = G.player;
    p.vy = Math.min(p.vy + C.GRAV * dt, C.MAX_FALL);
    p.y += p.vy * dt;
  }

  /** Flag-pole slide down to the ground. */
  function updateClear(dt) {
    const p = G.player, world = G.world;
    const poleTop = world.startY + 32 - 172;
    if (p.y < poleTop) p.y = poleTop;
    p.y = Math.min(p.y + 260 * dt, world.startY);
  }

  return {
    update,
    updateDying,
    updateClear,
    setShakeHandler(fn) { onShake = fn; }
  };
})();
