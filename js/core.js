/* ============================================================
   core.js — shared config, helpers, and session state
   Everything every other module needs. No dependencies.
   ============================================================ */

/** Tiny pure helpers. */
export const util = {
  TAU: Math.PI * 2,
  clamp(v, a, b) { return v < a ? a : v > b ? b : v; },
  /** Is tile (tx, ty) solid? Level edges act as walls; sky/pits are not solid. */
  solidAt(world, tx, ty) {
    if (tx < 0 || tx >= world.w) return true;   // side walls
    if (ty < 0 || ty >= world.h) return false;  // above / below → fall
    return C.isSolidChar(world.grid[ty][tx]);
  }
};

/** Static game configuration. */
export const C = {
  VIEW_W: 960, VIEW_H: 540, TILE: 32,
  GROUND_Y: 384,          // screen y of the top of the ground row
  ROWS: 13,               // grid rows per level (row ROWS-1 is the ground row)
  GRAV: 2100, JUMP_V: -760, MOVE: 250, MAX_FALL: 950,
  PLAYER_W: 24, PLAYER_H: 32,
  SOLID: { X: 1, B: 1, '?': 1, U: 1, S: 1, P: 1 },  // tile chars that block movement
  isSolidChar(c) { return !!C.SOLID[c]; }
};

/** Live session state, shared across modules and mutated at runtime. */
export const State = {
  state: 'MENU',          // MENU | SELECT | PLAYING | DYING | GAMEOVER | CLEAR | WIN | PAUSED
  world: null,            // currently parsed level (see levels.js)
  player: null,           // player entity (see entities.js)
  cam: { x: 0 },          // horizontal camera offset in px
  time: 0,                // global clock in seconds (used for animations)
  score: 0,
  coinsCollected: 0,
  completed: new Set(),   // indices of levels cleared this session
  levelIndex: 0
};
