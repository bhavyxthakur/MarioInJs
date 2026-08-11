/* ============================================================
   particles.js — spawn/update/draw particles & floating text
   Particles live in WORLD coordinates; draw() shifts by the camera.
   Depends on: core.js, sprites.js
   ============================================================ */
import { C, State, util } from './core.js';
import { Sprites } from './sprites.js';

export const Particles = (function () {
  let list = [];      // rects, coins, confetti
  let texts = [];     // floating "+100" labels

  const spawn = {
    /** White puffs at the player's feet (jump/land). */
    dust(x, y) {
      for (let i = 0; i < 6; i++) {
        list.push({ x: x + (Math.random() - 0.5) * 10, y: y + 4, vx: (Math.random() - 0.5) * 90, vy: -Math.random() * 40, life: 0.35, max: 0.35, size: 3, color: '#e8e8e8', grav: 0, type: 'rect' });
      }
    },
    /** Golden burst (coins, stomps). */
    sparkle(x, y, n) {
      for (let i = 0; i < (n || 8); i++) {
        const a = Math.random() * util.TAU, sp = 60 + Math.random() * 120;
        list.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: 0.5, max: 0.5, size: 3, color: '#ffd800', grav: 300, type: 'rect' });
      }
    },
    /** Brown debris when a brick block is bumped. */
    bump(tx, ty) {
      for (let i = 0; i < 6; i++) {
        list.push({ x: tx * C.TILE + 16 + (Math.random() - 0.5) * 20, y: ty * C.TILE + 6, vx: (Math.random() - 0.5) * 60, vy: -Math.random() * 80, life: 0.4, max: 0.4, size: 4, color: '#c1542f', grav: 400, type: 'rect' });
      }
    },
    /** Coin that pops out of a bumped ? block. */
    coinPop(x, y) {
      list.push({ x, y, vx: 0, vy: -240, life: 0.55, max: 0.55, size: 1, color: '#ffd800', grav: 300, type: 'coin' });
    },
    /** Floating score label (world coords). */
    text(x, y, txt) {
      texts.push({ x, y, txt, life: 0.9, max: 0.9 });
    },
    /** Confetti rain on level clear. */
    confetti() {
      const cols = ['#e52521', '#ffd800', '#3fa52f', '#2f7fe5', '#fff'];
      for (let i = 0; i < 60; i++) {
        list.push({ x: State.cam.x + Math.random() * C.VIEW_W, y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 80, vy: 60 + Math.random() * 90, life: 3, max: 3, size: 5 + Math.random() * 5, color: cols[i % cols.length], grav: 20, type: 'rect', spin: Math.random() * 10 });
      }
    }
  };

  function update(dt) {
    for (let i = list.length - 1; i >= 0; i--) {
      const q = list[i];
      q.life -= dt;
      if (q.life <= 0) { list.splice(i, 1); continue; }
      q.vy += q.grav * dt; q.x += q.vx * dt; q.y += q.vy * dt;
    }
    for (let i = texts.length - 1; i >= 0; i--) {
      const q = texts[i];
      q.life -= dt; q.y -= 34 * dt;
      if (q.life <= 0) texts.splice(i, 1);
    }
  }

  function draw(ctx) {
    ctx.save();
    ctx.translate(-State.cam.x, 0);   // particles are stored in world coordinates
    for (const q of list) {
      const a = util.clamp(q.life / q.max, 0, 1);
      if (q.type === 'coin') {
        ctx.save(); ctx.translate(q.x, q.y); ctx.scale(Math.abs(Math.cos(q.life * 10)), 1);
        ctx.drawImage(Sprites.coin, -8, -8, 16, 16); ctx.restore();
        continue;
      }
      ctx.globalAlpha = a;
      ctx.fillStyle = q.color;
      if (q.spin) { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.life * q.spin); ctx.fillRect(-q.size / 2, -q.size / 2, q.size, q.size); ctx.restore(); }
      else ctx.fillRect(q.x - q.size / 2, q.y - q.size / 2, q.size, q.size);
    }
    ctx.globalAlpha = 1;
    ctx.font = '10px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    for (const q of texts) {
      ctx.globalAlpha = util.clamp(q.life / q.max, 0, 1);
      ctx.fillStyle = '#000'; ctx.fillText(q.txt, q.x + 1, q.y + 1);
      ctx.fillStyle = '#ffd800'; ctx.fillText(q.txt, q.x, q.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function clear() { list = []; texts = []; }

  return { spawn, update, draw, clear };
})();
