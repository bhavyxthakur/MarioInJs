/* ============================================================
   ui.js — DOM screens, HUD, banner, level-select cards
   All DOM interaction lives here. Buttons dispatch string
   actions to main.js via onAction (e.g. 'play', 'retry').
   Depends on: core.js, audio.js, levels.js (at runtime)
   ============================================================ */
import { State } from './core.js';
import { Audio } from './audio.js';
import { Levels } from './levels.js';

export const UI = (function () {
  const $ = (id) => document.getElementById(id);
  const screens = ['menu-screen', 'select-screen', 'pause-screen', 'over-screen', 'clear-screen', 'win-screen'];
  let onAction = () => {};

  // static button id → action string
  const BUTTONS = {
    'btn-play': 'play',
    'btn-select': 'select',
    'btn-back-select': 'back',
    'btn-resume': 'resume',
    'btn-quit-pause': 'quit',
    'btn-retry': 'retry',
    'btn-menu-over': 'menu',
    'btn-next': 'next',
    'btn-levels-clear': 'levels',
    'btn-menu-clear': 'menu',
    'btn-again-win': 'again',
    'btn-menu-win': 'menu',
    'hud-pause': 'pause'
  };

  // ===================== screens =====================

  function hideAll() { screens.forEach((id) => $(id).classList.add('hidden')); }
  function show(id) { hideAll(); $(id).classList.remove('hidden'); }

  // ===================== HUD & banner =====================

  function updateHud() {
    $('hud-score').textContent = State.score;
    $('hud-coins').textContent = State.coinsCollected;
    $('hud-level').textContent = State.world ? State.world.world : '';
  }

  function setHudVisible(v) { $('hud').classList.toggle('hidden', !v); }
  function setTouchVisible(v) { $('touch').classList.toggle('hidden', !v); }
  function setOverScore(v) { $('over-score').textContent = v; }
  function setClearScore(v) { $('clear-score').textContent = v; }
  function setWinScore(v) { $('win-score').textContent = v; }

  let bannerTimer = null;
  function banner(text) {
    const el = $('banner'), tx = $('banner-text');
    tx.textContent = text;
    el.classList.remove('hidden');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => el.classList.add('hidden'), 2100);
  }

  // ===================== level select =====================

  function renderCards() {
    const box = $('level-cards');
    box.innerHTML = '';
    Levels.all.forEach((lv, i) => {
      const card = document.createElement('div');
      card.className = 'lvl-card';
      const stars = '<span>' + '★'.repeat(lv.stars) + '</span><span class="off">' + '★'.repeat(3 - lv.stars) + '</span>';
      const done = State.completed.has(i) ? '<p class="done">✔ COMPLETED</p>' : '';
      card.innerHTML = '<div class="num">' + (i + 1) + '</div><div class="nm">' + lv.world + '<br>' + lv.name + '</div><div class="stars">' + stars + '</div>' + done;
      card.addEventListener('click', () => { Audio.play.click(); onAction('level', i); });
      box.appendChild(card);
    });
  }

  // ===================== wiring =====================

  function init() {
    for (const [id, action] of Object.entries(BUTTONS)) {
      const el = $(id);
      if (el) el.addEventListener('click', () => { Audio.play.click(); onAction(action); });
    }
  }

  return {
    init,
    setOnAction(fn) { onAction = fn; },
    hideAll,
    show,
    updateHud,
    setHudVisible,
    setTouchVisible,
    setOverScore,
    setClearScore,
    setWinScore,
    banner,
    renderCards
  };
})();
