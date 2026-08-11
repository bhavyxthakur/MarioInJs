/* ============================================================
   sprites.js — pixel-art data + offscreen canvas sprites
   Sprites are drawn once at load from ASCII art + palette maps.
   No dependencies.
   ============================================================ */

export const Sprites = (function () {
  // ---- palettes ----
  // Mario: R=red S=skin H=hair B=blue W=white E=eye K=shoe
  const M = { R: '#e52521', S: '#ffb766', H: '#8a4a16', B: '#0058f8', W: '#fff', E: '#202020', K: '#3a2410' };
  // Goomba: H=brown W=eye D=dark
  const G = { H: '#8a4a16', D: '#3d1c02', W: '#fff', E: '#202020' };

  // ---- ASCII art (12 wide × 16 tall) ----
  const MARIO_STAND = [
    '....RRRRR...',
    '..RRRRRRRR..',
    '..RRRRRRRR..',
    '..HHHSSSSS..',
    '..HSSSSSS...',
    '...SSSSSS...',
    '..SSSSSSSS..',
    '..SEESSSSS..',
    '..SSSSSSSS..',
    '...BBBBBB...',
    '..BBBBBBBB..',
    '..BBBBBBBB..',
    '..BSBBSBB...',
    '.BWWBWWBB...',
    '.KK.KK.KK...',
    '.KK.KK.KK...'
  ];
  const MARIO_RUN1 = [
    '....RRRRR...',
    '..RRRRRRRR..',
    '..RRRRRRRR..',
    '..HHHSSSSS..',
    '..HSSSSSS...',
    '...SSSSSS...',
    '..SSSSSSSS..',
    '..SEESSSSS..',
    '..SSSSSSSS..',
    '...BBBBBB...',
    '..BBBBBBBB..',
    '..BBBBBBBB..',
    '..BSSBSSB...',
    '.BWWBWWBB...',
    '.KK..KK.KK..',
    '.KK..KK.KK..'
  ];
  const MARIO_RUN2 = [
    '....RRRRR...',
    '..RRRRRRRR..',
    '..RRRRRRRR..',
    '..HHHSSSSS..',
    '..HSSSSSS...',
    '...SSSSSS...',
    '..SSSSSSSS..',
    '..SEESSSSS..',
    '..SSSSSSSS..',
    '...BBBBBB...',
    '..BBBBBBBB..',
    '..BBBBBBBB..',
    '..BBBBBB....',
    '.BBBBBBB....',
    '.KKKKKK.....',
    '..KK.KK.....'
  ];
  const MARIO_JUMP = [
    '..RRRRRRRR..',
    '..RRRRRRRR..',
    '..RRRRRRRR..',
    '..HHHSSSSS..',
    '..HSSSSSSS..',
    '...SSSSSS...',
    '..SSSSSSSS..',
    '..SEESSSSS..',
    '..SSSSSSSS..',
    '...BBBBBB...',
    '..BBBBBBBB..',
    '..BBBBBBBB..',
    '..BBBBBBBB..',
    '.BBB....BBB.',
    '.KK.....KK..',
    '.KK.....KK..'
  ];
  const GOOMBA1 = [
    '...HHHHHH....',
    '..HHHHHHHH...',
    '..HWWHHHHH...',
    '..HHHHHHHH...',
    '..HHHHHHHH...',
    '.HHHHHHHHHH..',
    '.HHHHHHHHHH..',
    '..HHHHHHHH...',
    '...KK..KK....',
    '...KK..KK....'
  ];
  const GOOMBA2 = [
    '...HHHHHH....',
    '..HHHHHHHH...',
    '..HHHHHWW....',
    '..HHHHHHHH...',
    '..HHHHHHHH...',
    '.HHHHHHHHHH..',
    '.HHHHHHHHHH..',
    '..HHHHHHHH...',
    '....KK..KK...',
    '....KK..KK...'
  ];
  const GOOMBA_SQ = [
    '..HHHHHHHH..',
    '..HHHHHHHH..',
    '...KK..KK...'
  ];

  /** Render an ASCII-art row map into an offscreen canvas. */
  function makeSprite(rows, palette) {
    const h = rows.length, w = rows[0].length;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const col = palette[rows[y][x]];
        if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
      }
    }
    return c;
  }

  // coin drawn programmatically (16×16)
  const coin = (() => {
    const c = document.createElement('canvas'); c.width = 16; c.height = 16;
    const g = c.getContext('2d');
    g.fillStyle = '#b8860b'; g.beginPath(); g.arc(8, 8, 8, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#f7c331'; g.beginPath(); g.arc(8, 8, 6.4, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff2b0'; g.fillRect(5, 3, 3, 2);
    return c;
  })();

  return {
    stand: makeSprite(MARIO_STAND, M),
    run1: makeSprite(MARIO_RUN1, M),
    run2: makeSprite(MARIO_RUN2, M),
    jump: makeSprite(MARIO_JUMP, M),
    goomba1: makeSprite(GOOMBA1, G),
    goomba2: makeSprite(GOOMBA2, G),
    goombaSquish: makeSprite(GOOMBA_SQ, G),
    coin
  };
})();
