/* ============================================================
   main.js — game loop, state machine, and module wiring
   The only module that knows about every other module. Reads
   events from entities.js and drives the State machine.
   This is the ES-module entry point: index.html loads only
   this file and everything else is imported here.
   ============================================================ */
import { C, State, util } from './core.js';
import { Audio } from './audio.js';
import { Levels } from './levels.js';
import { Particles } from './particles.js';
import { Render } from './render.js';
import { Entities } from './entities.js';
import { Input } from './input.js';
import { UI } from './ui.js';

export const Main = (function () {
  const G = State;

  const ctx = document.getElementById('game').getContext('2d');
  ctx.imageSmoothingEnabled = false;

  // ---- main-owned frame state ----
  let deathT = 0;        // time spent in the death animation
  let clearT = 0;        // time spent sliding down the flag pole
  let clearFired = false;// level-clear flow already completed this level
  let shakeT = 0, shakeMag = 0;
  let touchEnabled = false;

  // ===================== action dispatch =====================
  // Single entry point for every UI button and discrete key.

  function handleAction(action, arg) {
    switch (action) {
      case 'play': startLevel(0); break;
      case 'select':
      case 'levels':
        G.state = 'SELECT';
        UI.renderCards();
        UI.show('select-screen');
        break;
      case 'back': showMenu(); break;
      case 'resume': togglePause(); break;
      case 'quit': showMenu(); break;
      case 'retry': startLevel(G.levelIndex); break;
      case 'menu': showMenu(); break;
      case 'next': startLevel(G.levelIndex + 1); break;
      case 'again': startLevel(0); break;
      case 'level': startLevel(arg); break;
      case 'pause': togglePause(); break;
      case 'mute': Audio.toggleMute(); break;
      case 'enter':
        if (G.state === 'MENU') startLevel(0);
        else if (G.state === 'GAMEOVER') startLevel(G.levelIndex);
        break;
    }
  }

  // ===================== flow =====================

  function startLevel(idx) {
    clearFired = false;
    G.levelIndex = idx;
    G.world = Levels.build(idx);
    G.coinsCollected = 0;
    G.player = {
      x: 2 * C.TILE, y: G.world.startY, w: C.PLAYER_W, h: C.PLAYER_H,
      vx: 0, vy: 0, onGround: false, coyote: 0, jbuff: 0,
      animT: 0, facing: 1, hitHead: false, headRow: -1
    };
    G.cam = { x: 0 };
    Particles.clear();
    G.state = 'PLAYING';
    UI.hideAll();
    UI.setHudVisible(true);
    UI.setTouchVisible(touchEnabled);
    UI.banner(G.world.world + '  ·  ' + G.world.name);
    UI.updateHud();
  }

  function showMenu() {
    G.state = 'MENU';
    UI.hideAll();
    UI.show('menu-screen');
    UI.setHudVisible(false);
    UI.setTouchVisible(false);
  }

  function togglePause() {
    if (G.state === 'PLAYING') { G.state = 'PAUSED'; UI.show('pause-screen'); }
    else if (G.state === 'PAUSED') { G.state = 'PLAYING'; UI.hideAll(); }
  }

  // ===================== update =====================

  function update(dt) {
    G.time += dt;
    if (shakeT > 0) shakeT -= dt;

    if (G.state === 'PLAYING') {
      const ev = Entities.update(dt);
      G.cam.x = util.clamp(G.player.x - C.VIEW_W * 0.42, 0, G.world.w * C.TILE - C.VIEW_W);
      Particles.update(dt);
      UI.updateHud();
      if (ev === 'died') { G.state = 'DYING'; deathT = 0; }
      else if (ev === 'clear') { G.state = 'CLEAR'; clearT = 0; }
    } else if (G.state === 'DYING') {
      deathT += dt;
      Entities.updateDying(dt);
      Particles.update(dt);
      if (G.player.y > C.VIEW_H + 240 && deathT > 0.4) {
        G.state = 'GAMEOVER';
        UI.setOverScore(G.score);
        setTimeout(() => { if (G.state === 'GAMEOVER') UI.show('over-screen'); }, 300);
      }
    } else if (G.state === 'CLEAR') {
      clearT += dt;
      Entities.updateClear(dt);
      if (clearT > 0.8 && !clearFired) {
        clearFired = true;
        G.score += 500;                 // level-clear bonus
        Audio.play.win();
        Particles.spawn.confetti();
        G.completed.add(G.levelIndex);
        G.state = 'WIN';
        const last = G.levelIndex === Levels.all.length - 1;
        if (last) {
          UI.setWinScore(G.score);
          setTimeout(() => { if (G.state === 'WIN') UI.show('win-screen'); }, 500);
        } else {
          UI.setClearScore(G.score);
          setTimeout(() => { if (G.state === 'WIN') UI.show('clear-screen'); }, 500);
        }
      }
    } else if (G.state === 'WIN' || G.state === 'MENU' || G.state === 'SELECT') {
      Particles.update(dt);
    }
  }

  // ===================== render =====================

  function render() {
    ctx.save();
    let ox = 0, oy = 0;
    if (shakeT > 0) { ox = (Math.random() - 0.5) * shakeMag; oy = (Math.random() - 0.5) * shakeMag; }
    ctx.translate(ox, oy);

    if (G.state === 'MENU' || G.state === 'SELECT') {
      Render.drawMenuBG(ctx, G.time);
    } else {
      Render.drawWorld(ctx);
      Render.drawEnemies(ctx);
      Render.drawPlayer(ctx, G.state);
    }
    Particles.draw(ctx);
    ctx.restore();
  }

  // ===================== loop & init =====================

  let last = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    const dt = Math.min((t - last) / 1000, 1 / 30);
    last = t;
    update(dt);
    render();
  }

  function init() {
    // wiring: UI & input dispatch actions to us; jump events buffer the jump
    UI.setOnAction(handleAction);
    UI.init();
    Input.setAction(handleAction);
    Input.setJumpHandlers(
      () => { if (G.state === 'PLAYING' && G.player) G.player.jbuff = 0.12; },
      () => { if (G.state === 'PLAYING' && G.player && G.player.vy < -200) G.player.vy = -200; }
    );
    Entities.setShakeHandler((mag) => { shakeT = 0.18; shakeMag = mag; });
    Input.init();
    touchEnabled = Input.isTouch();

    // ambient sparkle drifting over the menus
    setInterval(() => {
      if (G.state === 'MENU' || G.state === 'SELECT') {
        Particles.spawn.sparkle(80 + Math.random() * (C.VIEW_W - 160), 60 + Math.random() * 220, 2);
      }
    }, 700);

    requestAnimationFrame(frame);
  }

  return { init, togglePause, handleAction };
})();

Main.init();
