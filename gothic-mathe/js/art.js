/* Eigene SVG-Grafiken: Landschaften, Wappen, Heldenfigur, Gegenstände, Runen, Weltkarte */
(function (root) {
  'use strict';

  function seeded(seed) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 10000) / 10000; }; }
  function ridge(seed, baseY, amp, step, fill, w) {
    w = w || 1200; const r = seeded(seed); let d = `M0 360 L0 ${baseY}`;
    for (let x = 0; x <= w; x += step) d += ` L${x} ${(baseY - r() * amp).toFixed(1)}`;
    return `<path d="${d} L${w} 360 Z" fill="${fill}"/>`;
  }
  function stars(seed, n, maxY) {
    const r = seeded(seed); let s = '';
    for (let i = 0; i < n; i++) s += `<circle cx="${(r() * 1200).toFixed(0)}" cy="${(r() * maxY).toFixed(0)}" r="${(r() * 1.3 + .3).toFixed(1)}" fill="#fff" opacity="${(r() * .6 + .2).toFixed(2)}"/>`;
    return s;
  }
  function sky(id, top, bottom) {
    return `<defs><linearGradient id="sky-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>
      <radialGradient id="glow-${id}"><stop offset="0" stop-color="#ffcf6a" stop-opacity=".9"/><stop offset="1" stop-color="#ffcf6a" stop-opacity="0"/></radialGradient></defs>
      <rect width="1200" height="360" fill="url(#sky-${id})"/>`;
  }
  function wrap(inner, cls) { return `<svg class="${cls || 'scene'}" viewBox="0 0 1200 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${inner}</svg>`; }

  const SCENES = {
    tower() {
      return wrap(sky('tower', '#120f24', '#4a3350') + stars(3, 90, 200) +
        `<circle cx="210" cy="80" r="34" fill="#e8e0c8" opacity=".85"/><circle cx="222" cy="72" r="30" fill="#1a1530" opacity=".55"/>` +
        ridge(11, 250, 90, 60, '#2a2238') + ridge(12, 290, 50, 40, '#1d1828') +
        `<g fill="#0f0c16"><rect x="820" y="80" width="90" height="260"/><path d="M800 90 L865 0 L930 90 Z"/><rect x="805" y="80" width="120" height="16"/>
         <rect x="790" y="300" width="160" height="60"/></g>
         <g fill="#f0b44a"><rect x="852" y="130" width="14" height="24" rx="7"/><rect x="852" y="200" width="14" height="24" rx="7" opacity=".7"/></g>
         <circle cx="860" cy="142" r="40" fill="url(#glow-tower)" opacity=".5"/>` +
        ridge(13, 330, 25, 30, '#0c0a12') +
        `<rect y="250" width="1200" height="110" fill="#6a5a80" opacity=".12"/>`);
    },
    forge() {
      return wrap(sky('forge', '#1c0f0c', '#8a3a1a') +
        ridge(21, 240, 60, 70, '#3a1e16') +
        `<g fill="#1a0e0a">` + Array.from({ length: 9 }, (_, i) => { const x = 40 + i * 120, h = 60 + (i * 37) % 50; return `<rect x="${x}" y="${300 - h}" width="90" height="${h + 60}"/><path d="M${x - 10} ${300 - h} L${x + 45} ${250 - h} L${x + 100} ${300 - h} Z"/>`; }).join('') + `</g>
         <g fill="#120906"><rect x="560" y="170" width="220" height="190"/><path d="M540 175 L670 100 L800 175 Z"/><rect x="720" y="60" width="34" height="110"/></g>
         <g fill="#5a4a44" opacity=".5"><circle cx="740" cy="45" r="16"/><circle cx="760" cy="25" r="20"/><circle cx="790" cy="8" r="24"/></g>
         <rect x="610" y="260" width="70" height="100" fill="#ff8a2a"/><circle cx="645" cy="300" r="120" fill="url(#glow-forge)" opacity=".55"/>
         <path d="M470 330 h70 v-14 h-18 c0-8 8-12 16-12 v-10 h-70 c0 16 12 22 20 22 v14 h-18 z" fill="#0c0604"/>` +
        ridge(23, 345, 10, 40, '#0c0604'));
    },
    market() {
      const stalls = ['#6a2a22', '#2a4a5a', '#5a4a1a', '#3a5a2a'];
      return wrap(sky('market', '#2a1c14', '#c0804a') +
        `<circle cx="980" cy="120" r="50" fill="#ffd08a" opacity=".55"/>` +
        ridge(31, 230, 40, 80, '#4a2e1e') +
        `<g fill="#25150e">` + Array.from({ length: 10 }, (_, i) => { const x = i * 125 - 20, h = 80 + (i * 53) % 70; return `<rect x="${x}" y="${290 - h}" width="110" height="${h + 70}"/><path d="M${x - 12} ${290 - h} L${x + 55} ${230 - h} L${x + 122} ${290 - h} Z"/><rect x="${x + 40}" y="${310 - h}" width="16" height="22" fill="#e0a050" opacity=".8"/>`; }).join('') + `</g>` +
        stalls.map((c, i) => { const x = 130 + i * 260; return `<g><rect x="${x}" y="280" width="140" height="80" fill="#1a0f0a"/><path d="M${x - 15} 282 L${x + 155} 282 L${x + 140} 250 L${x} 250 Z" fill="${c}"/>${[0, 1, 2, 3].map(k => `<path d="M${x + k * 40} 250 l20 0 l5 32 l-25 0z" fill="#e8d6b0" opacity=".35"/>`).join('')}</g>`; }).join('') +
        `<rect y="340" width="1200" height="20" fill="#150c08"/>`);
    },
    farm() {
      return wrap(sky('farm', '#20281e', '#d0a85a') +
        `<circle cx="300" cy="230" r="70" fill="#ffe0a0" opacity=".6"/>` +
        ridge(41, 230, 40, 90, '#4a5232') +
        Array.from({ length: 7 }, (_, i) => `<path d="M0 ${260 + i * 16} Q600 ${245 + i * 14} 1200 ${262 + i * 16} L1200 ${270 + i * 16} Q600 ${253 + i * 14} 0 ${268 + i * 16} Z" fill="${i % 2 ? '#7a6a2a' : '#5a5a26'}"/>`).join('') +
        `<g fill="#1e1a10"><rect x="760" y="170" width="220" height="120"/><path d="M740 175 L870 100 L1000 175 Z"/><rect x="845" y="220" width="50" height="70" fill="#0e0c08"/>
         <rect x="600" y="210" width="110" height="80"/><path d="M590 214 L655 170 L720 214 Z"/></g>
         <g stroke="#2a2214" stroke-width="5">` + Array.from({ length: 16 }, (_, i) => `<line x1="${i * 40}" y1="300" x2="${i * 40}" y2="330"/>`).join('') + `<line x1="0" y1="308" x2="640" y2="308"/><line x1="0" y1="322" x2="640" y2="322"/></g>` +
        ridge(42, 350, 8, 30, '#2a2a16'));
    },
    coast() {
      return wrap(sky('coast', '#0c1622', '#5a7a8a') + stars(5, 40, 120) +
        `<circle cx="900" cy="90" r="30" fill="#f0ead0" opacity=".8"/>` +
        `<rect y="230" width="1200" height="130" fill="#1a3442"/>` +
        Array.from({ length: 6 }, (_, i) => `<path d="M0 ${245 + i * 18} q50 -6 100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0" stroke="#5a8a9a" stroke-width="2" fill="none" opacity="${.5 - i * .06}"/>`).join('') +
        `<g fill="#0a121a"><path d="M560 250 h220 l-30 30 h-170 z"/><rect x="660" y="120" width="6" height="130"/><path d="M666 125 L740 230 L666 230 Z" fill="#c8bca0" opacity=".85"/><path d="M660 135 L600 230 L660 230 Z" fill="#b0a488" opacity=".8"/><path d="M666 118 l30 8 l-30 8z" fill="#7a1a1a"/></g>
         <path d="M0 360 L0 200 Q120 170 200 210 L300 240 L330 360 Z" fill="#0e1a14"/>
         <g fill="#0b1510"><path d="M150 210 q-5 -60 10 -110 q3 60 -2 110z"/><path d="M160 105 q-50 -10 -80 15 q40 -8 80 -10z"/><path d="M160 105 q40 -25 85 -5 q-45 -5 -85 10z"/><path d="M160 105 q-20 -35 -60 -40 q35 15 58 45z"/></g>
         <path d="M1200 360 L1200 190 Q1080 180 1020 240 L960 360 Z" fill="#0e1a14"/>`);
    },
    canyon() {
      return wrap(sky('canyon', '#22140e', '#a0683a') +
        `<path d="M0 0 L0 360 L260 360 L230 260 L280 180 L210 90 L250 0 Z" fill="#3a2214"/><path d="M1200 0 L1200 360 L930 360 L970 250 L900 160 L980 70 L940 0 Z" fill="#3a2214"/>` +
        ridge(61, 250, 40, 70, '#5a3a22') +
        `<rect y="290" width="1200" height="70" fill="#2a1a10"/>` +
        [380, 540, 720].map((x, i) => `<path d="M${x} 300 L${x + 60} ${220 + i * 6} L${x + 120} 300 Z" fill="${['#4a3a28', '#5a3020', '#3a3a2a'][i]}"/><path d="M${x + 55} 300 L${x + 60} 260 L${x + 65} 300 Z" fill="#140c06"/>`).join('') +
        `<circle cx="640" cy="320" r="90" fill="url(#glow-canyon)" opacity=".5"/><path d="M625 330 q15 -40 15 -15 q5 -25 15 15 z" fill="#ff9a3a"/>` +
        `<path d="M0 360 L0 280 L120 300 L180 360 Z M1200 360 L1200 290 L1060 310 L1010 360Z" fill="#1a0e08"/>`);
    },
    valley() {
      return wrap(sky('valley', '#141214', '#6a3a2a') +
        `<g fill="#2a2024">` + (() => { const r = seeded(71); let d = 'M0 360 L0 200'; for (let x = 0; x <= 1200; x += 50) d += ` L${x} ${(220 - r() * 140).toFixed(0)} L${x + 25} ${(240 - r() * 60).toFixed(0)}`; return `<path d="${d} L1200 360Z"/>`; })() + `</g>` +
        ridge(72, 290, 50, 50, '#1c1618') +
        `<g fill="#0e0b0c"><path d="M720 270 L780 200 L900 200 L960 270 Z"/><rect x="760" y="150" width="30" height="60"/><rect x="880" y="140" width="34" height="70"/><path d="M790 150 l0-12 l8 0 l0 8 l8 0 l0-8 l8 0 l0 12z"/><rect x="800" y="170" width="70" height="40"/></g>
         <path d="M360 90 q30 -20 60 -6 q20 -24 40 -4 q-16 4 -24 14 q-14 -6 -24 4 q-24 -10 -52 -8z" fill="#0e0a0a" opacity=".8"/>
         <circle cx="840" cy="230" r="160" fill="#ff5a2a" opacity=".07"/>` +
        ridge(73, 340, 20, 30, '#0c0a0a'));
    },
    temple() {
      return wrap(sky('temple', '#071416', '#2a5a5a') + stars(7, 70, 160) +
        ridge(81, 240, 50, 80, '#10302e') +
        `<g fill="#0a1a1a"><path d="M380 320 L820 320 L790 280 L410 280 Z"/><path d="M420 280 L780 280 L760 250 L440 250 Z"/><path d="M460 250 L740 250 L600 170 Z"/>` +
        [480, 540, 660, 720].map(x => `<rect x="${x - 10}" y="250" width="20" height="70" fill="#0e2422"/>`).join('') + `</g>
         <rect x="575" y="260" width="50" height="60" fill="#7af0d8" opacity=".85"/><circle cx="600" cy="285" r="150" fill="#5ae0c8" opacity=".12"/><circle cx="600" cy="285" r="70" fill="#8af0e0" opacity=".18"/>` +
        (() => { const r = seeded(82); let s = ''; for (let i = 0; i < 26; i++) s += `<circle class="mote" cx="${(450 + r() * 300).toFixed(0)}" cy="${(160 + r() * 160).toFixed(0)}" r="${(r() * 2 + 1).toFixed(1)}" fill="#bff" opacity=".7"/>`; return s; })() +
        `<path d="M0 360 L0 300 Q300 290 600 330 Q900 290 1200 300 L1200 360Z" fill="#061010"/>`);
    },
    title() {
      return wrap(sky('title', '#0c0a10', '#3a2618') + stars(9, 120, 220) +
        ridge(91, 260, 110, 60, '#24181a') + ridge(92, 300, 60, 40, '#180f10') +
        `<g fill="#0a0708"><rect x="140" y="170" width="44" height="160"/><path d="M128 176 L162 110 L196 176 Z"/></g><rect x="156" y="200" width="10" height="16" rx="5" fill="#f0b44a"/>
         <circle cx="1000" cy="110" r="46" fill="#e8d8b0" opacity=".75"/>` + ridge(93, 340, 25, 30, '#080506'));
    }
  };

  /* ---------- Wappen-Medaillons (keine Personenbildnisse) ---------- */
  const SIGIL_PATHS = {
    tower: `<path d="M40 82 L40 38 L34 38 L50 14 L66 38 L60 38 L60 82 Z" fill="currentColor"/><rect x="46" y="46" width="8" height="12" rx="4" fill="#f0b44a"/><path d="M28 82 h44 v6 h-44z" fill="currentColor"/>`,
    anvil: `<path d="M22 46 h52 c0 8 -8 12 -16 12 v8 h8 v8 h-36 v-8 h8 v-8 c-10 0 -16 -6 -16 -12z" fill="currentColor"/><rect x="58" y="18" width="8" height="30" rx="2" transform="rotate(35 62 33)" fill="currentColor"/><rect x="50" y="14" width="26" height="12" rx="2" transform="rotate(35 62 20)" fill="currentColor"/>`,
    scales: `<rect x="48" y="18" width="4" height="60" fill="currentColor"/><rect x="22" y="26" width="56" height="4" fill="currentColor"/><path d="M26 30 l-10 24 h20z M74 30 l-10 24 h20z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M14 54 h24 a12 6 0 0 1 -24 0z M62 54 h24 a12 6 0 0 1 -24 0z" fill="currentColor"/><path d="M38 80 h24 l-4 -6 h-16z" fill="currentColor"/>`,
    swords: `<g fill="currentColor"><path d="M24 18 l4 -4 l44 50 l-4 4z"/><path d="M76 18 l-4 -4 l-44 50 l4 4z"/><rect x="20" y="60" width="18" height="5" transform="rotate(45 29 62)"/><rect x="62" y="60" width="18" height="5" transform="rotate(-45 71 62)"/><path d="M50 52 v30 M44 60 l6 -8 l6 8 M42 70 l8 -8 l8 8" stroke="currentColor" stroke-width="3" fill="none"/></g>`,
    anchor: `<g fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"><circle cx="50" cy="22" r="7"/><path d="M50 29 v52"/><path d="M34 40 h32"/><path d="M22 60 q4 22 28 22 q24 0 28 -22"/></g><path d="M16 62 l10 -8 l2 12z M84 62 l-10 -8 l-2 12z" fill="currentColor"/>`,
    daggers: `<g fill="currentColor"><path d="M30 14 l6 0 l2 46 l-10 0z" transform="rotate(-22 33 40)"/><path d="M64 14 l6 0 l2 46 l-10 0z" transform="rotate(22 67 40)"/><rect x="18" y="58" width="26" height="5" rx="2" transform="rotate(-22 31 60)"/><rect x="56" y="58" width="26" height="5" rx="2" transform="rotate(22 69 60)"/><rect x="34" y="64" width="6" height="16" transform="rotate(-22 37 72)"/><rect x="60" y="64" width="6" height="16" transform="rotate(22 63 72)"/></g>`,
    bow: `<g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"><path d="M30 14 q44 36 0 72"/><path d="M30 14 v72" stroke-width="2"/><path d="M26 50 h56"/></g><path d="M84 50 l-10 -6 v12z" fill="currentColor"/><path d="M28 44 l-6 6 l6 6z" fill="currentColor"/>`,
    raven: `<path d="M18 58 q14 -6 22 -18 q6 -14 20 -16 q8 0 12 6 l10 2 l-10 4 q-2 12 -12 20 q10 6 22 6 q-14 8 -30 4 l-6 14 l-4 -12 l-8 8 l2 -12 q-10 0 -18 -6z" fill="currentColor"/><circle cx="62" cy="30" r="2.5" fill="#d04040"/>`,
    hero: `<path d="M30 52 q0 -30 20 -34 q20 4 20 34 v20 h-12 v-16 h-16 v16 h-12z" fill="currentColor"/><rect x="38" y="44" width="24" height="5" fill="#120d08"/><rect x="48" y="49" width="4" height="12" fill="#120d08"/>`,
    merchant: `<g fill="currentColor"><path d="M30 34 q20 -18 40 0 l6 44 h-52z"/><rect x="40" y="22" width="20" height="10" rx="3"/></g><circle cx="50" cy="56" r="9" fill="#1a120a"/><text x="50" y="61" font-size="12" text-anchor="middle" fill="#e8c060" font-family="serif">G</text>`
  };
  function sigil(kind, size, cls) {
    size = size || 96;
    return `<svg class="sigil ${cls || ''}" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">
      <defs><radialGradient id="sg-${kind}" cx=".4" cy=".35"><stop offset="0" stop-color="#3a2c1e"/><stop offset="1" stop-color="#140e09"/></radialGradient>
      <linearGradient id="sr-${kind}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0d08a"/><stop offset=".5" stop-color="#9a6e32"/><stop offset="1" stop-color="#e0b468"/></linearGradient></defs>
      <circle cx="50" cy="50" r="48" fill="url(#sr-${kind})"/><circle cx="50" cy="50" r="42" fill="url(#sg-${kind})"/>
      <circle cx="50" cy="50" r="39" fill="none" stroke="#7a5a2e" stroke-width="1" stroke-dasharray="2 3"/>
      <g style="color:${kind === 'raven' ? '#9a8ab8' : '#d8b468'}" transform="translate(12 12) scale(.76)">${SIGIL_PATHS[kind] || SIGIL_PATHS.hero}</g></svg>`;
  }

  /* ---------- Held mit sichtbarer Ausrüstung ---------- */
  const ARMOR = {
    none: { body: '#6a5f50', trim: '#4a4236', extra: '<path d="M76 118 l6 10 l-4 8 M134 120 l-6 12" stroke="#3a342a" stroke-width="2" fill="none"/>' },
    leder: { body: '#6a4426', trim: '#3a2414', extra: '<path d="M78 112 L132 168 M132 112 L78 168" stroke="#2a1a0e" stroke-width="5"/><circle cx="105" cy="140" r="5" fill="#c8a060"/>' },
    piratenruestung: { body: '#2a2a3a', trim: '#7a1a1a', extra: '<path d="M74 160 L136 150 L136 162 L74 172 Z" fill="#8a1e1e"/><path d="M84 66 q21 -16 42 0 l0 6 l-42 0 z" fill="#7a1a1a"/><path d="M80 112 v56 M130 112 v56" stroke="#c8a060" stroke-width="2"/>' },
    soeldnerruestung: { body: '#5a5e66', trim: '#2e3036', extra: '<path d="M60 108 q12 -14 26 -4 v18 h-26z M150 108 q-12 -14 -26 -4 v18 h26z" fill="#7a7e88" stroke="#2e3036" stroke-width="2"/><path d="M80 126 h50 M80 140 h50 M80 154 h50" stroke="#3a3c44" stroke-width="3"/>' },
    drachenruestung: { body: '#5a2018', trim: '#c8963a', extra: '<path d="M56 106 q14 -18 32 -6 v22 h-32z M154 106 q-14 -18 -32 -6 v22 h32z" fill="#7a2a1e" stroke="#c8963a" stroke-width="2"/>' + Array.from({ length: 4 }, (_, r) => Array.from({ length: 4 }, (_, c) => `<path d="M${84 + c * 12 + (r % 2) * 6} ${124 + r * 11} q6 8 12 0" stroke="#c8963a" stroke-width="1.5" fill="none" opacity=".8"/>`).join('')).join('') + '<path d="M105 116 l6 10 l-6 6 l-6 -6z" fill="#e8c060"/>' }
  };
  const WEAPON = {
    ast: '<path d="M160 100 q6 40 -2 110 l8 2 q8 -60 2 -112z" fill="#5a3e22" stroke="#3a2412" stroke-width="2"/><path d="M162 130 l10 -8" stroke="#5a3e22" stroke-width="4"/>',
    rostschwert: '<rect x="158" y="70" width="9" height="120" fill="#9a8a78"/><circle cx="162" cy="100" r="3" fill="#a0521e"/><circle cx="164" cy="140" r="4" fill="#a0521e"/><circle cx="160" cy="165" r="2.5" fill="#a0521e"/><rect x="146" y="188" width="33" height="7" fill="#4a3a2a"/><rect x="158" y="195" width="9" height="22" fill="#3a2614"/>',
    langschwert: '<path d="M158 50 h9 v140 h-9z" fill="#d8dce4"/><path d="M158 50 l4.5 -10 l4.5 10z" fill="#d8dce4"/><rect x="161.5" y="60" width="2" height="125" fill="#a8aeb8"/><rect x="140" y="188" width="45" height="7" rx="3" fill="#c8963a"/><rect x="158" y="195" width="9" height="24" fill="#3a2614"/><circle cx="162.5" cy="222" r="5" fill="#c8963a"/>',
    erzschwert: '<path d="M156 46 h13 v144 h-13z" fill="#6aa8e8"/><path d="M156 46 l6.5 -12 l6.5 12z" fill="#6aa8e8"/><rect x="160" y="56" width="5" height="130" fill="#bfe4ff" opacity=".8"/><rect x="138" y="188" width="49" height="8" rx="3" fill="#3a3e4a"/><rect x="157" y="196" width="11" height="24" fill="#22242a"/><circle cx="162.5" cy="120" r="40" fill="#6ab8ff" opacity=".12"/>'
  };
  function hero(equipped, size) {
    const a = ARMOR[equipped && equipped.armor] || ARMOR.none;
    const w = WEAPON[equipped && equipped.weapon] || '';
    const dj = equipped && equipped.armor === 'drachenruestung';
    return `<svg class="hero" viewBox="0 0 210 320" width="${size || 210}" aria-label="Dein Held">
      <ellipse cx="105" cy="308" rx="70" ry="9" fill="#000" opacity=".35"/>
      <rect x="82" y="200" width="20" height="96" rx="6" fill="#3a3026"/><rect x="108" y="200" width="20" height="96" rx="6" fill="#3a3026"/>
      <rect x="78" y="286" width="26" height="14" rx="4" fill="#221a12"/><rect x="106" y="286" width="26" height="14" rx="4" fill="#221a12"/>
      <path d="M70 108 q35 -16 70 0 l6 100 h-82 z" fill="${a.body}" stroke="${a.trim}" stroke-width="3"/>
      <rect x="66" y="196" width="78" height="10" fill="${a.trim}"/>
      ${a.extra}
      <path d="M68 112 q-14 30 -10 86 l12 0 q-2 -50 8 -78z" fill="${a.body}" stroke="${a.trim}" stroke-width="2"/>
      <path d="M142 112 q14 30 10 86 l-12 0 q2 -50 -8 -78z" fill="${a.body}" stroke="${a.trim}" stroke-width="2"/>
      <circle cx="64" cy="200" r="8" fill="#c89a72"/><circle cx="148" cy="200" r="8" fill="#c89a72"/>
      <rect x="97" y="88" width="16" height="16" fill="#b88a64"/>
      <ellipse cx="105" cy="72" rx="22" ry="25" fill="#c89a72"/>
      <path d="M83 66 q2 -26 22 -26 q22 0 22 26 q-6 -12 -22 -14 q-16 2 -22 14z" fill="#2a1e14"/>
      <path d="M86 78 q19 22 38 0 q-4 18 -19 20 q-15 -2 -19 -20z" fill="#3a2a1c" opacity=".85"/>
      <circle cx="97" cy="72" r="2.2" fill="#1a120a"/><circle cx="113" cy="72" r="2.2" fill="#1a120a"/>
      ${dj ? '<path d="M80 60 q25 -32 50 0 l-2 -10 q-23 -22 -46 0z" fill="#5a2018" stroke="#c8963a" stroke-width="2"/>' : ''}
      ${w}
    </svg>`;
  }

  function itemIcon(id, size) {
    const s = size || 56;
    const it = { ast: ['w', '#7a5530', '#5a3e22'], rostschwert: ['w', '#9a8a78', '#a0521e'], langschwert: ['w', '#d8dce4', '#c8963a'], erzschwert: ['w', '#6aa8e8', '#bfe4ff'], leder: ['a', '#6a4426', '#3a2414'], piratenruestung: ['a', '#2a2a3a', '#8a1e1e'], soeldnerruestung: ['a', '#6a6e78', '#2e3036'], drachenruestung: ['a', '#6a2018', '#c8963a'] }[id];
    if (!it) return '';
    const body = it[0] === 'w'
      ? (id === 'ast' ? `<path d="M20 52 q4 -20 10 -44 l5 1 q-4 24 -9 44z" fill="${it[1]}"/><path d="M28 30 l8 -6" stroke="${it[1]}" stroke-width="3"/>` : `<path d="M30 6 l4 6 v30 h-8 v-30z" fill="${it[1]}"/><rect x="18" y="42" width="24" height="5" rx="2" fill="${it[2]}"/><rect x="27" y="47" width="6" height="10" fill="#3a2614"/>`)
      : `<path d="M14 14 q16 -8 32 0 l4 8 l-4 4 v26 h-32 v-26 l-4 -4z" fill="${it[1]}" stroke="${it[2]}" stroke-width="2.5"/><path d="M24 14 q6 6 12 0" stroke="${it[2]}" stroke-width="2" fill="none"/>`;
    return `<svg width="${s}" height="${s}" viewBox="0 0 60 60" aria-hidden="true">${body}</svg>`;
  }

  const RUNE_GLYPHS = ['M30 14 L30 46 M30 14 L42 26 M30 26 L42 38', 'M20 18 L40 18 L20 42 L40 42', 'M20 20 Q30 34 40 20 M20 34 Q30 48 40 34', 'M22 46 L30 14 L38 46 M25 34 L35 34', 'M30 12 L30 48 M18 22 L42 38 M42 22 L18 38'];
  function rune(i, color, active, size) {
    const s = size || 36;
    return `<svg class="rune ${active ? 'on' : 'off'}" width="${s}" height="${s}" viewBox="0 0 60 60" aria-hidden="true">
      <path d="M12 8 Q30 2 48 8 Q56 30 48 52 Q30 58 12 52 Q4 30 12 8Z" fill="${active ? '#3a3430' : '#24201c'}" stroke="${active ? color : '#4a4038'}" stroke-width="2"/>
      <path d="${RUNE_GLYPHS[i]}" stroke="${active ? color : '#4a4038'}" stroke-width="4" stroke-linecap="round" fill="none"/>
    </svg>`;
  }

  /* ---------- Weltkarte (eigene Fantasiekarte) ---------- */
  const MAP_POS = [[300, 420], [420, 480], [520, 430], [640, 500], [175, 230], [300, 140], [690, 200], [110, 95]];
  function worldMap(chapters, states, unlocked) {
    const path = MAP_POS.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ');
    const nodes = chapters.map((ch, i) => {
      const [x, y] = MAP_POS[i];
      const st = states[i];
      const open = i < unlocked;
      const cls = st.done ? 'done' : (open ? 'open' : 'locked');
      const current = open && !st.done;
      return `<g class="map-node ${cls} ${current ? 'current' : ''}" data-ch="${i}" tabindex="${open ? 0 : -1}" role="button" aria-label="${ch.title}${open ? '' : ' (noch verschlossen)'}" transform="translate(${x} ${y})">
        ${current ? '<circle class="pulse" r="38" fill="none" stroke="#f0c060" stroke-width="3"/>' : ''}
        <circle r="31" fill="${open ? '#1a120a' : '#2a2622'}" stroke="${st.done ? '#e8c060' : (open ? '#b08440' : '#5a524a')}" stroke-width="4"/>
        <g transform="translate(-24 -24) scale(.48)" style="color:${open ? (ch.boss ? '#b8a0e0' : '#e0bc70') : '#6a6258'}">${SIGIL_PATHS[ch.sigil]}</g>
        ${st.done ? '<circle cx="22" cy="-22" r="10" fill="#3a6a2a" stroke="#e8c060" stroke-width="2"/><path d="M17 -22 l4 4 l7 -8" stroke="#fff" stroke-width="2.5" fill="none"/>' : ''}
        ${!open ? '<g transform="translate(14 -30)"><rect x="0" y="8" width="18" height="14" rx="2" fill="#5a524a"/><path d="M4 9 v-4 a5 5 0 0 1 10 0 v4" stroke="#5a524a" stroke-width="3" fill="none"/></g>' : ''}
        <text y="52" text-anchor="middle" class="map-label">${i + 1}. ${ch.title}</text>
      </g>`;
    }).join('');
    return `<svg class="worldmap" viewBox="0 0 800 600" role="img" aria-label="Weltkarte">
      <defs>
        <radialGradient id="parch" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#ecdcb4"/><stop offset=".7" stop-color="#d6bf8c"/><stop offset="1" stop-color="#a88a58"/></radialGradient>
        <pattern id="waves" width="40" height="16" patternUnits="userSpaceOnUse"><path d="M0 8 q10 -6 20 0 t20 0" stroke="#7a8a8a" stroke-width="1" fill="none" opacity=".45"/></pattern>
      </defs>
      <rect width="800" height="600" fill="url(#parch)"/>
      <rect width="800" height="600" fill="url(#waves)"/>
      <path d="M200 560 Q120 470 210 380 Q260 330 360 350 Q470 330 560 370 Q700 380 740 470 Q760 560 640 580 Q420 600 200 560Z" fill="#c8b07a" stroke="#6a5030" stroke-width="3"/>
      <path d="M560 300 Q560 150 680 120 Q780 120 780 230 Q770 320 660 330 Q590 330 560 300Z" fill="#b8a070" stroke="#6a5030" stroke-width="3"/>
      <path d="M40 300 Q20 180 80 70 Q180 20 330 60 Q400 120 360 220 Q330 300 230 310 Q120 330 40 300Z" fill="#a8a46a" stroke="#6a5030" stroke-width="3"/>
      ${[[600, 160], [640, 140], [700, 150], [740, 190], [620, 260]].map(([x, y]) => `<path d="M${x - 16} ${y + 12} L${x} ${y - 14} L${x + 16} ${y + 12}Z" fill="#8a7a5a" stroke="#5a4a30" stroke-width="1.5"/>`).join('')}
      ${[[120, 180], [150, 210], [220, 230], [260, 190], [90, 240], [200, 90], [250, 110]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#6a7a42" stroke="#4a5a2a"/>`).join('')}
      ${[[470, 500], [560, 540], [360, 520]].map(([x, y]) => `<path d="M${x} ${y} l6 -14 l6 14z" fill="#6a7a42"/>`).join('')}
      <text x="470" y="590" class="map-region">Khorinis</text>
      <text x="670" y="92" class="map-region">Minental</text>
      <text x="190" y="40" class="map-region">Jharkendar</text>
      <path d="${path}" fill="none" stroke="#6a3a1a" stroke-width="3" stroke-dasharray="8 7" opacity=".7"/>
      ${nodes}
      <g transform="translate(730 520)" opacity=".75"><circle r="34" fill="none" stroke="#6a5030" stroke-width="2"/><path d="M0 -40 L6 0 L0 40 L-6 0Z" fill="#6a5030"/><path d="M-40 0 L0 -5 L40 0 L0 5Z" fill="#6a5030" opacity=".6"/><text y="-44" text-anchor="middle" font-size="14" fill="#4a3018" font-family="Cinzel, serif">N</text></g>
    </svg>`;
  }

  root.ART = { scene: k => (SCENES[k] || SCENES.title)(), sigil, hero, itemIcon, rune, worldMap };
})(typeof self !== 'undefined' ? self : this);
