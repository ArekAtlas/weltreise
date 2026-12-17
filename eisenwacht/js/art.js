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

  /* ---------- Pixel-Renderer: Umriss + Licht/Schatten ----------
   * items: {x,y,w,h,c,layer} Rechtecke oder {raw,layer} für halbtransparente Effekte.
   * Die Rechtecke werden in ein Raster gezeichnet; daraus entstehen ein dunkler Umriss,
   * helle Oberkanten und dunkle Unter-/Rechtskanten. */
  function hex2rgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(x => x + x).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(hex, f) {
    if (!/^#/.test(hex)) return hex;
    const [r, g, b] = hex2rgb(hex), t = f > 0 ? 255 : 0, a = Math.abs(f);
    const c = v => Math.round(v + (t - v) * a).toString(16).padStart(2, '0');
    return '#' + c(r) + c(g) + c(b);
  }
  const OUTLINE = '#1c120c';
  function rasterLayer(rects, shade) {
    const grid = new Map(); const key = (x, y) => x + ',' + y;
    for (const q of rects) for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) grid.set(key(x, y), q.c);
    const out = new Map();
    for (const [k, c] of grid) {
      const [x, y] = k.split(',').map(Number);
      let col = c;
      if (shade) {
        if (!grid.has(key(x, y - 1))) col = mix(c, .22);
        else if (!grid.has(key(x, y + 1)) || !grid.has(key(x + 1, y))) col = mix(c, -.22);
        else if (!grid.has(key(x - 1, y))) col = mix(c, .1);
      }
      out.set(k, col);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nk = key(x + dx, y + dy); if (!grid.has(nk) && !out.has(nk)) out.set(nk, OUTLINE); }
    }
    for (const [k, c] of grid) if (out.get(k) === OUTLINE) out.set(k, c);
    // Zeilenweise zu Rechtecken zusammenfassen
    const rows = new Map();
    for (const [k, c] of out) { const [x, y] = k.split(',').map(Number); if (!rows.has(y)) rows.set(y, []); rows.get(y).push([x, c]); }
    let svg = '';
    for (const [y, cells] of rows) {
      cells.sort((a, b) => a[0] - b[0]);
      let i = 0;
      while (i < cells.length) {
        let j = i; while (j + 1 < cells.length && cells[j + 1][0] === cells[j][0] + 1 && cells[j + 1][1] === cells[i][1]) j++;
        svg += `<rect x="${cells[i][0]}" y="${y}" width="${j - i + 1}" height="1" fill="${cells[i][1]}"/>`;
        i = j + 1;
      }
    }
    return svg;
  }
  function pixelArt(items, opts) {
    opts = opts || {};
    const layers = {}; const order = [];
    for (const it of items) { const L = it.layer || 'body'; if (!layers[L]) { layers[L] = { rects: [], raw: [] }; order.push(L); } if (it.raw) layers[L].raw.push(it.raw); else if (/^rgba|^transparent/.test(it.c)) layers[L].raw.push(`<rect x="${it.x}" y="${it.y}" width="${it.w}" height="${it.h}" fill="${it.c}"/>`); else layers[L].rects.push(it); }
    return order.map(L => {
      const inner = layers[L].raw.join('') + rasterLayer(layers[L].rects, opts.shade !== false);
      return L === 'body' ? inner : `<g class="${L}" style="transform-origin:${opts.origin || '18px 21px'}">${inner}</g>`;
    }).join('');
  }
  function collector() {
    const items = []; let layer = 'body';
    return { items, r: (x, y, w, h, c) => items.push({ x, y, w, h, c, layer }), R: { push: s => items.push({ raw: s, layer }) }, setLayer: l => { layer = l; } };
  }

  function sky(id, top, bottom) {
    return `<defs><linearGradient id="sky-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>
      <radialGradient id="glow-${id}"><stop offset="0" stop-color="#ffcf6a" stop-opacity=".9"/><stop offset="1" stop-color="#ffcf6a" stop-opacity="0"/></radialGradient></defs>
      ${skyBands(top, bottom)}`;
  }
  // Himmel in Pixel-Streifen mit Raster-Übergängen (Retro-Look)
  function skyBands(top, bottom) {
    const a = hex2rgb(top), b = hex2rgb(bottom), N = 12, H = 300 / N; let o = '';
    const col = t => '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
    for (let i = 0; i < N; i++) {
      const c = col(i / (N - 1)); o += `<rect x="0" y="${i * H}" width="1200" height="${H + 1}" fill="${c}"/>`;
      if (i < N - 1) { const c2 = col((i + 1) / (N - 1)); o += `<rect x="0" y="${(i + 1) * H - 6}" width="1200" height="6" fill="url(#dither-${c2.slice(1)})"/><pattern id="dither-${c2.slice(1)}" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="3" height="3" fill="${c2}"/><rect x="3" y="3" width="3" height="3" fill="${c2}"/></pattern>`; }
    }
    o += `<rect x="0" y="300" width="1200" height="60" fill="${bottom}"/>`;
    return `<g shape-rendering="crispEdges">${o}</g>`;
  }
  // Glühwürmchen / Funken
  function motes(seed, n, color, y0, y1) {
    const r = seeded(seed); let o = '';
    for (let i = 0; i < n; i++) o += `<rect class="firefly" style="animation-delay:-${(r() * 4).toFixed(1)}s;animation-duration:${(3 + r() * 3).toFixed(1)}s" x="${q(r() * 1200, 4)}" y="${q(y0 + r() * (y1 - y0), 4)}" width="4" height="4" fill="${color}"/>`;
    return o;
  }
  // Grasbüschel im Vordergrund, die im Wind wippen
  function grass(seed, color) {
    const r = seeded(seed); let o = '<g shape-rendering="crispEdges">';
    for (let i = 0; i < 26; i++) { const x = q(r() * 1200, 4), h = 8 + q(r() * 12, 4); o += `<g class="tuft" style="animation-delay:-${(r() * 2).toFixed(1)}s"><rect x="${x}" y="${360 - h}" width="4" height="${h}" fill="${color}"/><rect x="${x - 6}" y="${360 - h + 6}" width="4" height="${h - 6}" fill="${color}"/><rect x="${x + 6}" y="${360 - h + 4}" width="4" height="${h - 4}" fill="${color}"/></g>`; }
    return o + '</g>';
  }
  const SCENE_EXTRA = {
    tower: () => motes(101, 16, '#e0c8ff', 120, 330) + grass(111, '#2e4a2e'),
    forge: () => motes(102, 14, '#ffb04a', 180, 330),
    market: () => grass(113, '#5a7a3a'),
    farm: () => grass(114, '#4a7a2a') + motes(104, 8, '#ffffff', 220, 320),
    coast: () => motes(105, 10, '#ffffff', 230, 330),
    canyon: () => motes(106, 14, '#ffb04a', 230, 330),
    valley: () => motes(107, 22, '#ffe88a', 150, 340) + grass(117, '#3a4a2a'),
    temple: () => motes(108, 26, '#e0b8ff', 120, 340) + grass(118, '#2a5a2a'),
    title: () => motes(109, 18, '#fff0b0', 160, 340) + grass(119, '#22382a')
  };
  function birds() {
    return [[60, 0, 22], [96, 7, 27], [40, 13, 31]].map(([y, d, dur]) => `<g class="bird" style="animation-delay:-${d}s;animation-duration:${dur}s"><g class="wing" fill="#3a3040" shape-rendering="crispEdges"><rect x="0" y="${y}" width="6" height="3"/><rect x="6" y="${y + 3}" width="6" height="3"/><rect x="12" y="${y}" width="6" height="3"/></g></g>`).join('');
  }
  function wrap(inner, cls) { return `<svg class="${cls || 'scene'}" viewBox="0 0 1200 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${inner}${birds()}</svg>`; }

  /* ---------- Landschaften im Pixel-Stil, hell und freundlich ---------- */
  const q = (v, s) => Math.round(v / s) * s;
  function stepRidge(seed, baseY, amp, step, fill) {
    const r = seeded(seed); let d = `M0 360 L0 ${q(baseY, 8)}`; let y = q(baseY, 8);
    for (let x = 0; x <= 1200; x += step) { const ny = q(baseY - r() * amp, 8); d += ` L${x} ${y} L${x} ${ny}`; y = ny; }
    return `<path d="${d} L1200 ${y} L1200 360 Z" fill="${fill}" shape-rendering="crispEdges"/>`;
  }
  function peaks(seed, baseY, amp, n, fill, snow) {
    const r = seeded(seed); let s = '';
    for (let i = 0; i < n; i++) {
      const cx = q(r() * 1200, 8), h = q(amp * (.5 + r() * .5), 8), w = q(h * (1.1 + r() * .6), 8);
      let d = `M${cx - w} ${baseY}`;
      for (let k = 0; k <= 10; k++) { const x = q(cx - w + k * w / 10, 8), y = q(baseY - h * (k / 10), 8); d += ` L${x} ${y}`; }
      for (let k = 10; k >= 0; k--) { const x = q(cx + w - k * w / 10, 8), y = q(baseY - h * (k / 10), 8); d += ` L${x} ${y}`; }
      s += `<path d="${d}Z" fill="${fill}" shape-rendering="crispEdges"/>`;
      if (snow) s += `<path d="M${q(cx - w * .22, 8)} ${q(baseY - h * .78, 8)} L${cx} ${q(baseY - h, 8)} L${q(cx + w * .22, 8)} ${q(baseY - h * .78, 8)} L${q(cx + w * .1, 8)} ${q(baseY - h * .72, 8)} L${q(cx - w * .08, 8)} ${q(baseY - h * .8, 8)}Z" fill="${snow}" shape-rendering="crispEdges"/>`;
    }
    return s;
  }
  function clouds(seed, n, color, maxY) {
    const r = seeded(seed); let s = '';
    for (let i = 0; i < n; i++) {
      const x = q(r() * 1150, 8), y = q(20 + r() * maxY, 8), w = q(60 + r() * 90, 8);
      s += `<g class="cloud" style="animation-duration:${(50 + r() * 60).toFixed(0)}s;animation-delay:-${(r() * 60).toFixed(0)}s" fill="${color}" shape-rendering="crispEdges" opacity=".9"><rect x="${x}" y="${y}" width="${w}" height="16"/><rect x="${x + 16}" y="${y - 8}" width="${w - 40}" height="8"/><rect x="${x + 32}" y="${y - 16}" width="${Math.max(16, w - 80)}" height="8"/></g>`;
    }
    return s;
  }
  function castle(x, y, s, fill, shade, win) {
    const R = (a, b, w, h, c) => `<rect x="${x + a * s}" y="${y - b * s}" width="${w * s}" height="${h * s}" fill="${c || fill}"/>`;
    const merlons = (a, b, w) => Array.from({ length: Math.floor(w / 2) }, (_, i) => R(a + i * 2, b + 1, 1, 1)).join('');
    let o = '<g shape-rendering="crispEdges">';
    o += R(0, 9, 30, 9) + merlons(0, 9, 30);                     // Mauer
    o += R(4, 20, 7, 20) + merlons(4, 20, 7) + R(4, 20, 7, 1, shade); // Turm links
    o += R(19, 24, 8, 24) + merlons(19, 24, 8);                   // Turm rechts
    o += R(11, 15, 8, 15) + merlons(11, 15, 8);                   // Bergfried
    o += R(13, 5, 4, 5, shade);                                   // Tor
    o += `<g class="flicker">${R(6, 15, 2, 3, win) + R(22, 19, 2, 3, win) + R(14, 11, 2, 2, win)}</g>`;
    o += R(23, 30, 1, 6, shade) + `<g class="flag">${R(24, 30, 4, 3, '#c84a3a')}${R(28, 29, 1, 1, '#c84a3a')}</g>`;     // Fahne
    return o + '</g>';
  }
  function pines(seed, n, y0, y1, fill) {
    const r = seeded(seed); let s = '<g shape-rendering="crispEdges">';
    for (let i = 0; i < n; i++) {
      const x = q(r() * 1200, 8), y = q(y0 + r() * (y1 - y0), 8), h = q(40 + r() * 40, 8);
      for (let k = 0; k < 4; k++) { const w = 8 + k * 8; s += `<rect x="${x - w / 2}" y="${y - h + k * h / 4}" width="${w}" height="${h / 4}" fill="${fill}"/>`; }
      s += `<rect x="${x - 4}" y="${y}" width="8" height="8" fill="#4a3220"/>`;
    }
    return s + '</g>';
  }
  function house(x, y, w, h, wall, roof) {
    return `<g shape-rendering="crispEdges"><rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${wall}"/>${Array.from({ length: 4 }, (_, k) => `<rect x="${x - 8 + k * 8}" y="${y - h - 8 - k * 8}" width="${w + 16 - k * 16}" height="8" fill="${roof}"/>`).join('')}<rect x="${x + w / 2 - 6}" y="${y - 20}" width="12" height="20" fill="#4a3018"/><rect x="${x + 8}" y="${y - h + 12}" width="10" height="10" fill="#ffd888"/></g>`;
  }
  function sun(x, y, r, c) { return `<g shape-rendering="crispEdges" fill="${c}"><rect x="${x - r}" y="${y - r / 2}" width="${2 * r}" height="${r}"/><rect x="${x - r / 2}" y="${y - r}" width="${r}" height="${2 * r}"/><rect x="${x - r * .8}" y="${y - r * .8}" width="${r * 1.6}" height="${r * 1.6}"/></g>`; }

  const SCENES = {
    tower() {
      return wrap(sky('tower', '#5a6aa8', '#e8a87a') + sun(980, 230, 40, '#ffe0a0') + clouds(3, 5, '#f4d8c8', 90) +
        peaks(11, 280, 170, 6, '#7a82a8', '#e8ecf4') + castle(560, 250, 6, '#6a7090', '#545a78', '#ffe08a') +
        stepRidge(12, 290, 50, 48, '#5a7a5a') + pines(13, 14, 300, 340, '#3a5a3a') +
        `<g shape-rendering="crispEdges"><rect x="820" y="64" width="88" height="296" fill="#5a5470"/><rect x="808" y="56" width="112" height="16" fill="#4a4460"/>${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${808 + i * 20}" y="40" width="12" height="16" fill="#4a4460"/>`).join('')}<rect x="852" y="110" width="24" height="32" fill="#c8a0ff"/><rect x="852" y="190" width="24" height="32" fill="#ffd888"/><rect x="848" y="300" width="32" height="60" fill="#2e2a3a"/></g>
         <circle class="pulse-glow" cx="864" cy="126" r="46" fill="#c8a0ff" opacity=".25"/>` + stepRidge(14, 345, 16, 40, '#3e5a3a'));
    },
    forge() {
      return wrap(sky('forge', '#6aa0d8', '#f0c890') + sun(200, 70, 32, '#fff0b0') + clouds(21, 4, '#ffffff', 70) +
        peaks(22, 250, 120, 5, '#8aa0b8', '#ffffff') + castle(840, 200, 5, '#8a8a9a', '#6a6a7a', '#ffe08a') +
        stepRidge(23, 260, 30, 64, '#7a9a5a') +
        house(60, 330, 90, 70, '#c8b090', '#8a3a2a') + house(200, 320, 70, 60, '#d8c0a0', '#6a4a8a') + house(980, 330, 100, 80, '#c8b090', '#8a3a2a') +
        `<g shape-rendering="crispEdges"><rect x="480" y="200" width="240" height="140" fill="#8a7058"/>${Array.from({ length: 4 }, (_, k) => `<rect x="${464 + k * 16}" y="${192 - k * 16}" width="${272 - k * 32}" height="16" fill="#5a3a2a"/>`).join('')}
         <rect x="660" y="100" width="32" height="100" fill="#6a5a4a"/><rect class="flicker fast" x="540" y="260" width="80" height="80" fill="#ff9a3a"/><rect class="flicker" x="556" y="276" width="48" height="64" fill="#ffd060"/>
         ${[0, 1, 2, 3].map(i => `<rect class="smoke" style="animation-delay:-${i * 1.5}s" x="${664 + i * 4}" y="80" width="${24 + i * 4}" height="${24 + i * 4}" fill="#d8d8d8"/>`).join('')}
         <rect x="400" y="310" width="64" height="12" fill="#3a3a44"/><rect x="416" y="322" width="32" height="18" fill="#3a3a44"/></g>
         <circle cx="580" cy="300" r="110" fill="url(#glow-forge)" opacity=".35"/>` + `<rect y="340" width="1200" height="20" fill="#8a7a60" shape-rendering="crispEdges"/>`);
    },
    market() {
      const st = ['#c84a3a', '#3a7ac8', '#d8a83a', '#4a9a4a'];
      return wrap(sky('market', '#5aa0e8', '#cfe8f8') + sun(1060, 60, 30, '#fff4c0') + clouds(31, 6, '#ffffff', 80) +
        castle(470, 170, 6, '#9a9aaa', '#7a7a8a', '#ffe08a') + stepRidge(32, 200, 20, 80, '#8aa86a') +
        house(20, 300, 110, 90, '#e0d0b0', '#9a4a2a') + house(170, 290, 90, 80, '#d8c8a8', '#5a6a9a') + house(900, 300, 120, 100, '#e0d0b0', '#9a4a2a') + house(1060, 290, 100, 80, '#d0c0a0', '#6a8a4a') +
        `<rect y="300" width="1200" height="60" fill="#b8a888" shape-rendering="crispEdges"/>` +
        st.map((c, i) => { const x = 300 + i * 150; return `<g shape-rendering="crispEdges"><rect x="${x}" y="280" width="120" height="56" fill="#8a6a48"/>${[0, 1, 2, 3, 4, 5].map(k => `<rect x="${x - 8 + k * 24}" y="256" width="24" height="24" fill="${k % 2 ? '#f4ecd8' : c}"/>`).join('')}<rect x="${x + 10}" y="296" width="16" height="12" fill="#e05a3a"/><rect x="${x + 34}" y="296" width="16" height="12" fill="#e8c040"/><rect x="${x + 58}" y="296" width="16" height="12" fill="#6ab04a"/></g>`; }).join(''));
    },
    farm() {
      return wrap(sky('farm', '#6ab0e8', '#e0f0f8') + sun(220, 70, 34, '#fff4b0') + clouds(41, 6, '#ffffff', 80) +
        peaks(42, 220, 110, 5, '#8aa8c0', '#ffffff') + castle(960, 190, 4, '#9a9aaa', '#7a7a8a', '#ffe08a') +
        stepRidge(43, 230, 30, 72, '#8ab85a') +
        Array.from({ length: 6 }, (_, i) => `<rect x="0" y="${248 + i * 18}" width="1200" height="18" fill="${['#c8b048', '#9ac05a', '#d8c060', '#8ab04a', '#c8a840', '#7aa040'][i]}" shape-rendering="crispEdges"/>`).join('') +
        `<g shape-rendering="crispEdges"><rect x="640" y="190" width="200" height="110" fill="#a84a32"/>${Array.from({ length: 5 }, (_, k) => `<rect x="${624 + k * 16}" y="${182 - k * 16}" width="${232 - k * 32}" height="16" fill="#6a3a22"/>`).join('')}<rect x="712" y="232" width="56" height="68" fill="#4a2a18"/><rect x="720" y="240" width="8" height="52" fill="#e8d0a0"/><rect x="752" y="240" width="8" height="52" fill="#e8d0a0"/>
         <rect x="880" y="236" width="48" height="64" fill="#d8b860"/><rect x="872" y="228" width="64" height="12" fill="#c8a848"/></g>` +
        `<g shape-rendering="crispEdges" fill="#7a5a32">${Array.from({ length: 14 }, (_, i) => `<rect x="${i * 40}" y="312" width="8" height="32"/>`).join('')}<rect x="0" y="318" width="560" height="6"/><rect x="0" y="332" width="560" height="6"/></g>`);
    },
    coast() {
      return wrap(sky('coast', '#4aa0e0', '#c8ecf8') + sun(900, 80, 36, '#fff8c8') + clouds(51, 5, '#ffffff', 80) +
        `<rect y="224" width="1200" height="136" fill="#2a8ac0" shape-rendering="crispEdges"/>` +
        Array.from({ length: 30 }, (_, i) => `<rect x="${(i * 97) % 1200}" y="${232 + (i * 37) % 100}" width="${24 + (i % 3) * 16}" height="4" fill="#8ad0f0" class="wave" style="animation-delay:-${(i % 5) * .7}s" shape-rendering="crispEdges"/>`).join('') +
        `<g class="ship" shape-rendering="crispEdges"><rect x="540" y="248" width="240" height="24" fill="#6a4026"/><rect x="560" y="272" width="200" height="16" fill="#5a3420"/><rect x="656" y="120" width="8" height="128" fill="#4a2a18"/>
         <rect x="664" y="128" width="72" height="104" fill="#f4ecd8"/><rect x="592" y="144" width="64" height="88" fill="#e8dcc0"/><rect x="664" y="112" width="40" height="16" fill="#c83a2a"/></g>
         <path d="M0 360 L0 232 L64 232 L64 248 L160 248 L160 264 L280 264 L280 296 L360 296 L360 360Z" fill="#e8d098" shape-rendering="crispEdges"/>
         <g shape-rendering="crispEdges"><rect x="144" y="136" width="12" height="112" fill="#8a5a30"/>${[[-56, 0], [-40, -8], [16, -8], [32, 0], [-24, -16], [0, -16]].map(([dx, dy]) => `<rect x="${150 + dx}" y="${132 + dy}" width="${dx < 0 ? -dx : 40}" height="12" fill="#3a9a3a"/>`).join('')}<rect x="120" y="120" width="64" height="16" fill="#2a8a2a"/></g>
         <path d="M1200 360 L1200 180 L1104 180 L1104 216 L1024 216 L1024 264 L960 264 L960 360Z" fill="#8a9a6a" shape-rendering="crispEdges"/>` +
        castle(1080, 180, 3, '#8a8a9a', '#6a6a7a', '#ffe08a'));
    },
    canyon() {
      return wrap(sky('canyon', '#6aa8d8', '#f8d8a8') + sun(600, 60, 30, '#fff4c0') + clouds(61, 3, '#ffffff', 60) +
        `<path d="M0 0 L0 360 L280 360 L280 272 L232 272 L232 184 L272 184 L272 96 L216 96 L216 0Z" fill="#c8784a" shape-rendering="crispEdges"/><path d="M0 40 L180 40 L180 360 L0 360Z" fill="#a8603a" shape-rendering="crispEdges"/>
         <path d="M1200 0 L1200 360 L920 360 L920 256 L968 256 L968 160 L912 160 L912 72 L976 72 L976 0Z" fill="#c8784a" shape-rendering="crispEdges"/><path d="M1200 60 L1040 60 L1040 360 L1200 360Z" fill="#a8603a" shape-rendering="crispEdges"/>` +
        peaks(62, 250, 90, 3, '#d8a070') + castle(520, 240, 3, '#9a8a7a', '#7a6a5a', '#ffe08a') +
        `<rect y="288" width="1200" height="72" fill="#d8a870" shape-rendering="crispEdges"/>` +
        [[360, '#8a6a4a'], [540, '#6a5a8a'], [720, '#8a4a3a']].map(([x, c]) => `<g shape-rendering="crispEdges">${Array.from({ length: 6 }, (_, k) => `<rect x="${x + 48 - k * 8 - 8}" y="${216 + k * 12}" width="${16 + k * 16}" height="12" fill="${c}"/>`).join('')}<rect x="${x + 40}" y="264" width="16" height="24" fill="#2a1a10"/></g>`).join('') +
        `<g shape-rendering="crispEdges"><rect x="616" y="316" width="40" height="8" fill="#5a3a22"/><rect class="flicker fast" x="624" y="300" width="24" height="16" fill="#ff8a2a"/><rect class="flame" x="632" y="288" width="8" height="12" fill="#ffd060"/></g>`);
    },
    valley() {
      return wrap(sky('valley', '#7a8aa8', '#e8c8a0') + clouds(71, 6, '#e8e4e8', 90) +
        peaks(72, 270, 200, 7, '#6a6478', '#ffffff') +
        `<g shape-rendering="crispEdges"><rect x="1000" y="88" width="48" height="16" fill="#9a9aa0" opacity=".7"/><rect x="1016" y="56" width="56" height="24" fill="#b8b8bc" opacity=".5"/></g>` +
        stepRidge(73, 250, 30, 56, '#7a7a5a') +
        `<path d="M440 280 L440 232 L520 232 L520 200 L760 200 L760 232 L840 232 L840 280Z" fill="#6a6a58" shape-rendering="crispEdges"/>` + castle(530, 200, 7, '#8a8690', '#6a6670', '#ffb060') +
        pines(74, 12, 300, 340, '#4a6a3a') + `<rect y="340" width="1200" height="20" fill="#5a6a3a" shape-rendering="crispEdges"/>` +
        `<g shape-rendering="crispEdges" fill="#4a3a4a"><rect x="300" y="80" width="40" height="8"/><rect x="276" y="72" width="24" height="8"/><rect x="340" y="72" width="24" height="8"/><rect x="316" y="88" width="8" height="8"/></g>`);
    },
    temple() {
      return wrap(sky('temple', '#4a3a80', '#d8a0b8') + sun(300, 70, 30, '#fffad0') + clouds(81, 4, '#ffffff', 70) +
        peaks(82, 230, 120, 5, '#6a9a8a') + stepRidge(83, 240, 30, 56, '#4a8a4a') +
        `<g shape-rendering="crispEdges">${[0, 1, 2, 3].map(k => `<rect x="${380 + k * 32}" y="${296 - k * 32}" width="${440 - k * 64}" height="32" fill="${k % 2 ? '#a8a088' : '#b8b098'}"/>`).join('')}
         <rect x="536" y="136" width="128" height="40" fill="#a8a088"/><rect x="520" y="128" width="160" height="8" fill="#8a826a"/>
         ${[548, 588, 628].map(x => `<rect x="${x}" y="176" width="16" height="24" fill="#8a826a"/>`).join('')}
         <rect class="flicker" x="576" y="232" width="48" height="96" fill="#a050ff"/><rect x="584" y="240" width="32" height="88" fill="#e0b8ff"/></g>
         <circle class="pulse-glow" cx="600" cy="280" r="130" fill="#b070ff" opacity=".22"/>` +
        (() => { const r = seeded(84); let s = ''; for (let i = 0; i < 22; i++) s += `<rect class="mote" x="${q(460 + r() * 280, 4)}" y="${q(150 + r() * 170, 4)}" width="4" height="4" fill="#e0fff8"/>`; return s; })() +
        pines(85, 10, 320, 350, '#2a7a3a') + `<g shape-rendering="crispEdges">${Array.from({ length: 10 }, (_, i) => `<rect x="${i * 130 - 20}" y="${330 - (i % 3) * 8}" width="90" height="40" fill="#3a8a3a"/>`).join('')}</g>`);
    },
    title() {
      return wrap(sky('title', '#4a6ab8', '#f8b888') + sun(940, 230, 50, '#fff0b0') + clouds(91, 7, '#f8dcd0', 120) +
        peaks(92, 300, 200, 7, '#6a6a98', '#f4f0f8') + castle(380, 260, 9, '#5a5a7a', '#48486a', '#ffe08a') +
        stepRidge(93, 300, 40, 48, '#4a6a4a') + pines(94, 18, 320, 352, '#2e4a32') + stepRidge(95, 350, 10, 40, '#263c2a'));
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

  /* ---------- Held im Pixel-Stil mit sichtbarer Rüstung ---------- */
  // Aussehen je Rang, wenn keine Rüstung angelegt ist
  const RANK_OUTFIT = ['rags', 'farmer', 'apprentice', 'bandit', 'pirate', 'merc', 'mercHeavy', 'dragon'];
  const ITEM_OUTFIT = { leder: 'leather', piratenruestung: 'pirate', soeldnerruestung: 'mercHeavy', drachenruestung: 'dragon', paladinruestung: 'paladin', magierrobe: 'mage' };
  const SKIN = '#e0a878', SKIN_D = '#c08458', HAIR = '#c8a050';
  const ROBES = ['mage', 'wizard', 'dress'];
  function heroRects(outfit, weapon, look) {
    const P = collector(), r = P.r, R = P.R;
    const O = {
      rags: { body: '#8a7d68', dark: '#6a5e4c', sleeve: SKIN, pants: '#5e4e3a', boots: '#4a3a2a', belt: '#b89a62' },
      farmer: { body: '#7a8a4a', dark: '#5a6a34', sleeve: '#7a8a4a', pants: '#6a5232', boots: '#4a3220', belt: '#4a3220' },
      apprentice: { body: '#d0c0a0', dark: '#a89878', sleeve: '#d0c0a0', pants: '#4a3a2a', boots: '#3a2a1a', belt: '#5a3a22' },
      bandit: { body: '#4e3e30', dark: '#382c22', sleeve: '#3e3226', pants: '#3a3028', boots: '#241a12', belt: '#6a4a2a' },
      pirate: { body: '#2e3e6a', dark: '#1e2a4a', sleeve: '#2e3e6a', pants: '#4a3a2a', boots: '#1e1610', belt: '#b02e2e' },
      leather: { body: '#8a5a30', dark: '#5a3418', sleeve: '#74482a', pants: '#4a3a2a', boots: '#2a1a10', belt: '#3a2210' },
      merc: { body: '#6a5a48', dark: '#4a3e30', sleeve: '#5a4a3a', pants: '#4a4038', boots: '#2a2018', belt: '#3a2a1a', plate: '#9aa0aa' },
      mercHeavy: { body: '#8a909c', dark: '#5a606c', sleeve: '#9aa0aa', pants: '#6a707a', boots: '#3a3e46', belt: '#4a2a1a', plate: '#b8bec8' },
      dragon: { body: '#7a2a1e', dark: '#4a1610', sleeve: '#6a2418', pants: '#5a2018', boots: '#2a0e08', belt: '#d8a840', plate: '#8a3424', gold: '#e8b848', cape: '#5a1410' },
      paladin: { body: '#c8ccd6', dark: '#8a909c', sleeve: '#b8bcc6', pants: '#a8acb6', boots: '#6a707a', belt: '#d8a840', plate: '#eef0f6', gold: '#e8c050', cape: '#2a4a9a' },
      mage: { body: '#2a3a8a', dark: '#1a2660', sleeve: '#2a3a8a', pants: '#2a3a8a', boots: '#1a1a2a', belt: '#e0b848', gold: '#e8c050' },
      wizard: { body: '#6a3a9a', dark: '#4a2470', sleeve: '#6a3a9a', pants: '#6a3a9a', boots: '#2a1a3a', belt: '#e0b848', gold: '#e8c050' },
      dress: { body: '#3a8a5a', dark: '#2a6a42', sleeve: '#3a8a5a', pants: '#3a8a5a', boots: '#4a3020', belt: '#7a5232', gold: '#3a8a5a' },
      smith: { body: '#8a6a4a', dark: '#6a4e34', sleeve: '#d89a6a', pants: '#4a3a2a', boots: '#2a1a10', belt: '#3a2614' },
      guard: { body: '#8a909c', dark: '#5a606c', sleeve: '#9aa0aa', pants: '#5a606c', boots: '#2e3036', belt: '#5a3a1a', plate: '#b8bec8' },
      captain: { body: '#9a2a2a', dark: '#6a1a1a', sleeve: '#9a2a2a', pants: '#3a2a22', boots: '#1e1610', belt: '#e0b848' },
      ranger: { body: '#3a6a3a', dark: '#2a4a2a', sleeve: '#4a5a32', pants: '#5a4a32', boots: '#3a2a1a', belt: '#6a4a2a' },
      shadow: { body: '#2a2234', dark: '#14101c', sleeve: '#2a2234', pants: '#1e1a28', boots: '#0e0a14', belt: '#a050ff', plate: '#3a3048', gold: '#a050ff', cape: '#3a1050' }
    }[outfit] || {};
    r(5, 32, 14, 1, 'rgba(0,0,0,.28)'); r(7, 33, 10, 1, 'rgba(0,0,0,.18)');
    if (O.cape) { r(6, 12, 12, 19, O.cape); r(5, 28, 14, 3, O.cape); }
    // Beine und Stiefel
    const robe = ROBES.includes(outfit);
    if (!robe) {
      r(8, 22, 3, 8, O.pants); r(13, 22, 3, 8, O.pants); r(10, 22, 1, 8, O.dark); r(15, 22, 1, 8, O.dark);
      r(7, 29, 4, 3, O.boots); r(13, 29, 4, 3, O.boots);
      if (outfit === 'rags') { r(8, 28, 3, 1, '#7a6a50'); r(13, 28, 3, 1, '#7a6a50'); }
      if (O.gold) { r(8, 25, 3, 1, O.gold); r(13, 25, 3, 1, O.gold); }
    }
    // Arme
    r(5, 12, 2, 8, O.sleeve); r(17, 12, 2, 8, O.sleeve);
    if (outfit === 'mercHeavy') for (let y = 13; y < 20; y++) { r(5 + (y % 2), y, 1, 1, '#6a707a'); r(17 + (y % 2), y, 1, 1, '#6a707a'); }
    const sk = (look && look.skin) || SKIN, glove = ['mercHeavy', 'dragon', 'paladin', 'guard', 'shadow'].includes(outfit);
    r(5, 20, 2, 2, glove ? O.dark : sk); r(17, 20, 2, 2, glove ? O.dark : sk);
    // Körper
    if (robe) {
      r(7, 12, 10, 10, O.body); r(6, 22, 12, 9, O.body); r(6, 30, 12, 1, O.dark); r(11, 12, 2, 19, O.gold); r(7, 20, 10, 1, O.belt);
      r(4, 12, 3, 9, O.body); r(17, 12, 3, 9, O.body); r(4, 20, 3, 1, O.gold); r(17, 20, 3, 1, O.gold);
      r(8, 31, 3, 1, O.boots); r(13, 31, 3, 1, O.boots);
    } else {
      r(7, 12, 10, 10, O.body); r(7, 12, 1, 10, O.dark); r(16, 12, 1, 10, O.dark); r(7, 20, 10, 1, O.belt);
    }
    // Details je Rüstung
    switch (outfit) {
      case 'rags': [7, 9, 11, 13, 15].forEach(x => r(x, 22, 1, 1, O.body)); r(9, 15, 1, 2, O.dark); r(14, 13, 1, 2, O.dark); break;
      case 'farmer': r(8, 12, 2, 8, '#6a4a2a'); r(14, 12, 2, 8, '#6a4a2a'); break;
      case 'apprentice': r(8, 14, 8, 10, '#7a5232'); r(8, 14, 8, 1, '#5a3a20'); r(11, 13, 2, 1, '#5a3a20'); break;
      case 'bandit': for (let i = 0; i < 6; i++) r(8 + i, 13 + i, 1, 1, '#6a4a2a'); r(15, 19, 1, 3, '#b8b8c0'); break;
      case 'pirate': r(11, 12, 2, 4, '#e8e0d0'); r(7, 19, 10, 2, O.belt); r(16, 20, 2, 3, O.belt); r(6, 20, 1, 6, O.body); r(17, 20, 1, 6, O.body); r(8, 13, 1, 1, '#d8b040'); r(15, 13, 1, 1, '#d8b040'); break;
      case 'leather': for (let i = 0; i < 8; i++) { r(8 + i, 12 + i, 1, 1, O.dark); r(15 - i, 12 + i, 1, 1, O.dark); } r(11, 20, 2, 1, '#d8b040'); break;
      case 'merc': r(8, 13, 8, 5, O.plate); r(8, 15, 8, 1, '#7a808a'); r(4, 11, 4, 3, O.plate); r(16, 11, 4, 3, O.plate); r(4, 13, 4, 1, '#7a808a'); r(16, 13, 4, 1, '#7a808a'); break;
      case 'mercHeavy': r(8, 13, 8, 7, O.plate); r(8, 15, 8, 1, O.dark); r(8, 18, 8, 1, O.dark); r(3, 10, 5, 4, O.plate); r(16, 10, 5, 4, O.plate); r(3, 13, 5, 1, O.dark); r(16, 13, 5, 1, O.dark); r(11, 13, 2, 2, '#7a2a1a'); break;
      case 'dragon':
        r(8, 13, 8, 7, O.plate); for (let y = 14; y < 20; y += 2) for (let x = 8 + (y % 4 ? 1 : 0); x < 16; x += 2) r(x, y, 1, 1, '#a84a30');
        r(7, 12, 10, 1, O.gold); r(11, 14, 2, 2, O.gold);
        r(2, 9, 6, 4, O.plate); r(16, 9, 6, 4, O.plate); r(2, 12, 6, 1, O.gold); r(16, 12, 6, 1, O.gold); r(2, 8, 1, 1, O.gold); r(21, 8, 1, 1, O.gold); r(3, 7, 1, 1, O.gold); r(20, 7, 1, 1, O.gold);
        break;
      case 'dress': r(9, 14, 6, 13, '#f0ece0'); r(9, 14, 6, 1, '#d8d0c0'); r(11, 12, 2, 2, '#f0ece0'); break;
      case 'smith': r(8, 14, 8, 11, '#5a3a22'); r(8, 14, 8, 1, '#3a2614'); r(10, 17, 4, 2, '#7a5232'); break;
      case 'guard': r(9, 13, 6, 10, '#2a4a9a'); r(11, 15, 2, 4, '#e8c050'); r(10, 16, 4, 1, '#e8c050'); r(3, 10, 5, 4, O.plate); r(16, 10, 5, 4, O.plate); r(3, 13, 5, 1, O.dark); r(16, 13, 5, 1, O.dark); break;
      case 'captain': r(11, 12, 2, 5, '#f0e8d8'); r(7, 12, 1, 14, O.belt); r(16, 12, 1, 14, O.belt); r(6, 20, 1, 6, O.body); r(17, 20, 1, 6, O.body); r(7, 19, 10, 2, '#2a1a12'); r(11, 19, 2, 2, '#e8c050'); break;
      case 'ranger': for (let i = 0; i < 8; i++) r(8 + i, 12 + i, 1, 1, '#6a4a2a'); r(5, 11, 3, 3, '#2e5a2e'); r(16, 11, 3, 3, '#2e5a2e'); r(4, 13, 2, 8, '#8a5a30'); break;
      case 'shadow':
        r(8, 13, 8, 7, O.plate); r(7, 12, 10, 1, O.gold); r(11, 14, 2, 3, O.gold); r(10, 15, 4, 1, O.gold);
        r(2, 9, 6, 4, O.plate); r(16, 9, 6, 4, O.plate); r(2, 12, 6, 1, O.gold); r(16, 12, 6, 1, O.gold); r(2, 7, 1, 2, '#d8d0e8'); r(21, 7, 1, 2, '#d8d0e8'); r(4, 8, 1, 1, '#d8d0e8'); r(19, 8, 1, 1, '#d8d0e8');
        break;
      case 'paladin':
        r(9, 12, 6, 12, '#f2eee2'); r(11, 15, 2, 4, O.gold); r(10, 16, 4, 2, O.gold); r(9, 23, 6, 1, O.gold);
        r(3, 10, 5, 4, O.plate); r(16, 10, 5, 4, O.plate); r(3, 13, 5, 1, O.dark); r(16, 13, 5, 1, O.dark); r(4, 10, 2, 1, '#ffffff'); r(17, 10, 2, 1, '#ffffff');
        break;
    }
    // Kopf
    if (look) headLook(r, R, look);
    else {
    r(10, 10, 4, 2, SKIN);
    r(9, 3, 6, 7, SKIN); r(9, 9, 6, 1, SKIN_D);
    r(10, 6, 1, 1, '#2a1a10'); r(13, 6, 1, 1, '#2a1a10'); r(11, 8, 2, 1, '#9a5a3a');
    if (outfit === 'mage') { r(8, 2, 8, 3, O.dark); r(8, 3, 1, 8, O.dark); r(15, 3, 1, 8, O.dark); r(9, 2, 6, 1, O.body); r(8, 10, 8, 2, O.dark); }
    else if (outfit === 'farmer') { r(9, 2, 6, 2, HAIR); r(6, 3, 12, 1, '#d8b860'); r(9, 1, 6, 2, '#e0c070'); }
    else if (outfit === 'pirate') { r(9, 2, 6, 2, '#b02e2e'); r(15, 3, 2, 1, '#b02e2e'); r(16, 4, 1, 2, '#b02e2e'); r(9, 4, 1, 2, HAIR); r(14, 4, 1, 2, HAIR); }
    else if (outfit === 'paladin') { r(8, 1, 8, 4, O.plate); r(8, 4, 1, 5, O.plate); r(15, 4, 1, 5, O.plate); r(9, 1, 6, 1, '#ffffff'); r(11, 0, 2, 1, O.gold); }
    else if (outfit === 'mercHeavy') { r(8, 1, 8, 4, O.body); r(8, 4, 1, 4, O.body); r(15, 4, 1, 4, O.body); r(11, 4, 2, 4, O.dark); }
    else if (outfit === 'dragon') { r(9, 2, 6, 2, HAIR); r(8, 3, 1, 4, HAIR); r(15, 3, 1, 4, HAIR); r(9, 4, 6, 1, O.gold); r(11, 3, 2, 1, '#e8b848'); r(10, 9, 4, 1, '#6a4028'); }
    else if (outfit === 'bandit') { r(9, 2, 6, 2, HAIR); r(8, 3, 1, 4, HAIR); r(15, 3, 1, 4, HAIR); r(9, 8, 6, 3, '#8a3a2a'); }
    else { r(9, 2, 6, 2, HAIR); r(8, 3, 1, 4, HAIR); r(15, 3, 1, 4, HAIR); if (outfit === 'rags') r(10, 9, 4, 1, '#8a6a4a'); }
    }
    // Waffe in der rechten Hand (eigene Gruppe, damit sie beim Angriff schwingt)
    P.setLayer('weapon');
    switch (weapon) {
      case 'hammer': r(18, 10, 1, 13, '#6a4626'); r(16, 6, 5, 4, '#6a6e78'); r(16, 6, 5, 1, '#9aa0aa'); break;
      case 'bow': r(20, 5, 1, 2, '#8a5a30'); r(21, 7, 1, 12, '#8a5a30'); r(20, 19, 1, 2, '#8a5a30'); r(19, 6, 1, 14, '#e8e0d0'); break;
      case 'shadowblade': R.push('<rect x="15" y="0" width="7" height="21" fill="#c070ff" opacity=".2"/>'); r(17, 2, 2, 17, '#7a3ab8'); r(18, 3, 1, 15, '#e8b8ff'); r(17, 1, 1, 1, '#7a3ab8'); r(15, 19, 6, 1, '#2a2234'); r(17, 20, 2, 3, '#14101c'); break;
      case 'ast': r(18, 9, 1, 14, '#6a4626'); r(19, 12, 1, 1, '#6a4626'); r(17, 15, 1, 1, '#6a4626'); r(18, 8, 2, 1, '#7a5630'); break;
      case 'rostschwert': r(18, 8, 1, 11, '#a8a090'); r(18, 11, 1, 1, '#b0581e'); r(18, 15, 1, 1, '#b0581e'); r(16, 19, 5, 1, '#5a4a3a'); r(18, 20, 1, 3, '#3a2614'); break;
      case 'langschwert': r(18, 3, 1, 16, '#e4e8f0'); r(19, 5, 1, 13, '#a8b0bc'); r(18, 2, 1, 1, '#c8ccd4'); r(16, 19, 5, 1, '#d8a840'); r(18, 20, 1, 3, '#3a2614'); r(18, 23, 1, 1, '#d8a840'); break;
      case 'erzschwert': R.push('<rect x="15" y="0" width="7" height="21" fill="#8ad0ff" opacity=".18"/>'); r(17, 2, 2, 17, '#5a9ae0'); r(18, 3, 1, 15, '#d4f0ff'); r(17, 1, 1, 1, '#5a9ae0'); r(15, 19, 6, 1, '#3a3e4a'); r(17, 20, 2, 3, '#22242a'); break;
    }
    if (!weapon && (outfit === 'mage' || outfit === 'wizard')) { const g = (look && look.staffGem) || '#8ad0ff'; r(19, 4, 1, 20, '#6a4626'); R.push(`<rect x="16" y="0" width="7" height="7" fill="${g}" opacity=".25"/>`); r(18, 2, 3, 3, g); r(19, 3, 1, 1, '#ffffff'); }
    return pixelArt(P.items);
  }

  function headLook(r, R, L) {
    const sk = L.skin || SKIN, hc = L.hairColor || HAIR, bc = L.beardColor || hc, hat = L.hatColor || '#3a2a4a';
    r(10, 10, 4, 2, sk); r(9, 3, 6, 7, sk); r(9, 9, 6, 1, 'rgba(0,0,0,.12)');
    const eye = L.glow || '#2a1a10';
    if (L.glow) R.push(`<rect x="9" y="5" width="6" height="3" fill="${L.glow}" opacity=".3"/>`);
    r(10, 6, 1, 1, eye); r(13, 6, 1, 1, eye); r(11, 8, 2, 1, '#8a4a3a');
    if (L.hair === 'short' || L.hair === 'bun') { r(9, 2, 6, 2, hc); r(8, 3, 1, 4, hc); r(15, 3, 1, 4, hc); }
    if (L.hair === 'long') { r(9, 2, 6, 2, hc); r(8, 3, 1, 10, hc); r(15, 3, 1, 10, hc); r(7, 6, 1, 7, hc); r(16, 6, 1, 7, hc); }
    if (L.hair === 'bun') { r(10, 0, 4, 2, hc); r(11, -1, 2, 1, hc); }
    if (L.beard === true) { r(9, 8, 6, 3, bc); r(10, 11, 4, 1, bc); r(11, 8, 2, 1, '#5a2a1a'); }
    if (L.beard === 'moustache') { r(10, 8, 4, 1, bc); r(9, 9, 1, 1, bc); r(14, 9, 1, 1, bc); }
    if (L.eyepatch) { r(8, 4, 8, 1, '#1a1a1a'); r(9, 5, 2, 2, '#1a1a1a'); }
    if (L.hat === 'wizard') { r(6, 2, 12, 1, hat); r(8, 1, 8, 1, hat); r(9, 0, 6, 1, hat); r(10, -1, 4, 1, hat); r(11, -3, 3, 2, hat); r(13, -4, 2, 1, hat); r(11, 0, 1, 1, '#e8c050'); r(13, -2, 1, 1, '#e8c050'); }
    if (L.hat === 'tricorn') { r(6, 1, 12, 2, '#2a1a1a'); r(8, 0, 8, 1, '#2a1a1a'); r(6, 2, 12, 1, '#e8c050'); r(15, -2, 1, 3, '#f0e8d8'); r(16, -3, 1, 2, '#f0e8d8'); }
    if (L.hat === 'hood') { r(8, 2, 8, 2, hat); r(8, 3, 1, 8, hat); r(15, 3, 1, 8, hat); r(9, 1, 6, 1, hat); r(10, 0, 4, 1, hat); }
    if (L.hat === 'horns') { r(9, 2, 6, 2, '#2a2234'); r(8, 3, 1, 5, '#2a2234'); r(15, 3, 1, 5, '#2a2234'); const h = '#e8e0c8'; r(8, 1, 1, 2, h); r(7, 0, 1, 1, h); r(6, -2, 1, 2, h); r(15, 1, 1, 2, h); r(16, 0, 1, 1, h); r(17, -2, 1, 2, h); }
  }
  const NPCS = {
    elra: { outfit: 'wizard', look: { hair: 'long', hairColor: '#e8e8f0', hat: 'wizard', hatColor: '#6a3a9a', staffGem: '#d090ff' } },
    brandt: { outfit: 'smith', weapon: 'hammer', look: { hair: 'bald', beard: true, beardColor: '#b0582a', skin: '#d89a6a' } },
    mila: { outfit: 'dress', look: { hair: 'bun', hairColor: '#c8782a' } },
    gerold: { outfit: 'guard', weapon: 'langschwert', look: { hair: 'short', hairColor: '#9a9a9a', beard: 'moustache', beardColor: '#a0a0a0' } },
    rena: { outfit: 'captain', weapon: 'langschwert', look: { hair: 'long', hairColor: '#3a2014', hat: 'tricorn', skin: '#c88a5a' } },
    krell: { outfit: 'bandit', weapon: 'rostschwert', look: { hair: 'short', hairColor: '#1a1a1a', beard: true, beardColor: '#2a2a2a', eyepatch: true } },
    finn: { outfit: 'ranger', weapon: 'bow', look: { hair: 'short', hairColor: '#d8b048', hat: 'hood', hatColor: '#2e5a2e' } },
    morvak: { outfit: 'shadow', weapon: 'shadowblade', look: { hair: 'none', hat: 'horns', glow: '#e070ff', skin: '#9a96b0' } }
  };
  function npc(kind, size, portrait) {
    if (kind === 'morvak') return `<span class="npc-pic npc-morvak${portrait ? ' portrait-img' : ''}" style="${portrait ? `width:${size}px` : `height:${Math.round((size || 120) * 1.5)}px`}"><img src="img/${portrait ? 'morvak_portrait' : 'morvak'}.png" alt="" draggable="false"></span>`;
    const n = NPCS[kind]; if (!n) return '';
    const vb = portrait ? '4 -5 16 16' : '-1 -7 26 41';
    return `<svg class="npc pixel npc-${kind}" viewBox="${vb}" width="${size || 120}" shape-rendering="crispEdges" aria-hidden="true">${heroRects(n.outfit, n.weapon, n.look)}</svg>`;
  }
  // Edelstein der Sonnenkrone
  function gem(i, color, active, size) {
    const s = size || 36, c = active ? color : '#4a4038', rows = [[3, 1, 6], [2, 2, 8], [1, 3, 10], [1, 4, 10], [2, 5, 8], [3, 6, 6], [4, 7, 4], [5, 8, 2]];
    return `<svg class="rune gem ${active ? 'on' : 'off'}" width="${s}" height="${s}" viewBox="0 0 12 10" shape-rendering="crispEdges" aria-hidden="true">${rows.map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="1" fill="${c}"/>`).join('')}
      <rect x="6" y="2" width="4" height="5" fill="#000" opacity=".22"/><rect x="3" y="2" width="2" height="1" fill="#fff" opacity="${active ? .85 : .15}"/><rect x="2" y="3" width="1" height="1" fill="#fff" opacity="${active ? .6 : .1}"/></svg>`;
  }
  function crown(size, gems) {
    const G = '#f0c040', D = '#b8861a', cols = ['#e8364a', '#3a7ae8', '#2ec46a', '#f0b42a', '#a85ae8'];
    const P = collector(), r = P.r;
    r(1, 8, 20, 5, G); r(1, 12, 20, 1, D); [[1, 2], [5, 4], [10, 0], [15, 4], [19, 2]].forEach(([x, y]) => { r(x, y, 2, 8 - y, G); r(x, y - 1, 2, 1, '#fff0a0'); });
    r(3, 5, 2, 3, G); r(7, 4, 3, 4, G); r(12, 4, 3, 4, G); r(17, 5, 2, 3, G);
    [3, 7, 10, 13, 17].forEach((x, i) => { const on = !gems || gems[i]; r(x, 9, 2, 2, on ? cols[i] : '#5a4010'); if (on) r(x, 9, 1, 1, '#ffffff'); });
    return `<svg class="crown pixel" viewBox="-1 -3 24 17" width="${size || 120}" shape-rendering="crispEdges" aria-hidden="true">${pixelArt(P.items)}</svg>`;
  }
  /* Gemalte Vorlagen (eigene Entwürfe): Held in vier Rüstungen, Schwerter, Zauberer */
  const HERO_IMG = { rags: 'hero_base', farmer: 'hero_peasant', apprentice: 'hero_peasant', bandit: 'hero_leather', leather: 'hero_leather', pirate: 'hero_leather', merc: 'hero_merc', mercHeavy: 'hero_merc', dragon: 'hero_dragon' };
  const SWORD_IMG = { rostschwert: 'old', kurzschwert: 'short', breitschwert: 'broad', langschwert: 'merc', kriegsschwert: 'war', erzschwert: 'dragon' };
  function heldWeapon(weapon) {
    if (SWORD_IMG[weapon]) return `<img class="weapon" src="img/sword_${SWORD_IMG[weapon]}.png" alt="" draggable="false">`;
    if (weapon === 'ast') return `<span class="weapon club">${itemIcon('ast', 40)}</span>`;
    return '';
  }
  function hero(equipped, size, rank) {
    const armor = equipped && equipped.armor;
    const outfit = ITEM_OUTFIT[armor] || RANK_OUTFIT[rank || 0] || 'rags';
    const weapon = equipped && equipped.weapon;
    size = size || 210;
    if (HERO_IMG[outfit]) {
      const h = Math.round(size * 1.38);
      return `<span class="hero hero-pic o-${outfit}" style="height:${h}px" aria-label="Dein Held"><img class="body" src="img/${HERO_IMG[outfit]}.png" alt="" draggable="false">${heldWeapon(weapon)}</span>`;
    }
    return `<svg class="hero pixel" viewBox="-1 -2 26 36" width="${size || 210}" shape-rendering="crispEdges" aria-label="Dein Held">${heroRects(outfit, weapon)}</svg>`;
  }

  const ARMOR_IMG = { leder: 'hero_leather', soeldnerruestung: 'hero_merc', drachenruestung: 'hero_dragon' };
  function itemIcon(id, size) {
    const s = size || 56;
    if (SWORD_IMG[id]) return `<span class="item-pic" style="width:${s}px;height:${s}px"><img src="img/sword_${SWORD_IMG[id]}.png" alt="" style="height:${s - 4}px;transform:rotate(35deg)"></span>`;
    if (ARMOR_IMG[id]) return `<span class="item-pic" style="width:${s}px;height:${s}px"><img src="img/${ARMOR_IMG[id]}.png" alt="" style="height:${s * 1.5}px;margin-top:${s * .45}px"></span>`;
    const it = { ast: ['w', '#7a5530', '#5a3e22'], rostschwert: ['w', '#9a8a78', '#a0521e'], langschwert: ['w', '#d8dce4', '#c8963a'], erzschwert: ['w', '#6aa8e8', '#bfe4ff'], leder: ['a', '#6a4426', '#3a2414'], magierrobe: ['a', '#2a3a8a', '#e0b848'], paladinruestung: ['a', '#c8ccd6', '#e8c050'], piratenruestung: ['a', '#2a2a3a', '#8a1e1e'], soeldnerruestung: ['a', '#6a6e78', '#2e3036'], drachenruestung: ['a', '#6a2018', '#c8963a'] }[id];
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
      <text x="470" y="590" class="map-region">Talmark</text>
      <text x="670" y="92" class="map-region">Dunkeltal</text>
      <text x="190" y="40" class="map-region">Nebelküste</text>
      <path d="${path}" fill="none" stroke="#6a3a1a" stroke-width="3" stroke-dasharray="8 7" opacity=".7"/>
      ${nodes}
      <g transform="translate(730 520)" opacity=".75"><circle r="34" fill="none" stroke="#6a5030" stroke-width="2"/><path d="M0 -40 L6 0 L0 40 L-6 0Z" fill="#6a5030"/><path d="M-40 0 L0 -5 L40 0 L0 5Z" fill="#6a5030" opacity=".6"/><text y="-44" text-anchor="middle" font-size="14" fill="#4a3018" font-family="Cinzel, serif">N</text></g>
    </svg>`;
  }


  /* ---------- Gegner im Pixel-Stil ---------- */
  const ENEMIES = {
    bat: { name: 'Riesenfledermaus', draw(r) { const c = '#5a4a6a', d = '#3a2e48'; r(8, 6, 6, 5, c); r(9, 5, 1, 1, c); r(12, 5, 1, 1, c); r(9, 7, 1, 1, '#ff4a4a'); r(12, 7, 1, 1, '#ff4a4a'); r(10, 10, 1, 1, '#fff'); r(11, 10, 1, 1, '#fff');
      r(2, 6, 6, 2, d); r(1, 8, 3, 2, d); r(4, 8, 2, 1, d); r(14, 6, 6, 2, d); r(18, 8, 3, 2, d); r(16, 8, 2, 1, d); } },
    slime: { name: 'Glutschleim', draw(r) { const c = '#e8742a', l = '#ffb04a'; r(6, 9, 10, 6, c); r(5, 11, 12, 4, c); r(8, 7, 6, 2, c); r(9, 6, 4, 1, c); r(8, 8, 2, 2, l); r(8, 11, 2, 2, '#2a1a10'); r(13, 11, 2, 2, '#2a1a10'); r(10, 14, 3, 1, '#8a2a10'); r(4, 15, 14, 1, 'rgba(0,0,0,.25)'); } },
    rat: { name: 'Riesenratte', draw(r) { const c = '#8a7a70', d = '#5a4a44'; r(6, 9, 10, 5, c); r(14, 8, 4, 4, c); r(18, 10, 2, 2, c); r(15, 7, 2, 2, '#d89a9a'); r(16, 9, 1, 1, '#ff3a3a'); r(19, 11, 1, 1, '#2a1a1a'); r(7, 14, 2, 2, d); r(13, 14, 2, 2, d); r(2, 11, 4, 1, '#d89a9a'); r(0, 10, 2, 1, '#d89a9a'); r(6, 9, 10, 1, d); } },
    wolf: { name: 'Grauwolf', draw(r) { const c = '#7a7a82', d = '#55555e', l = '#a8a8b0'; r(5, 8, 11, 5, c); r(15, 6, 5, 4, c); r(19, 8, 2, 2, c); r(15, 4, 1, 2, d); r(17, 4, 1, 2, d); r(17, 7, 1, 1, '#ffd24a'); r(20, 9, 1, 1, '#1a1a1a'); r(6, 13, 2, 3, d); r(9, 13, 2, 3, d); r(12, 13, 2, 3, d); r(14, 13, 2, 3, d); r(2, 7, 3, 2, c); r(1, 6, 2, 1, c); r(6, 12, 9, 1, l); } },
    crab: { name: 'Riesenkrabbe', draw(r) { const c = '#d0442a', d = '#8a2a1a'; r(6, 8, 10, 5, c); r(7, 7, 8, 1, c); r(8, 5, 1, 2, d); r(13, 5, 1, 2, d); r(8, 4, 1, 1, '#1a1a1a'); r(13, 4, 1, 1, '#1a1a1a'); r(2, 5, 3, 3, c); r(1, 4, 2, 2, c); r(17, 5, 3, 3, c); r(19, 4, 2, 2, c); r(4, 8, 2, 1, d); r(16, 8, 2, 1, d);
      [5, 8, 13, 16].forEach(x => r(x, 13, 1, 3, d)); } },
    goblin: { name: 'Goblin', draw(r) { const c = '#6aa04a', d = '#4a7a30'; r(8, 2, 6, 5, c); r(6, 3, 2, 2, c); r(14, 3, 2, 2, c); r(9, 4, 1, 1, '#ffea4a'); r(12, 4, 1, 1, '#ffea4a'); r(10, 6, 2, 1, '#2a1a10'); r(8, 7, 6, 6, '#7a5a3a'); r(8, 12, 6, 1, '#4a3020'); r(6, 8, 2, 4, c); r(14, 8, 2, 4, c); r(9, 13, 2, 3, d); r(12, 13, 2, 3, d); r(16, 4, 2, 9, '#8a6a42'); r(15, 3, 4, 2, '#6a4a2a'); } },
    skeleton: { name: 'Skelettkrieger', draw(r) { const c = '#e8e4d8', d = '#a8a498'; r(8, 1, 6, 5, c); r(9, 3, 1, 1, '#1a1a1a'); r(12, 3, 1, 1, '#1a1a1a'); r(10, 5, 2, 1, d); r(10, 6, 2, 1, c); for (let y = 7; y < 12; y += 2) r(8, y, 6, 1, c); r(10, 7, 2, 6, d); r(6, 7, 2, 1, c); r(6, 8, 1, 4, c); r(15, 7, 1, 5, c); r(9, 12, 4, 1, c); r(9, 13, 1, 3, c); r(12, 13, 1, 3, c);
      r(17, 1, 1, 10, '#b8bcc4'); r(16, 10, 3, 1, '#6a4a2a'); r(3, 6, 3, 6, '#7a4a2a'); r(3, 6, 3, 1, '#b8bcc4'); } }
  };
  const SCENE_ENEMIES = { tower: ['bat', 'skeleton'], forge: ['slime', 'rat'], market: ['rat', 'goblin'], farm: ['wolf', 'goblin'], coast: ['crab', 'slime'], canyon: ['goblin', 'wolf'], valley: ['skeleton', 'wolf'], temple: ['skeleton'] };
  function enemy(kind, size) {
    const E = ENEMIES[kind] || ENEMIES.rat; const P = collector();
    E.draw(P.r);
    return `<svg class="enemy pixel" viewBox="-1 -1 24 19" width="${size || 90}" shape-rendering="crispEdges" aria-label="${E.name}">${pixelArt(P.items)}</svg>`;
  }
  function enemyFor(scene, n) { const l = SCENE_ENEMIES[scene] || ['rat']; return l[n % l.length]; }
  function enemyName(kind) { return (ENEMIES[kind] || ENEMIES.rat).name; }

  const sceneCache = {};
  function scene(k) { if (!SCENES[k]) k = 'title'; if (!sceneCache[k]) sceneCache[k] = SCENES[k]().replace(/<\/svg>$/, (SCENE_EXTRA[k] ? SCENE_EXTRA[k]() : '') + '</svg>'); return sceneCache[k]; }
  root.ART = { scene, sigil, hero, itemIcon, rune: gem, worldMap, enemy, enemyFor, enemyName, npc, gem, crown };
})(typeof self !== 'undefined' ? self : this);
