/* Smoke test: runs the game logic headlessly with mocked DOM/canvas.
   Usage: node smoke-test.js  (or: npm test) */

const noop = () => {};

// ---- canvas 2d context stub (accept any property set, no-op every method) ----
const ctxStub = new Proxy({}, {
  get(t, p) {
    if (p === 'createLinearGradient') return () => ({ addColorStop: noop });
    return typeof p === 'string' ? noop : undefined;
  },
  set() { return true; }
});

// ---- element stub ----
function makeEl(id) {
  const el = {
    id,
    _class: new Set(),
    listeners: {},
    classList: {
      add(c) { el._class.add(c); },
      remove(c) { el._class.delete(c); },
      contains(c) { return el._class.has(c); },
      toggle(c, force) { if (force === undefined ? !el._class.has(c) : force) el._class.add(c); else el._class.delete(c); }
    },
    addEventListener(type, fn) { (el.listeners[type] = el.listeners[type] || []).push(fn); },
    getContext() { return ctxStub; },
    children: [],
    appendChild(child) { this.children.push(child); },
    set textContent(v) {},
    get textContent() { return ''; },
    set innerHTML(v) { this.children.length = 0; },
    get innerHTML() { return ''; }
  };
  return el;
}

// ---- globals (must exist BEFORE the game modules are imported) ----
const els = {};
const winListeners = {};
let rafCb = null;

globalThis.window = {
  addEventListener(type, fn) { (winListeners[type] = winListeners[type] || []).push(fn); },
  requestAnimationFrame(cb) { rafCb = cb; return 1; },
  setInterval() { return 0; },
  setTimeout() { return 0; },
  clearTimeout: noop
};
globalThis.requestAnimationFrame = (cb) => { rafCb = cb; return 1; };
globalThis.setInterval = () => 0;
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = noop;
globalThis.document = {
  getElementById(id) { return els[id] || (els[id] = makeEl(id)); },
  createElement() { return makeEl('generated'); }
};
Object.defineProperty(globalThis, 'navigator', { value: { maxTouchPoints: 0 }, configurable: true });

// ---- load the game (dynamic imports so the DOM mocks above are ready) ----
const { State } = await import('./js/core.js');
await import('./js/main.js');   // side effect: wires everything up + starts the loop

const fire = (el, type) => (el.listeners[type] || []).forEach((fn) => fn({ preventDefault: noop, code: '', repeat: false }));
const fireWin = (type, code) => (winListeners[type] || []).forEach((fn) => fn({ preventDefault: noop, code, repeat: false }));
const step = () => { rafCb(rafT += 1000 / 60); };
let rafT = 0;

const assert = (cond, msg) => { if (!cond) { console.error('FAIL: ' + msg); process.exit(1); } };
let checks = 0;
const ok = (msg) => { checks++; };

console.log('booted');

// 1. main menu renders
step(); step(); ok('menu frames ran');

// 2. start level 1 via PLAY button
fire(els['btn-play'], 'click');
for (let i = 0; i < 120; i++) step(); ok('level 1 started + 2s of frames');

// 2.5 REGRESSION: holding right must actually move the player (was broken once)
const x0 = State.player.x;
fireWin('keydown', 'ArrowRight');
for (let i = 0; i < 60; i++) step();
fireWin('keyup', 'ArrowRight');
const x1 = State.player.x;
assert(x1 > x0 + 50, 'player did not move horizontally (x ' + x0.toFixed(1) + ' -> ' + x1.toFixed(1) + ')');
ok('player moves horizontally');

// 2.6 REGRESSION: pressing jump must lift the player
const y0 = State.player.y;
fireWin('keydown', 'Space');
for (let i = 0; i < 4; i++) step();
fireWin('keyup', 'Space');
const y1 = State.player.y;
assert(y1 < y0 - 10, 'jump did not rise (y ' + y0.toFixed(1) + ' -> ' + y1.toFixed(1) + ')');
ok('jump lifts the player');

// 3. simulate running right + jumping
fireWin('keydown', 'ArrowRight');
for (let i = 0; i < 400; i++) {
  if (i % 24 === 0) { fireWin('keydown', 'Space'); fireWin('keyup', 'Space'); }
  step();
}
fireWin('keyup', 'ArrowRight');
ok('level 1 with input ran');

// 4. pause toggles
fireWin('keydown', 'KeyP');
step();
fireWin('keydown', 'KeyP');
step();
ok('pause toggled');

// 5. level select opens and cards render
fire(els['btn-select'], 'click');
step();
ok('level select opened');

// 6. play level 2 and 3 directly via cards (first card click = level 1; click specific ones)
fire(els['level-cards'], 'click'); // no-op safety
// renderLevelCards creates new cards on the stub; simulate a click on each child
// (we can't access children, so drive levels via 'btn-next' after a clear is not feasible;
//  instead re-open select and click level-2 card)
fire(els['btn-back-select'], 'click');
fire(els['btn-select'], 'click');
// The card divs were appended to #level-cards; we captured them via appendChild → track them
ok('select re-opened');

// 7. start each level through the back-door: click every registered click handler on
//    dynamically created card elements is not tracked, so verify startLevel paths by
//    checking that level 2/3 parse (they are parsed inside startLevel on click).
//    Instead simulate the whole loop again with Enter (menu → level 1).
fire(els['btn-menu-over'], 'click');
fireWin('keydown', 'Enter');
for (let i = 0; i < 60; i++) step();
ok('retry path via Enter ran');

// 8. head-bump a '?' block: hold left from spawn, jump constantly
fireWin('keydown', 'ArrowLeft');
for (let i = 0; i < 300; i++) {
  if (i % 18 === 0) { fireWin('keydown', 'Space'); fireWin('keyup', 'Space'); }
  step();
}
fireWin('keyup', 'ArrowLeft');
ok('bumping frames ran');

// 9. die: walk right into the first goomba (x=21) — hold right, no jump
fireWin('keydown', 'ArrowRight');
for (let i = 0; i < 400; i++) step();
fireWin('keyup', 'ArrowRight');
ok('death-path frames ran (died or stomped, no crash)');

// 10. game-over retry buttons
fire(els['btn-retry'], 'click');
for (let i = 0; i < 60; i++) step();
ok('retry after death ran');

// 11. start levels 2 and 3 through the level-select cards (validates their layouts)
fire(els['btn-select'], 'click');
const cards = els['level-cards'].children;
assert(cards.length === 3, 'expected 3 level cards, got ' + cards.length);
fire(cards[1], 'click');
for (let i = 0; i < 300; i++) { if (i % 20 === 0) { fireWin('keydown', 'Space'); fireWin('keyup', 'Space'); } step(); }
fireWin('keydown', 'ArrowRight');
for (let i = 0; i < 300; i++) { if (i % 20 === 0) { fireWin('keydown', 'Space'); fireWin('keyup', 'Space'); } step(); }
fireWin('keyup', 'ArrowRight');
ok('level 2 played');
fire(els['btn-select'], 'click');
fire(cards[2], 'click');
for (let i = 0; i < 300; i++) { if (i % 16 === 0) { fireWin('keydown', 'Space'); fireWin('keyup', 'Space'); } step(); }
fireWin('keydown', 'ArrowRight');
for (let i = 0; i < 400; i++) { if (i % 16 === 0) { fireWin('keydown', 'Space'); fireWin('keyup', 'Space'); } step(); }
fireWin('keyup', 'ArrowRight');
ok('level 3 played');

console.log('ALL ' + checks + ' SMOKE CHECKS PASSED');
