/* ============================================================
   render.js — all canvas drawing
   Pure-ish draw helpers plus composite functions that read the
   live state from State (world, player, camera, time).
   Depends on: core.js, sprites.js, levels.js
   ============================================================ */
import { C, State } from './core.js';
import { Sprites } from './sprites.js';
import { Levels } from './levels.js';

export const Render = (function () {
  const SPR = Sprites;

  // ---- background themes per level ----
  const BGS = {
    plains: { skyTop: '#5c94fc', skyBot: '#a8d4ff', hill: '#3fa52f', hillFar: '#6fc65a', cloud: '#ffffff', stars: false },
    cave:   { skyTop: '#0e0a20', skyBot: '#2a1b4a', hill: '#2c2158', hillFar: '#3c2d6e', cloud: '#4a3a6e', stars: true },
    sky:    { skyTop: '#1b1240', skyBot: '#ff8a5c', hill: '#4a2a6a', hillFar: '#7a4a92', cloud: '#ffc9b0', stars: true }
  };

  // ===================== background =====================

  function drawSky(ctx, bg, t, camX) {
    const g = ctx.createLinearGradient(0, 0, 0, C.VIEW_H);
    g.addColorStop(0, bg.skyTop); g.addColorStop(1, bg.skyBot);
    ctx.fillStyle = g; ctx.fillRect(0, 0, C.VIEW_W, C.VIEW_H);

    if (bg.stars) {
      for (let i = 0; i < 46; i++) {
        const x = ((i * 137 + 53) - camX * 0.06) % (C.VIEW_W + 60);
        const sx = x < -30 ? x + C.VIEW_W + 60 : x;
        const sy = (i * 97 + 31) % 200;
        const a = 0.35 + 0.35 * Math.sin(t * 2 + i * 1.7);
        ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')';
        ctx.fillRect(sx, sy, 2, 2);
      }
    }
    // clouds (parallax)
    ctx.fillStyle = bg.cloud;
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 217 + 60) - camX * 0.15) % (C.VIEW_W + 320);
      const sx = cx - 160;
      const sy = 40 + (i * 53) % 110;
      const s = 0.7 + (i % 3) * 0.3;
      cloud(ctx, sx, sy, s);
    }
    farHills(ctx, bg, camX * 0.18);
    nearHills(ctx, bg, camX * 0.35);
  }

  function cloud(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.arc(26, 4, 18, 0, Math.PI * 2);
    ctx.arc(52, 0, 22, 0, Math.PI * 2);
    ctx.arc(26, -14, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function farHills(ctx, bg, off) {
    ctx.fillStyle = bg.hillFar;
    for (let wx = Math.floor(off / 520) * 520 - 260; wx < off + C.VIEW_W + 260; wx += 520) {
      const sx = wx - off;
      ctx.beginPath(); ctx.arc(sx, C.GROUND_Y, 250, Math.PI, 0); ctx.fill();
    }
  }

  function nearHills(ctx, bg, off) {
    ctx.fillStyle = bg.hill;
    for (let wx = Math.floor(off / 430) * 430 - 215; wx < off + C.VIEW_W + 215; wx += 430) {
      const sx = wx - off;
      ctx.beginPath(); ctx.arc(sx, C.GROUND_Y, 165, Math.PI, 0); ctx.fill();
    }
  }

  /** Dirt + grass strip used on the menu background. */
  function drawGroundStrip(ctx) {
    ctx.fillStyle = '#b5651d';
    ctx.fillRect(0, C.GROUND_Y, C.VIEW_W, C.VIEW_H - C.GROUND_Y);
    ctx.fillStyle = '#8a4a12';
    for (let i = 0; i < 40; i++) ctx.fillRect((i * 37) % C.VIEW_W, C.GROUND_Y + 12 + ((i * 13) % 100), 3, 3);
    ctx.fillStyle = '#4fbf2f';
    ctx.fillRect(0, C.GROUND_Y, C.VIEW_W, 12);
    ctx.fillStyle = '#8fe04f';
    ctx.fillRect(0, C.GROUND_Y, C.VIEW_W, 4);
  }

  // ===================== tiles =====================

  function drawGroundBlock(ctx, x, y, top) {
    ctx.fillStyle = '#b5651d'; ctx.fillRect(x, y, C.TILE, C.TILE);
    ctx.fillStyle = '#8a4a12';
    ctx.fillRect(x + 6, y + 8, 3, 3); ctx.fillRect(x + 20, y + 18, 3, 3); ctx.fillRect(x + 12, y + 26, 3, 3);
    ctx.fillStyle = '#6b3a0e'; ctx.fillRect(x, y + C.TILE - 3, C.TILE, 3);
    if (top) {
      ctx.fillStyle = '#4fbf2f'; ctx.fillRect(x - 2, y, C.TILE + 4, 12);
      ctx.fillStyle = '#8fe04f'; ctx.fillRect(x - 2, y, C.TILE + 4, 4);
      ctx.fillStyle = '#2e7d1e'; ctx.fillRect(x - 2, y + 12, C.TILE + 4, 2);
    }
  }

  function drawStone(ctx, x, y) {
    ctx.fillStyle = '#9c9c9c'; ctx.fillRect(x, y, C.TILE, C.TILE);
    ctx.fillStyle = '#d4d4d4'; ctx.fillRect(x, y, C.TILE, 4); ctx.fillRect(x, y, 4, C.TILE);
    ctx.fillStyle = '#6c6c6c'; ctx.fillRect(x, y + C.TILE - 4, C.TILE, 4); ctx.fillRect(x + C.TILE - 4, y, 4, C.TILE);
    ctx.fillStyle = '#b8b8b8'; ctx.fillRect(x + 6, y + 8, 6, 6);
  }

  function drawBrick(ctx, x, y) {
    ctx.fillStyle = '#c1542f'; ctx.fillRect(x, y, C.TILE, C.TILE);
    ctx.fillStyle = '#7c2d14';
    ctx.fillRect(x, y + 10, C.TILE, 3); ctx.fillRect(x, y + 21, C.TILE, 3);
    ctx.fillRect(x + 15, y, 3, 10); ctx.fillRect(x + 7, y + 13, 3, 8); ctx.fillRect(x + 23, y + 13, 3, 8);
    ctx.fillStyle = '#e07850'; ctx.fillRect(x + 1, y + 1, 5, 2); ctx.fillRect(x + 18, y + 12, 5, 2);
  }

  function drawQ(ctx, x, y, t) {
    const pulse = 1 + 0.08 * Math.sin(t * 6);
    ctx.save(); ctx.translate(x + C.TILE / 2, y + C.TILE / 2); ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffb300'; ctx.fillRect(-16, -16, 32, 32);
    ctx.fillStyle = '#7c4a00';
    ctx.fillRect(-16, -16, 32, 3); ctx.fillRect(-16, -16, 3, 32); ctx.fillRect(-16, 13, 32, 3); ctx.fillRect(13, -16, 3, 32);
    ctx.fillStyle = '#7c4a00'; ctx.fillRect(-12, -12, 5, 5); ctx.fillRect(7, -12, 5, 5); ctx.fillRect(-12, 7, 5, 5); ctx.fillRect(7, 7, 5, 5);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 1);
    ctx.restore();
  }

  function drawUsed(ctx, x, y) {
    ctx.fillStyle = '#a06a30'; ctx.fillRect(x, y, C.TILE, C.TILE);
    ctx.fillStyle = '#7c4a1c';
    ctx.fillRect(x, y, C.TILE, 3); ctx.fillRect(x, y, 3, C.TILE); ctx.fillRect(x, y + C.TILE - 3, C.TILE, 3); ctx.fillRect(x + C.TILE - 3, y, 3, C.TILE);
    ctx.fillStyle = '#6b3a12'; ctx.fillRect(x + 8, y + 8, 16, 16);
  }

  function drawPipe(ctx, x, y, top) {
    const bodyX = x + 6, bodyW = C.TILE - 12;
    ctx.fillStyle = '#2e9e45'; ctx.fillRect(bodyX, y, bodyW, C.TILE);
    ctx.fillStyle = '#5ed673'; ctx.fillRect(bodyX, y, 7, C.TILE);
    ctx.fillStyle = '#1f6e2f'; ctx.fillRect(bodyX + bodyW - 7, y, 7, C.TILE);
    ctx.fillStyle = '#0d3a16'; ctx.fillRect(bodyX, y + C.TILE - 3, bodyW, 3);
    if (top) {
      ctx.fillStyle = '#0d3a16'; ctx.fillRect(x - 5, y, C.TILE + 10, 5);
      ctx.fillStyle = '#2e9e45'; ctx.fillRect(x - 5, y + 5, C.TILE + 10, 11);
      ctx.fillStyle = '#5ed673'; ctx.fillRect(x - 5, y + 5, 8, 11);
      ctx.fillStyle = '#1f6e2f'; ctx.fillRect(x + C.TILE - 3, y + 5, 8, 11);
    }
  }

  function drawSpike(ctx, x, y) {
    ctx.fillStyle = '#c8c8c8';
    ctx.beginPath(); ctx.moveTo(x + 2, y + C.TILE); ctx.lineTo(x + 8, y + 4); ctx.lineTo(x + 16, y + C.TILE); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 14, y + C.TILE); ctx.lineTo(x + 24, y + 4); ctx.lineTo(x + 30, y + C.TILE); ctx.fill();
    ctx.fillStyle = '#8a8a8a';
    ctx.fillRect(x + 2, y + C.TILE - 3, 28, 3);
  }

  function drawFlag(ctx, flagX, groundY, t) {
    const px = flagX - 3;
    // pole
    ctx.fillStyle = '#3a3a4a'; ctx.fillRect(px + 1, groundY - 172, 4, 172);
    ctx.fillStyle = '#e8e8f0'; ctx.fillRect(px, groundY - 172, 2, 172);
    // gold ball
    ctx.fillStyle = '#ffd800'; ctx.beginPath(); ctx.arc(flagX, groundY - 178, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff2b0'; ctx.beginPath(); ctx.arc(flagX - 2, groundY - 180, 3, 0, Math.PI * 2); ctx.fill();
    // waving flag
    const wave = Math.sin(t * 5) * 3;
    ctx.fillStyle = '#3fa52f';
    ctx.beginPath();
    ctx.moveTo(px + 5, groundY - 172);
    ctx.lineTo(px + 5, groundY - 130);
    ctx.lineTo(px + 52 + wave, groundY - 151);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8f7e0';
    ctx.beginPath(); ctx.arc(px + 18, groundY - 158, 4, 0, Math.PI * 2); ctx.fill();
    // checker base
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillStyle = (r + c) % 2 ? '#d8d8e0' : '#9898a8';
        ctx.fillRect(flagX - 24 + c * 16, groundY - 12 + r * 12, 16, 12);
      }
    }
  }

  // ===================== composite draws =====================

  /** The full level view: sky, tiles, flag pole, coins. */
  function drawWorld(ctx) {
    const world = State.world, camX = State.cam.x, t = State.time;
    drawSky(ctx, BGS[world.bg], t, camX);

    // visible tile range
    const tx0 = Math.max(0, Math.floor(camX / C.TILE) - 1);
    const tx1 = Math.min(world.w - 1, Math.ceil((camX + C.VIEW_W) / C.TILE) + 1);

    for (let ty = 0; ty < world.h; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        const c = world.grid[ty][tx];
        if (c === '.') continue;
        const x = tx * C.TILE - camX, y = ty * C.TILE;
        if (c === 'X') {
          const top = ty === 0 || !C.isSolidChar(world.grid[ty - 1][tx]);
          drawGroundBlock(ctx, x, y, top);
        } else if (c === 'S') drawStone(ctx, x, y);
        else if (c === 'B') drawBrick(ctx, x, y);
        else if (c === '?') drawQ(ctx, x, y, t);
        else if (c === 'U') drawUsed(ctx, x, y);
        else if (c === 'P') drawPipe(ctx, x, y, ty === 0 || world.grid[ty - 1][tx] !== 'P');
        else if (c === '^') drawSpike(ctx, x, y);
      }
    }

    drawFlag(ctx, world.flagX - camX, world.startY + 32, t);

    // spinning coins
    for (const c of world.coins) {
      if (c.taken) continue;
      const sx = c.x - camX;
      if (sx < -40 || sx > C.VIEW_W + 40) continue;
      const cy = c.y + Math.sin(t * 4 + c.t) * 3;
      const sc = Math.abs(Math.cos(t * 5 + c.t));
      ctx.save();
      ctx.translate(sx, cy); ctx.scale(Math.max(sc, 0.15), 1);
      ctx.drawImage(SPR.coin, -10, -10, 20, 20);
      ctx.restore();
    }
  }

  /** The player, including the death-spin and flag-pole poses. */
  function drawPlayer(ctx, state) {
    const p = State.player;
    const sx = p.x - State.cam.x, sy = p.y;
    if (state === 'DYING') {
      // classic Mario death: spin up, fall upside-down
      ctx.save();
      ctx.translate(sx + p.w / 2, sy + p.h / 2);
      ctx.rotate(p.vy < 0 ? -Math.PI / 2 : Math.PI);
      ctx.drawImage(SPR.stand, -p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
      return;
    }
    let spr = SPR.stand;
    if (state === 'CLEAR' || state === 'WIN') spr = SPR.stand;
    else if (!p.onGround) spr = SPR.jump;
    else if (Math.abs(p.vx) > 30) spr = Math.floor(p.animT) % 2 ? SPR.run1 : SPR.run2;
    ctx.save();
    if (p.facing < 0) { ctx.translate(sx + p.w, sy); ctx.scale(-1, 1); ctx.drawImage(spr, 0, 0, p.w, p.h); }
    else ctx.drawImage(spr, sx, sy, p.w, p.h);
    ctx.restore();
  }

  /** All goombas (culled to the visible area). */
  function drawEnemies(ctx) {
    const world = State.world, camX = State.cam.x;
    for (const e of world.goombas) {
      if (e.dead) continue;
      const sx = e.x - camX, sy = e.y;
      if (sx < -60 || sx > C.VIEW_W + 60) continue;
      if (e.squish > 0) { ctx.drawImage(SPR.goombaSquish, sx, sy + e.h - 12, e.w, 12); continue; }
      const spr = Math.floor(e.t * 6) % 2 ? SPR.goomba1 : SPR.goomba2;
      ctx.drawImage(spr, sx, sy, e.w, e.h);
    }
  }

  /** Menu background: scrolling plains + a bouncing mario. */
  function drawMenuBG(ctx, t) {
    const camX = (t * 45) % (Levels.all[0].w * C.TILE);
    drawSky(ctx, BGS.plains, t, camX);
    drawGroundStrip(ctx);
    const my = C.GROUND_Y - 32 - Math.abs(Math.sin(t * 2)) * 6;
    ctx.drawImage(SPR.stand, 150, my, C.PLAYER_W, C.PLAYER_H);
  }

  return { drawWorld, drawPlayer, drawEnemies, drawMenuBG };
})();
