/* ============================================================
   input.js — keyboard + touch input
   Tracks held movement keys, and forwards discrete actions
   (enter/pause/mute) to main.js via the onAction callback.
   Jump press/release are forwarded so main.js can do buffering.
   Depends on: core.js (State, at runtime)
   ============================================================ */
import { State } from './core.js';

export const Input = (function () {
  const keys = { left: false, right: false };   // held movement keys
  let onAction = () => {};
  let onJumpPressed = () => {};
  let onJumpReleased = () => {};
  let isTouch = false;

  const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW', 'KeyZ'];
  const PREVENT_KEYS = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

  function bindTouch(id, key) {
    const el = document.getElementById(id);
    if (!el) return;
    const set = (v) => (e) => { e.preventDefault(); keys[key] = v; };
    el.addEventListener('pointerdown', set(true));
    el.addEventListener('pointerup', set(false));
    el.addEventListener('pointerleave', set(false));
    el.addEventListener('pointercancel', set(false));
  }

  function bindTouchJump(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); onJumpPressed(); });
    el.addEventListener('pointerup', () => onJumpReleased());
    el.addEventListener('pointerleave', () => onJumpReleased());
    el.addEventListener('pointercancel', () => onJumpReleased());
  }

  function init() {
    window.addEventListener('keydown', (e) => {
      const k = e.code;
      if (PREVENT_KEYS.includes(k)) e.preventDefault();
      if (k === 'ArrowLeft' || k === 'KeyA') keys.left = true;
      else if (k === 'ArrowRight' || k === 'KeyD') keys.right = true;
      else if (JUMP_KEYS.includes(k)) { if (!e.repeat) onJumpPressed(); }
      else if (k === 'Enter') onAction('enter');
      else if (k === 'KeyP' || k === 'Escape') onAction('pause');
      else if (k === 'KeyM') onAction('mute');
    });

    window.addEventListener('keyup', (e) => {
      const k = e.code;
      if (k === 'ArrowLeft' || k === 'KeyA') keys.left = false;
      else if (k === 'ArrowRight' || k === 'KeyD') keys.right = false;
      else if (JUMP_KEYS.includes(k)) onJumpReleased();
    });

    // auto-pause when the tab loses focus
    window.addEventListener('blur', () => { if (State.state === 'PLAYING') onAction('pause'); });

    // touch devices get on-screen buttons
    if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
      isTouch = true;
      document.getElementById('touch').classList.remove('hidden');
      bindTouch('t-left', 'left');
      bindTouch('t-right', 'right');
      bindTouchJump('t-jump');
    }
  }

  return {
    keys,
    init,
    isTouch: () => isTouch,
    setAction(fn) { onAction = fn; },
    setJumpHandlers(press, release) { onJumpPressed = press; onJumpReleased = release; }
  };
})();
