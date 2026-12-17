/* Ton für Eisenwacht: Musik und Geräusche werden live im Browser erzeugt (Web Audio),
 * die Stimmen kommen aus der Sprachausgabe des Geräts (Web Speech). Keine Audiodateien nötig. */
(function (root) {
  'use strict';
  const KEY = 'eisenwacht-audio';
  let cfg = { music: true, voice: true, sfx: true, vol: 0.7 };
  try { Object.assign(cfg, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { }
  const saveCfg = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) { } };

  let ctx = null, master = null, musicBus = null, sfxBus = null, noiseBuf = null, reverb = null;
  function init() {
    if (ctx) return true;
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return false;
    try { ctx = new AC(); } catch (e) { return false; }
    master = ctx.createGain(); master.gain.value = cfg.vol; master.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = cfg.music ? 0.32 : 0; musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = cfg.sfx ? 0.55 : 0; sfxBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // kleiner Hall: Rückkopplungs-Echo
    reverb = ctx.createDelay(1); reverb.delayTime.value = 0.23;
    const fb = ctx.createGain(); fb.gain.value = 0.32; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
    reverb.connect(lp); lp.connect(fb); fb.connect(reverb); lp.connect(musicBus);
    return true;
  }
  function unlock() { if (!init()) return; if (ctx.state === 'suspended') ctx.resume(); if (pendingTrack && !current) play(pendingTrack); }

  /* ---------- Noten ---------- */
  const NOTE = { C: -9, 'C#': -8, Db: -8, D: -7, 'D#': -6, Eb: -6, E: -5, F: -4, 'F#': -3, Gb: -3, G: -2, 'G#': -1, Ab: -1, A: 0, 'A#': 1, Bb: 1, B: 2 };
  function freq(n) { const m = /^([A-G][#b]?)(\d)$/.exec(n); if (!m) return 0; return 440 * Math.pow(2, (NOTE[m[1]] + (m[2] - 4) * 12) / 12); }

  /* ---------- Instrumente ---------- */
  function env(g, t, a, peak, dec, sus, rel, len) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * sus), t + a + dec);
    g.gain.setValueAtTime(Math.max(0.0001, peak * sus), t + len);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len + rel);
  }
  function voice(type, f, t, len, peak, opts) {
    opts = opts || {};
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (opts.slide) o.frequency.exponentialRampToValueAtTime(opts.slide, t + len);
    if (opts.detune) o.detune.value = opts.detune;
    const g = ctx.createGain();
    env(g, t, opts.a || 0.005, peak, opts.d || 0.1, opts.s == null ? 0.3 : opts.s, opts.r || 0.1, len);
    let node = o;
    if (opts.lp) { const f2 = ctx.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = opts.lp; o.connect(f2); node = f2; }
    if (opts.vib) { const l = ctx.createOscillator(); l.frequency.value = 5.2; const lg = ctx.createGain(); lg.gain.value = f * 0.012; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + len + 0.6); }
    node.connect(g); g.connect(opts.bus || musicBus); if (opts.wet) g.connect(reverb);
    o.start(t); o.stop(t + len + (opts.r || 0.1) + 0.05);
  }
  function noise(t, len, peak, filt, freqHz, bus, slide) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = filt || 'highpass'; f.frequency.setValueAtTime(freqHz || 6000, t);
    if (slide) f.frequency.exponentialRampToValueAtTime(slide, t + len);
    const g = ctx.createGain(); env(g, t, 0.002, peak, len * 0.6, 0.2, 0.05, len);
    s.connect(f); f.connect(g); g.connect(bus || musicBus); s.start(t); s.stop(t + len + 0.1);
  }
  const INST = {
    lute: (f, t, d) => { voice('triangle', f, t, d * 0.9, 0.22, { d: 0.18, s: 0.12, r: 0.25, lp: 2600, wet: true }); voice('sawtooth', f, t, 0.06, 0.05, { lp: 1600 }); },
    flute: (f, t, d) => voice('sine', f, t, d, 0.16, { a: 0.06, d: 0.2, s: 0.75, r: 0.18, vib: true, wet: true }),
    bass: (f, t, d) => voice('triangle', f, t, d * 0.95, 0.3, { d: 0.25, s: 0.5, r: 0.1, lp: 700 }),
    pad: (f, t, d) => { voice('sawtooth', f, t, d, 0.05, { a: 0.6, d: 0.4, s: 0.8, r: 0.8, lp: 900, detune: -8, wet: true }); voice('sawtooth', f, t, d, 0.05, { a: 0.6, d: 0.4, s: 0.8, r: 0.8, lp: 900, detune: 8 }); },
    bell: (f, t) => { voice('sine', f, t, 0.9, 0.12, { d: 0.6, s: 0.1, r: 0.8, wet: true }); voice('sine', f * 2.76, t, 0.4, 0.03, { d: 0.3, s: 0.05, r: 0.3 }); },
    drone: (f, t, d) => voice('sawtooth', f, t, d, 0.04, { a: 1, d: 1, s: 0.9, r: 1, lp: 400 }),
    tamb: (f, t) => noise(t, 0.08, 0.06, 'highpass', 7000),
    kick: (f, t) => voice('sine', 120, t, 0.18, 0.5, { slide: 40, d: 0.15, s: 0.01, r: 0.05 }),
    snare: (f, t) => noise(t, 0.12, 0.09, 'bandpass', 1800)
  };

  /* ---------- Musikstücke ---------- */
  const arp = (notes) => notes.flatMap(n => [n, '.']); // Achtel auf 16tel-Raster
  const bar = s => s.split(/\s+/).filter(Boolean);
  const TRACKS = {
    title: {
      bpm: 96,
      layers: {
        lute: arp(bar('D4 A4 D5 F5 A4 D5 F5 A4  Bb3 F4 Bb4 D5 F4 Bb4 D5 F4  C4 G4 C5 E5 G4 C5 E5 G4  A3 E4 A4 C#5 E4 A4 C#5 E4')),
        bass: bar('D2 . . . . . . . D3 . . . . . . .  Bb1 . . . . . . . Bb2 . . . . . . .  C2 . . . . . . . C3 . . . . . . .  A1 . . . . . . . A2 . . . . . . .'),
        flute: bar('A5 . . . G5 F5 E5 . D5 . . . . . . .  F5 . . . E5 D5 C5 . D5 . . . . . . .  E5 . G5 . E5 . C5 . D5 . E5 . . . . .  C#5 . . . E5 . . . A5 . . . . . . .'),
        tamb: bar('. . . . x . . . . . . . x . . .').concat(bar('. . . . x . . . . . . . x . . .'), bar('. . . . x . . . . . . . x . . .'), bar('. . . . x . . . . . x . x . . .')),
        kick: bar('x . . . . . . . x . . . . . . .').concat(bar('x . . . . . . . x . . . . . . .'), bar('x . . . . . . . x . . . . . . .'), bar('x . . . . . . . x . . . x . . .'))
      }
    },
    town: {
      bpm: 84,
      layers: {
        lute: arp(bar('D4 A4 F4 A4 D5 A4 F4 A4  C4 G4 E4 G4 C5 G4 E4 G4  D4 A4 F4 A4 D5 A4 F4 A4  G3 D4 B3 D4 G4 D4 B3 D4')),
        bass: bar('D2 . . . . . . . . . . . . . . .  C2 . . . . . . . . . . . . . . .  D2 . . . . . . . . . . . . . . .  G1 . . . . . . . . . . . . . . .'),
        flute: bar('. . . . . . . . . . . . . . . .  E5 . . . D5 . C5 . D5 . . . . . . .  . . . . . . . . . . . . . . . .  B4 . . . C5 . D5 . A4 . . . . . . .'),
        tamb: bar('. . . . . . . . x . . . . . . .').concat(bar('. . . . . . . . x . . . . . . .'), bar('. . . . . . . . x . . . . . . .'), bar('. . . . . . . . x . . . x . . .'))
      }
    },
    night: {
      bpm: 70,
      layers: {
        pad: bar('D3 . . . . . . . . . . . . . . .  Bb2 . . . . . . . . . . . . . . .  G2 . . . . . . . . . . . . . . .  A2 . . . . . . . . . . . . . . .'),
        drone: bar('D2 . . . . . . . . . . . . . . .  D2 . . . . . . . . . . . . . . .  D2 . . . . . . . . . . . . . . .  D2 . . . . . . . . . . . . . . .'),
        bell: bar('. . . . A5 . . . . . . . F5 . . .  . . . . D5 . . . . . . . . . . .  . . . . Bb4 . . . . . . . D5 . . .  . . . . C#5 . . . . . . . E5 . . .')
      },
      hold: { pad: 16, drone: 16 }
    },
    boss: {
      bpm: 124,
      layers: {
        bass: arp(bar('D2 D2 F2 D2 G2 D2 A2 G2  Bb1 Bb1 D2 Bb1 C2 Bb1 D2 C2  G1 G1 Bb1 G1 C2 G1 D2 C2  A1 A1 C#2 A1 E2 A1 G2 E2')),
        pad: bar('D3 . . . . . . . . . . . . . . .  Bb2 . . . . . . . . . . . . . . .  G2 . . . . . . . . . . . . . . .  A2 . . . . . . . . . . . . . . .'),
        lute: bar('. . . . D5 . . F5 . . E5 . D5 . . .  . . . . F5 . . D5 . . C5 . Bb4 . . .  . . . . G4 . . Bb4 . . D5 . C5 . . .  . . . . C#5 . . E5 . . A5 . G5 . E5 .'),
        kick: bar('x . . . x . . . x . . . x . . .').concat(bar('x . . . x . . . x . . . x . . .'), bar('x . . . x . . . x . . . x . . .'), bar('x . . . x . . . x . x . x . x .')),
        snare: bar('. . . . x . . . . . . . x . . .').concat(bar('. . . . x . . . . . . . x . . .'), bar('. . . . x . . . . . . . x . . .'), bar('. . . . x . . . . . . . x . x x'))
      },
      hold: { pad: 16 }
    }
  };

  let current = null, pendingTrack = null, timer = null, step = 0, nextTime = 0;
  function play(name) {
    pendingTrack = name;
    if (!ctx || ctx.state !== 'running') return;
    if (current === name) return;
    stopMusic();
    const tr = TRACKS[name]; if (!tr) return;
    current = name; step = 0; nextTime = ctx.currentTime + 0.08;
    const len = Math.max(...Object.values(tr.layers).map(l => l.length));
    const dur = 60 / tr.bpm / 4;
    timer = setInterval(() => {
      while (nextTime < ctx.currentTime + 0.15) {
        for (const [inst, pat] of Object.entries(tr.layers)) {
          const n = pat[step % pat.length];
          if (!n || n === '.') continue;
          const hold = (tr.hold && tr.hold[inst]) || (inst === 'flute' ? 3 : (inst === 'bass' ? 6 : 2));
          INST[inst](n === 'x' ? 0 : freq(n), nextTime, dur * hold);
        }
        step = (step + 1) % len; nextTime += dur;
      }
    }, 30);
  }
  function stopMusic() { if (timer) clearInterval(timer); timer = null; current = null; }

  /* ---------- Geräusche ---------- */
  const SFX = {
    swing: t => noise(t, 0.16, 0.35, 'bandpass', 3000, sfxBus, 500),
    hit: t => { voice('square', 160, t, 0.12, 0.25, { slide: 50, d: 0.1, s: 0.1, bus: sfxBus }); noise(t, 0.1, 0.3, 'lowpass', 1200, sfxBus); },
    enemyDie: t => { noise(t, 0.35, 0.25, 'lowpass', 2000, sfxBus, 200); voice('square', 400, t + 0.05, 0.25, 0.12, { slide: 80, bus: sfxBus }); },
    coin: t => { voice('square', 988, t, 0.06, 0.12, { s: 0.8, bus: sfxBus, lp: 4000 }); voice('square', 1319, t + 0.07, 0.18, 0.12, { s: 0.5, r: 0.15, bus: sfxBus, lp: 4000 }); },
    wrong: t => { voice('sawtooth', 200, t, 0.22, 0.15, { slide: 110, s: 0.6, bus: sfxBus, lp: 1200 }); },
    block: t => { voice('triangle', 1200, t, 0.15, 0.15, { d: 0.1, s: 0.2, r: 0.3, bus: sfxBus }); voice('triangle', 1800, t, 0.1, 0.08, { bus: sfxBus }); },
    combo: t => ['C5', 'E5', 'G5', 'C6', 'E6'].forEach((n, i) => voice('square', freq(n), t + i * 0.07, 0.12, 0.1, { s: 0.6, r: 0.12, bus: sfxBus, lp: 5000 })),
    levelup: t => { ['D5', 'F#5', 'A5', 'D6'].forEach((n, i) => voice('square', freq(n), t + i * 0.12, 0.14, 0.1, { s: 0.6, bus: sfxBus, lp: 4000 })); ['D4', 'F#4', 'A4', 'D5'].forEach(n => voice('triangle', freq(n), t + 0.5, 0.9, 0.12, { s: 0.6, r: 0.6, bus: sfxBus })); },
    gem: t => ['A5', 'C#6', 'E6', 'A6', 'E6', 'A6'].forEach((n, i) => voice('sine', freq(n), t + i * 0.09, 0.5, 0.12, { d: 0.3, s: 0.1, r: 0.5, bus: sfxBus })),
    bolt: t => { voice('sawtooth', 300, t, 0.3, 0.12, { slide: 2000, s: 0.5, bus: sfxBus, lp: 3000 }); noise(t + 0.25, 0.2, 0.2, 'bandpass', 2500, sfxBus); },
    shadow: t => { voice('sawtooth', 300, t, 0.4, 0.14, { slide: 60, s: 0.6, bus: sfxBus, lp: 800 }); },
    chest: t => { voice('sawtooth', 90, t, 0.25, 0.08, { slide: 140, bus: sfxBus, lp: 600 }); ['E5', 'G#5', 'B5', 'E6'].forEach((n, i) => voice('square', freq(n), t + 0.25 + i * 0.06, 0.1, 0.08, { bus: sfxBus, lp: 4000 })); },
    click: t => voice('square', 660, t, 0.03, 0.05, { s: 0.3, r: 0.03, bus: sfxBus }),
    page: t => noise(t, 0.12, 0.08, 'bandpass', 2500, sfxBus, 900),
    victory: t => { const m = ['D5', 'D5', 'D5', 'A5', 'G5', 'A5', 'F#5', 'A5', 'D6']; const d = [.12, .12, .12, .36, .12, .12, .24, .12, .7]; let o = 0; m.forEach((n, i) => { voice('square', freq(n), t + o, d[i], 0.1, { s: 0.7, bus: sfxBus, lp: 4000 }); o += d[i] + 0.02; }); ['D4', 'F#4', 'A4'].forEach(n => voice('triangle', freq(n), t + o - 0.7, 1.2, 0.12, { s: 0.7, r: 0.8, bus: sfxBus })); }
  };
  function sfx(name) { if (!cfg.sfx || !ctx || ctx.state !== 'running' || !SFX[name]) return; try { SFX[name](ctx.currentTime + 0.01); } catch (e) { } }

  /* ---------- Stimmen ---------- */
  const synth = root.speechSynthesis;
  let voices = [];
  function loadVoices() { try { voices = (synth && synth.getVoices() || []).filter(v => /^de(-|_|$)/i.test(v.lang)); } catch (e) { voices = []; } }
  if (synth) { loadVoices(); try { synth.addEventListener('voiceschanged', loadVoices); } catch (e) { synth.onvoiceschanged = loadVoices; } }
  const FEMALE = /anna|petra|katja|hedda|helena|marlene|vicki|female|frau|amala|seraphina|louisa|elke|katrin|google deutsch$/i;
  const MALE = /markus|stefan|yannick|hans|conrad|daniel|male|mann|killian|florian|jonas|bernd|ralf/i;
  const CAST = {
    Erzähler: { g: 'm', pitch: 0.85, rate: 0.92 },
    Elra: { g: 'f', pitch: 1.15, rate: 0.95 }, Mila: { g: 'f', pitch: 1.35, rate: 1.05 }, Rena: { g: 'f', pitch: 1.0, rate: 1.05 },
    Brandt: { g: 'm', pitch: 0.6, rate: 0.95 }, Gerold: { g: 'm', pitch: 0.8, rate: 0.95 }, Krell: { g: 'm', pitch: 0.7, rate: 1.0 },
    Finn: { g: 'm', pitch: 1.2, rate: 1.05 }, Morvak: { g: 'm', pitch: 0.3, rate: 0.82 }, Du: { g: 'm', pitch: 1.1, rate: 1.0 }
  };
  function pickVoice(g) {
    if (!voices.length) loadVoices();
    if (!voices.length) return null;
    const re = g === 'f' ? FEMALE : MALE;
    return voices.find(v => re.test(v.name) && /de-DE/i.test(v.lang)) || voices.find(v => re.test(v.name)) || voices.find(v => /de-DE/i.test(v.lang)) || voices[0];
  }
  let duckTimer = null;
  function duck(on) { if (!musicBus || !ctx) return; clearTimeout(duckTimer); musicBus.gain.setTargetAtTime(cfg.music ? (on ? 0.1 : 0.32) : 0, ctx.currentTime, 0.15); }
  function speak(who, text, onEnd) {
    if (!cfg.voice || !synth || !root.SpeechSynthesisUtterance) { if (onEnd) onEnd(false); return false; }
    try {
      synth.cancel();
      const c = CAST[who] || CAST.Erzähler;
      const u = new SpeechSynthesisUtterance(text.replace(/·/g, ' mal ').replace(/ : /g, ' geteilt durch ').replace(/−/g, ' minus ').replace(/…/g, '.'));
      u.lang = 'de-DE'; const v = pickVoice(c.g); if (v) u.voice = v;
      u.pitch = c.pitch; u.rate = c.rate; u.volume = 1;
      u.onstart = () => duck(true);
      u.onend = () => { duck(false); if (onEnd) onEnd(true); };
      u.onerror = () => { duck(false); if (onEnd) onEnd(false); };
      synth.speak(u);
      return true;
    } catch (e) { if (onEnd) onEnd(false); return false; }
  }
  function hush() { try { if (synth) synth.cancel(); } catch (e) { } duck(false); }

  function set(k, v) {
    cfg[k] = v; saveCfg();
    if (!ctx) return;
    if (k === 'music') musicBus.gain.setTargetAtTime(v ? 0.32 : 0, ctx.currentTime, 0.1);
    if (k === 'sfx') sfxBus.gain.setTargetAtTime(v ? 0.55 : 0, ctx.currentTime, 0.05);
    if (k === 'vol') master.gain.setTargetAtTime(v, ctx.currentTime, 0.05);
    if (k === 'voice' && !v) hush();
  }

  root.AUDIO = { unlock, play, stopMusic, sfx, speak, hush, set, get cfg() { return Object.assign({}, cfg); }, get hasVoice() { return !!(synth && root.SpeechSynthesisUtterance); } };
})(typeof self !== 'undefined' ? self : this);
