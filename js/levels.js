/* ============================================================
   levels.js — level definitions + builder + parsing
   Levels are declared with a tiny builder API (b.ground, b.pipe,
   b.goomba, ...) and compiled into a tile grid plus object lists.
   Depends on: core.js
   ============================================================ */
import { C } from './core.js';

export const Levels = (function () {
  const ROWS = C.ROWS;

  // Tile legend (grid chars):
  //   X ground · S stone platform · B brick · ? question block · U used block
  //   P pipe · ^ spike · o coin · G goomba spawn · F flag goal · . empty
  const LEVELS = [
    {
      name: 'GREEN PLAINS', world: 'WORLD 1-1', bg: 'plains', w: 86, stars: 1,
      build(b) {
        b.ground(0, 85);
        b.qblock(10, 8);
        b.pipe(15, 2); b.coins(15, 8, 3);
        b.goomba(21); b.goomba(23);
        b.pipe(27, 3); b.qblock(30, 8); b.brick(31, 8, 3);
        b.coins(37, 9, 4);
        b.pipe(44, 2); b.pipe(50, 2);
        b.goomba(56); b.goomba(58);
        b.brick(63, 8, 3); b.qblock(66, 8);
        b.spikes(71, 2);
        b.coins(76, 9, 3);
        b.flag(82);
      }
    },
    {
      name: 'CAVE RUN', world: 'WORLD 2-1', bg: 'cave', w: 105, stars: 2,
      build(b) {
        b.ground(0, 9); b.ground(12, 28); b.ground(32, 55); b.ground(58, 79); b.ground(87, 104);
        b.platform(82, 10, 3);
        b.spikes(15, 2);
        b.pipe(19, 3); b.coins(19, 8, 3);
        b.goomba(24); b.goomba(26);
        b.platform(30, 10, 3); b.coins(30, 8, 3);
        b.pipe(37, 2); b.brick(40, 8, 2); b.qblock(42, 8);
        b.pipe(46, 3); b.goomba(49); b.goomba(51);
        b.spikes(60, 2); b.pipe(65, 2); b.coins(66, 8, 3);
        b.platform(71, 8, 4); b.coins(71, 6, 4); b.goomba(73, 7);
        b.pipe(88, 3);
        b.goomba(90); b.goomba(92);
        b.qblock(95, 8); b.brick(96, 8, 2);
        b.flag(100);
      }
    },
    {
      name: 'SKY FORTRESS', world: 'WORLD 3-1', bg: 'sky', w: 120, stars: 3,
      build(b) {
        b.ground(0, 12); b.ground(15, 30); b.ground(33, 48); b.ground(51, 66);
        b.ground(69, 84); b.ground(87, 100); b.ground(103, 118);
        b.pipe(6, 3); b.goomba(10);
        b.platform(13, 10, 2);
        b.spikes(16, 2); b.pipe(20, 3); b.coins(20, 8, 3);
        b.goomba(25); b.goomba(27);
        b.platform(35, 9, 3); b.coins(35, 7, 3); b.goomba(36, 8);
        b.pipe(40, 4);
        b.platform(49, 10, 2);
        b.spikes(52, 3); b.pipe(56, 3); b.qblock(59, 8); b.qblock(60, 8);
        b.goomba(63); b.goomba(65);
        b.spikes(70, 3);
        b.platform(75, 7, 2); b.platform(78, 5, 2); b.platform(81, 7, 2);
        b.coins(75, 5, 2); b.coins(78, 3, 2); b.coins(81, 5, 2);
        b.goomba(76, 6);
        b.pipe(86, 3); b.goomba(90);
        b.spikes(104, 2); b.pipe(108, 3); b.goomba(112); b.goomba(114);
        b.flag(116);
      }
    }
  ];

  /** Compile one level definition into a playable world. */
  function buildLevel(def) {
    const grid = Array.from({ length: ROWS }, () => Array(def.w).fill('.'));
    const b = {
      ground(x0, x1) { for (let x = x0; x <= x1; x++) grid[ROWS - 1][x] = 'X'; },
      platform(x, y, w) { for (let i = 0; i < w; i++) grid[y][x + i] = 'S'; },
      pipe(x, h) { for (let r = ROWS - 1 - h; r < ROWS - 1; r++) grid[r][x] = 'P'; },
      brick(x, y, n) { for (let i = 0; i < n; i++) grid[y][x + i] = 'B'; },
      qblock(x, y, n) { for (let i = 0; i < n; i++) grid[y][x + i] = '?'; },
      coins(x, y, n) { for (let i = 0; i < n; i++) grid[y][x + i] = 'o'; },
      goomba(x, y) { grid[y === undefined ? ROWS - 2 : y][x] = 'G'; },
      spikes(x, n) { for (let i = 0; i < n; i++) grid[ROWS - 2][x + i] = '^'; },
      flag(x) { grid[ROWS - 2][x] = 'F'; }
    };
    def.build(b);

    // Parse object lists from the grid.
    const spikes = [], coins = [], goombas = [];
    let flagX = 0;
    for (let ty = 0; ty < ROWS; ty++) {
      for (let tx = 0; tx < def.w; tx++) {
        const c = grid[ty][tx];
        if (c === '^') spikes.push({ x: tx * C.TILE, y: ty * C.TILE + 16, w: C.TILE, h: 16 });
        else if (c === 'o') coins.push({ tx, ty, x: tx * C.TILE + 16, y: ty * C.TILE + 16, taken: false, t: Math.random() * Math.PI * 2 });
        else if (c === 'G') goombas.push({ x: tx * C.TILE + 4, y: (ty + 1) * C.TILE - 24, w: 24, h: 24, vx: -60, vy: 0, squish: 0, dead: false, t: Math.random() * Math.PI * 2 });
        else if (c === 'F') flagX = tx * C.TILE + C.TILE / 2;
      }
    }

    // Player spawn: stand on the first solid tile found in column 2.
    let startY = (ROWS - 1) * C.TILE - 32;
    for (let ty = 0; ty < ROWS; ty++) {
      if (C.isSolidChar(grid[ty][2])) { startY = ty * C.TILE - 32; break; }
    }

    return { grid, w: def.w, h: ROWS, spikes, coins, goombas, flagX, startY, name: def.name, world: def.world, bg: def.bg, stars: def.stars };
  }

  return {
    all: LEVELS,
    /** Build the level at the given index. */
    build(index) { return buildLevel(LEVELS[index]); }
  };
})();
