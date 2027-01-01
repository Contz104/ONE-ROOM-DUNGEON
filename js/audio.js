/* ============================================================
   ONE ROOM DUNGEON — Procedural Web Audio Engine
   Zero external audio files; synthesized dark-fantasy SFX & ambience.
   Starts only after first user interaction.
   ============================================================ */
window.ORD = window.ORD || {};

ORD.Audio = (function () {
  let ctx = null;
  let unlocked = false;
  let musicTimer = null;
  let currentMode = 'none'; // 'menu' | 'hub' | 'dungeon' | 'boss'

  function getSettings() {
    if (ORD.State && ORD.State.settings) return ORD.State.settings;
    return { masterVolume: 0.7, musicVolume: 0.45, sfxVolume: 0.75, muted: false };
  }

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    ensureCtx();
    if (currentMode !== 'none') startAmbience(currentMode);
  }

  function vol(kind) {
    const s = getSettings();
    if (s.muted) return 0;
    const base = kind === 'music' ? s.musicVolume : s.sfxVolume;
    return Math.max(0, Math.min(1, s.masterVolume * base));
  }

  function tone(freq, dur, type, gainVal, delay = 0, slideTo = null) {
    if (!unlocked) return;
    const ac = ensureCtx();
    if (!ac || gainVal <= 0.001) return;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainVal, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, gainVal, cutoff = 900) {
    if (!unlocked) return;
    const ac = ensureCtx();
    if (!ac || gainVal <= 0.001) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.4));
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const g = ac.createGain();
    g.gain.value = gainVal;
    src.connect(filter);
    filter.connect(g);
    g.connect(ac.destination);
    src.start();
  }

  function play(name) {
    const v = vol('sfx');
    if (v <= 0) return;
    switch (name) {
      case 'click':
        tone(520, 0.05, 'triangle', v * 0.14, 0, 680);
        break;
      case 'attack':
        noise(0.11, v * 0.28, 1200);
        tone(210, 0.12, 'sawtooth', v * 0.2, 0, 75);
        break;
      case 'heavy':
        noise(0.18, v * 0.35, 700);
        tone(140, 0.22, 'sawtooth', v * 0.26, 0, 48);
        break;
      case 'crit':
        noise(0.16, v * 0.35, 2200);
        tone(660, 0.12, 'square', v * 0.22, 0, 990);
        tone(990, 0.2, 'triangle', v * 0.24, 0.06, 520);
        break;
      case 'defend':
        tone(330, 0.14, 'triangle', v * 0.2, 0, 440);
        tone(440, 0.18, 'sine', v * 0.15, 0.05, 440);
        break;
      case 'skill':
        tone(280, 0.14, 'sawtooth', v * 0.18, 0, 560);
        tone(560, 0.22, 'triangle', v * 0.18, 0.08, 840);
        break;
      case 'heal':
        tone(392, 0.14, 'sine', v * 0.2, 0, 523);
        tone(523, 0.16, 'sine', v * 0.2, 0.1, 659);
        tone(659, 0.28, 'triangle', v * 0.16, 0.2, 784);
        break;
      case 'hurt':
        noise(0.12, v * 0.25, 500);
        tone(160, 0.15, 'square', v * 0.2, 0, 70);
        break;
      case 'treasure':
        tone(523, 0.12, 'square', v * 0.16, 0);
        tone(659, 0.12, 'square', v * 0.16, 0.09);
        tone(784, 0.14, 'square', v * 0.16, 0.18);
        tone(1046, 0.32, 'triangle', v * 0.2, 0.27);
        break;
      case 'levelup':
        tone(440, 0.1, 'square', v * 0.16, 0);
        tone(554, 0.1, 'square', v * 0.16, 0.09);
        tone(659, 0.12, 'square', v * 0.16, 0.18);
        tone(880, 0.36, 'triangle', v * 0.22, 0.28);
        break;
      case 'victory':
        [392, 494, 587, 784].forEach((f, i) => tone(f, 0.24, 'triangle', v * 0.2, i * 0.11));
        break;
      case 'defeat':
        [294, 262, 233, 175].forEach((f, i) => tone(f, 0.32, 'sawtooth', v * 0.16, i * 0.18, f * 0.9));
        break;
      case 'trap':
        noise(0.22, v * 0.3, 1600);
        tone(220, 0.25, 'sawtooth', v * 0.22, 0, 90);
        break;
      case 'boss':
        tone(95, 0.55, 'sawtooth', v * 0.26, 0, 55);
        tone(142, 0.5, 'square', v * 0.14, 0.05, 82);
        noise(0.35, v * 0.2, 450);
        break;
      case 'coin':
        tone(880, 0.08, 'square', v * 0.12, 0);
        tone(1320, 0.14, 'square', v * 0.12, 0.06);
        break;
      case 'secret':
        [330, 440, 523, 659, 880, 1046].forEach((f, i) => tone(f, 0.3, 'sine', v * 0.18, i * 0.1));
        break;
    }
  }

  const NOTES = {
    menu: [146.83, 174.61, 220.0, 164.81, 130.81, 174.61, 196.0, 146.83],
    hub: [196.0, 220.0, 261.63, 220.0, 174.61, 196.0, 220.0, 146.83],
    dungeon: [110.0, 130.81, 123.47, 98.0, 110.0, 146.83, 130.81, 103.83],
    boss: [98.0, 103.83, 116.54, 98.0, 87.31, 98.0, 130.81, 92.5],
  };

  let step = 0;
  function startAmbience(mode) {
    currentMode = mode;
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
    if (!unlocked) return;
    const interval = mode === 'boss' ? 420 : mode === 'dungeon' ? 680 : 900;
    musicTimer = setInterval(() => {
      const v = vol('music');
      if (v <= 0.005) return;
      const scale = NOTES[currentMode] || NOTES.menu;
      const f = scale[step % scale.length];
      tone(f, (interval / 1000) * 1.4, currentMode === 'boss' ? 'sawtooth' : 'triangle', v * 0.09);
      if (step % 2 === 0) {
        tone(f / 2, (interval / 1000) * 1.8, 'sine', v * 0.1);
      }
      step++;
    }, interval);
  }

  return { unlock, play, startAmbience };
})();
