/* ============================================================
   audio.js — tiny WebAudio synth + all game sound effects
   No dependencies. Audio context is created lazily on first
   user gesture (browsers require it).
   ============================================================ */

export const Audio = (function () {
  let AC = null;
  let muted = false;

  function ac() {
    if (!AC) {
      try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; }
    }
    if (AC && AC.state === 'suspended') AC.resume();
    return AC;
  }

  /** Play one short oscillator note. */
  function tone(freq, dur, type, vol, slide) {
    if (muted) return;
    const a = ac();
    if (!a) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, a.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), a.currentTime + dur);
    g.gain.setValueAtTime(vol, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
    o.connect(g); g.connect(a.destination);
    o.start(); o.stop(a.currentTime + dur + 0.05);
  }

  /** Named game sounds (used by entities.js and ui.js). */
  const play = {
    jump() { tone(300, 0.16, 'square', 0.13, 380); },
    coin() { tone(988, 0.08, 'square', 0.13); setTimeout(() => tone(1319, 0.22, 'square', 0.13), 70); },
    stomp() { tone(230, 0.13, 'square', 0.22, -130); },
    bump() { tone(110, 0.09, 'square', 0.16, -50); },
    die() { tone(520, 0.55, 'square', 0.22, -430); },
    flag() { [660, 880, 990].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'square', 0.15), i * 80)); },
    win() { [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => tone(f, 0.15, 'square', 0.18), i * 110)); },
    click() { tone(660, 0.07, 'square', 0.12, 220); }
  };

  return {
    play,
    toggleMute() { muted = !muted; }
  };
})();
