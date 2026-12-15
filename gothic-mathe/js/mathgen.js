/* Aufgabengenerator für „Das Geheimnis der verlorenen Runen“
 * Zahlenraum 0–1000 (auch Zwischenergebnisse), Division immer ohne Rest,
 * keine negativen Zahlen, keine Klammern. Jede erzeugte Aufgabe wird vor der
 * Ausgabe mit validateTask() geprüft.
 * Läuft im Browser (window.MG) und in Node (module.exports) für die Tests.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MG = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const MAX = 1000;
  let rand = Math.random;
  function setRandom(f) { rand = f || Math.random; }
  function ri(a, b) { return a + Math.floor(rand() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(rand() * arr.length)]; }
  function shuffle(a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function weightedPick(items, weights) {
    let s = 0; for (const w of weights) s += w;
    let x = rand() * s;
    for (let i = 0; i < items.length; i++) { x -= weights[i]; if (x < 0) return items[i]; }
    return items[items.length - 1];
  }
  let idCounter = 0;
  function newId() { idCounter++; return 't' + Date.now().toString(36) + '_' + idCounter + '_' + Math.floor(rand() * 1e6).toString(36); }

  const SYM = { '+': '+', '-': '−', '*': '·', ':': ':' };
  const OPS = ['+', '-', '*', ':'];
  const isPoint = op => op === '*' || op === ':';
  const isInt = x => typeof x === 'number' && Number.isInteger(x);

  /* ---------- Rechenkern ---------- */
  function apply(a, op, b) {
    switch (op) {
      case '+': return a + b <= MAX ? a + b : null;
      case '-': return a - b >= 0 ? a - b : null;
      case '*': return a * b <= MAX ? a * b : null;
      case ':': return (b !== 0 && a % b === 0) ? a / b : null;
    }
    return null;
  }
  function wellFormed(t) {
    if (!Array.isArray(t) || t.length % 2 !== 1) return false;
    for (let i = 0; i < t.length; i++) {
      if (i % 2 === 0) { if (!isInt(t[i]) || t[i] < 0 || t[i] > MAX) return false; }
      else if (!SYM[t[i]]) return false;
    }
    return true;
  }
  // Erlaubte nächste Rechenschritte: Punkt vor Strich, sonst von links nach rechts.
  function allowedSteps(t) {
    const res = []; let hasPoint = false;
    for (let i = 1; i < t.length; i += 2) if (isPoint(t[i])) hasPoint = true;
    if (hasPoint) {
      for (let i = 1; i < t.length; i += 2) if (isPoint(t[i]) && !(i >= 3 && isPoint(t[i - 2]))) res.push(i);
    } else if (t.length > 1) res.push(1);
    return res;
  }
  function evaluate(tokens) {
    if (!wellFormed(tokens)) return { ok: false, error: 'form' };
    const t = tokens.slice(); const steps = []; const states = [t.slice()];
    while (t.length > 1) {
      const i = allowedSteps(t)[0];
      const a = t[i - 1], op = t[i], b = t[i + 1], r = apply(a, op, b);
      if (r === null) return { ok: false, error: op === ':' ? 'rest' : (op === '-' ? 'negativ' : 'zuGross'), steps, states };
      steps.push({ a, op, b, r, pos: i });
      t.splice(i - 1, 3, r); states.push(t.slice());
    }
    return { ok: true, value: t[0], steps, states };
  }
  function evalLeftToRight(tokens) {
    if (!wellFormed(tokens)) return null;
    let v = tokens[0];
    for (let i = 1; i < tokens.length; i += 2) { v = apply(v, tokens[i], tokens[i + 1]); if (v === null) return null; }
    return v;
  }
  function leftToRightStates(tokens) {
    const t = tokens.slice(); const states = [];
    while (t.length > 1) {
      const r = apply(t[0], t[1], t[2]); if (r === null) return null;
      t.splice(0, 3, r); states.push(t.slice());
    }
    return states;
  }
  function isValidStep(prev, next) {
    for (const p of allowedSteps(prev)) {
      const r = apply(prev[p - 1], prev[p], prev[p + 1]);
      if (r === null) continue;
      const cand = prev.slice(0, p - 1).concat([r], prev.slice(p + 2));
      if (cand.length === next.length && cand.every((x, i) => x === next[i])) return true;
    }
    return false;
  }
  function fmt(t) { return t.map(x => typeof x === 'number' ? String(x) : SYM[x]).join(' '); }
  function fmtStep(s) { return `${s.a} ${SYM[s.op]} ${s.b} = ${s.r}`; }
  function numbersOf(t) { return t.filter((x, i) => i % 2 === 0); }
  function sameMultiset(a, b) {
    if (a.length !== b.length) return false;
    const x = a.slice().sort((p, q) => p - q), y = b.slice().sort((p, q) => p - q);
    return x.every((v, i) => v === y[i]);
  }

  /* ---------- Gleichungszeilen mit Lücken ----------
   * Eintrag: Zahl | Operator | {b:k} Zahlenlücke | {o:k} Zeichenlücke  */
  function substitute(items, nums, ops) {
    const out = [];
    for (const it of items) {
      if (it && typeof it === 'object') {
        if ('b' in it) { const v = nums[it.b]; if (!isInt(v)) return null; out.push(v); }
        else if ('o' in it) { const v = ops[it.o]; if (!SYM[v]) return null; out.push(v); }
      } else out.push(it);
    }
    return out;
  }
  function lineHolds(line, nums, ops) {
    const L = substitute(line.left, nums, ops), R = substitute(line.right, nums, ops);
    if (!L || !R) return false;
    const a = evaluate(L), b = evaluate(R);
    return a.ok && b.ok && a.value === b.value;
  }
  function lineBlanks(line) {
    const nb = [], no = [];
    for (const it of line.left.concat(line.right)) {
      if (it && typeof it === 'object') { if ('b' in it) nb.push(it.b); if ('o' in it) no.push(it.o); }
    }
    return { nb, no };
  }
  function shiftLine(line, nOff, oOff) {
    const sh = it => (it && typeof it === 'object') ? ('b' in it ? { b: it.b + nOff } : { o: it.o + oOff }) : it;
    return Object.assign({}, line, { left: line.left.map(sh), right: line.right.map(sh) });
  }

  /* ---------- Adaptive Auswahl ---------- */
  function pickRow(rows, ctx, minRow) {
    let cand = rows && rows.length ? rows.slice() : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    if (minRow) cand = cand.filter(r => r >= minRow);
    if (!cand.length) cand = [minRow || 2];
    // leichte Reihen (1, 2, 10) seltener, wenn nicht ausdrücklich verlangt
    const EASY = { 1: 0.1, 2: 0.5, 10: 0.35, 5: 0.8 };
    const free = !(rows && rows.length);
    const w = cand.map(r => ((ctx && ctx.rowWeights && ctx.rowWeights[r]) || 1) * (free && EASY[r] ? EASY[r] : 1));
    return weightedPick(cand, w);
  }
  // Zweiter Faktor: Schwerpunkt auf 3, 4, 6, 7, 8, 9
  const FACTOR_W = { 1: 0.05, 2: 0.45, 5: 0.7, 10: 0.25 };
  function pickFactor(min) {
    const f = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(x => x >= (min || 1));
    return weightedPick(f, f.map(x => FACTOR_W[x] || 1.2));
  }
  // Keine Wiederholung derselben Malaufgabe (auch nicht als Tauschaufgabe) in kurzer Folge
  const recentFacts = [];
  function pickPair(rows, ctx, minRow, minF) {
    let r, f;
    for (let i = 0; i < 40; i++) {
      r = pickRow(rows, ctx, minRow); f = pickFactor(minF);
      const key = Math.min(r, f) + 'x' + Math.max(r, f);
      if (recentFacts.indexOf(key) < 0 || i === 39) { recentFacts.push(key); if (recentFacts.length > 14) recentFacts.shift(); break; }
    }
    return [r, f];
  }

  /* ---------- Hilfetexte ---------- */
  const RULE_PVS = 'Denk an die Regel „Punkt vor Strich“: Zuerst wird mal (·) und geteilt (:) gerechnet, danach plus (+) und minus (−).';
  function multHelp(a, b) {
    // a · b = a-mal die b; ist b leichter als Anzahl, wird die Tauschaufgabe genutzt
    const easy = x => [1, 2, 5, 10].includes(x);
    const swap = easy(b) && !easy(a) || (!easy(a) && !easy(b) && b < a);
    const c = swap ? b : a, g = swap ? a : b;
    const h1 = `Malnehmen heißt: gleich große Gruppen zusammenzählen. ${a} · ${b} bedeutet ${a}-mal die ${b}.` + (swap ? ` Tipp: ${a} · ${b} ist genauso viel wie ${b} · ${a}.` : '');
    if ([1, 2, 5, 10].includes(c) || c <= 3) {
      const seq = []; for (let i = 1; i <= Math.max(1, Math.min(c - 1, 3)); i++) seq.push(i * g);
      return {
        h1,
        h2: `${swap ? `Rechne die Tauschaufgabe ${c} · ${g}. ` : ''}Zähle in ${g}er-Schritten: ${seq.join(', ')} … – und zwar ${c} Schritte.`,
        expl: [`${g}er-Reihe: ${Array.from({ length: c }, (_, i) => (i + 1) * g).join(', ')}`, `Nach ${c} Schritten bist du bei ${c * g}.`, `Also: ${a} · ${b} = ${a * b}`]
      };
    }
    const kern = [2, 5, 10].reduce((best, k) => Math.abs(k - c) < Math.abs(best - c) ? k : best, 5);
    const d = Math.abs(c - kern), more = c > kern;
    return {
      h1,
      h2: `${swap ? `Denk an die Tauschaufgabe ${c} · ${g}. ` : ''}Nutze eine leichte Kernaufgabe: ${kern} · ${g} = ${kern * g}. Dann musst du noch ${d} · ${g} ${more ? 'dazuzählen' : 'abziehen'}.`,
      expl: [`${kern} · ${g} = ${kern * g}`, `${d} · ${g} = ${d * g}`, `${kern * g} ${more ? '+' : '−'} ${d * g} = ${c * g}`, `Also: ${a} · ${b} = ${a * b}`]
    };
  }
  function divHelp(c, d) {
    const q = c / d;
    return {
      h1: `Teilen ist die Umkehraufgabe vom Malnehmen. Frage dich: Wie oft passt die ${d} in die ${c}?`,
      h2: `Denke an die Malaufgabe: ? · ${d} = ${c}. Zähle in ${d}er-Schritten: ${d}, ${2 * d}, ${3 * d} … bis ${c}.`,
      expl: [`${d}er-Reihe: ${Array.from({ length: q }, (_, i) => (i + 1) * d).join(', ')}`, `Das sind ${q} Schritte, denn ${q} · ${d} = ${c}.`, `Also: ${c} : ${d} = ${q}`]
    };
  }
  function pvsHelp(tokens) {
    const ev = evaluate(tokens);
    const s0 = ev.steps[0];
    const hasPoint = tokens.some(x => isPoint(x));
    return {
      h1: hasPoint ? RULE_PVS : 'Rechne von links nach rechts.',
      h2: `Rechne zuerst ${s0.a} ${SYM[s0.op]} ${s0.b}. Was kommt heraus? Danach rechnest du mit diesem Ergebnis weiter.`,
      expl: ev.steps.map((s, i) => `Schritt ${i + 1}: ${fmtStep(s)}`).concat([`Also: ${fmt(tokens)} = ${ev.value}`])
    };
  }

  /* ---------- Aufgabenbausteine ---------- */
  function base(gen, params, topic, extra) {
    return Object.assign({ id: newId(), gen, params: params || {}, topic, rows: [], attempts: 0 }, extra);
  }
  function eqTask(gen, params, topic, lines, nums, ops, extra) {
    return base(gen, params, topic, Object.assign({ type: 'eq', lines, solution: { nums, ops: ops || [] } }, extra || {}));
  }

  function genMult(p, ctx) {
    const [r, f] = pickPair(p.rows, ctx, 0, p.minFactor || 2);
    const [a, b] = rand() < 0.5 ? [r, f] : [f, r];
    const h = multHelp(a, b);
    return eqTask('mult', p, 'mult', [{ left: [a, '*', b], right: [{ b: 0 }], hints: h }], [a * b], [], { rows: uniq([a, b]), prompt: p.prompt || 'Berechne.' });
  }
  function genDiv(p, ctx) {
    const [d, q] = pickPair(p.rows, ctx, 2, p.minFactor || 2), c = d * q;
    return eqTask('div', p, 'div', [{ left: [c, ':', d], right: [{ b: 0 }], hints: divHelp(c, d) }], [q], [], { rows: uniq([d, q]), prompt: p.prompt || 'Teile ohne Rest.' });
  }
  function genMissingFactor(p, ctx) {
    const [r, f] = pickPair(p.rows, ctx, 2, 2), c = r * f;
    const left = rand() < 0.5 ? [r, '*', { b: 0 }] : [{ b: 0 }, '*', r];
    const hints = {
      h1: `Gesucht ist die Zahl, die mit ${r} malgenommen ${c} ergibt. Das ist die Umkehraufgabe: ${c} : ${r}.`,
      h2: `Zähle in ${r}er-Schritten bis ${c}: ${r}, ${2 * r}, ${3 * r} … Wie viele Schritte brauchst du?`,
      expl: [`${c} : ${r} = ${f}`, `Probe: ${r} · ${f} = ${c}`, `Also fehlt die ${f}.`]
    };
    return eqTask('missingFactor', p, 'missing', [{ left, right: [c], hints }], [f], [], { rows: uniq([r, f]), prompt: p.prompt || 'Welcher Faktor fehlt?' });
  }
  function genUmkehr(p, ctx) {
    let [a, b] = pickPair(p.rows, ctx, 2, 2);
    if (a === b) b = b === 10 ? 9 : b + 1;
    const c = a * b;
    const given = { left: [a, '*', b], right: [c], given: true };
    const l1 = { left: [c, ':', a], right: [{ b: 0 }], hints: { h1: `Schau dir die Malaufgabe ${a} · ${b} = ${c} an. Die Geteiltaufgabe ist ihre Umkehrung.`, h2: `${a} · ${b} = ${c}. Wenn du ${c} durch ${a} teilst, bleibt die andere Zahl übrig.`, expl: [`${a} · ${b} = ${c}`, `Also: ${c} : ${a} = ${b}`] } };
    const l2 = { left: [c, ':', b], right: [{ b: 1 }], hints: { h1: `Auch hier hilft die Malaufgabe ${a} · ${b} = ${c}.`, h2: `Teilst du ${c} durch ${b}, bleibt die ${a} übrig.`, expl: [`${b} · ${a} = ${c}`, `Also: ${c} : ${b} = ${a}`] } };
    const l3 = { left: [b, '*', a], right: [{ b: 2 }], hints: { h1: 'Bei der Tauschaufgabe dürfen die Zahlen die Plätze tauschen. Das Ergebnis bleibt gleich.', h2: `${a} · ${b} = ${c}. Und ${b} · ${a}?`, expl: [`${a} · ${b} = ${b} · ${a} = ${c}`] } };
    return eqTask('umkehr', p, 'div', [given, l1, l2, l3], [b, a, c], [], { rows: uniq([a, b]), prompt: 'Nutze die Malaufgabe für die Umkehr- und Tauschaufgaben.' });
  }
  function combine(gen, params, topic, parts, extra) {
    let nOff = 0, oOff = 0; const lines = [], nums = [], ops = [], rows = [];
    parts.forEach((t, i) => {
      t.lines.forEach(l => {
        const ln = shiftLine(l, nOff, oOff);
        if (extra && extra.labels) ln.label = extra.labels[i];
        lines.push(ln);
      });
      nums.push(...t.solution.nums); ops.push(...t.solution.ops); rows.push(...t.rows);
      nOff += t.solution.nums.length; oOff += t.solution.ops.length;
    });
    return eqTask(gen, params, topic, lines, nums, ops, Object.assign({ rows: uniq(rows) }, extra || {}));
  }
  function genChest(p, ctx) {
    const kinds = p.kinds || ['mult', 'missingFactor', 'div'];
    const parts = kinds.map(k => GEN[k]({ rows: p.rows }, ctx));
    const t = combine('chest', p, p.topic || 'mult', parts, { style: 'chest', labels: ['Erstes Schloss', 'Zweites Schloss', 'Drittes Schloss'], prompt: 'Öffne alle drei Schlösser der Truhe.' });
    return t;
  }

  /* Punkt-vor-Strich-Ausdrücke aus „Termen“ zusammensetzen */
  const SHAPES = {
    1: [['num', 'mul'], ['mul', 'num'], ['num', 'div'], ['div', 'num'], ['num', 'mul'], ['num', 'div']],
    2: [['num', 'mul'], ['num', 'div'], ['mul', 'mul'], ['mul', 'div'], ['div', 'mul'], ['num', 'mul', 'num'], ['num', 'div', 'num'], ['mul', 'num'], ['div', 'div']],
    3: [['num', 'mul', 'mul'], ['mul', 'num', 'div'], ['mul', 'mul', 'num'], ['num', 'mul', 'div'], ['div', 'mul', 'num'], ['num', 'div', 'mul'], ['mul', 'div', 'num']]
  };
  function genTerm(kind, lvl, ctx) {
    if (kind === 'num') return { kind, tokens: [ri(lvl === 1 ? 2 : 5, lvl === 1 ? 60 : (lvl === 2 ? 120 : 300))] };
    if (kind === 'mul') { const [r, f] = pickPair(null, ctx, 2, 2); return { kind, tokens: rand() < 0.5 ? [r, '*', f] : [f, '*', r], rows: [r, f] }; }
    const [d, q] = pickPair(null, ctx, 2, 2); return { kind, tokens: [d * q, ':', d], rows: [d, q] };
  }
  function genPvsExpr(lvl, ctx, opts) {
    opts = opts || {};
    for (let tries = 0; tries < 2000; tries++) {
      const shape = pick(lvl >= 3 ? SHAPES[3].concat(SHAPES[2]) : SHAPES[lvl]);
      if (opts.minTerms && shape.length < opts.minTerms) continue;
      if (opts.numFirst && shape[0] !== 'num') continue;
      const terms = shape.map(k => genTerm(k, lvl, ctx));
      const joins = terms.slice(1).map(() => (rand() < 0.55 ? '+' : '-'));
      const t = [];
      terms.forEach((term, i) => { if (i > 0) t.push(joins[i - 1]); t.push(...term.tokens); });
      const ev = evaluate(t);
      if (!ev.ok) continue;
      if (opts.differentNaive && evalLeftToRight(t) === ev.value) continue;
      if (opts.naiveValid && evalLeftToRight(t) === null) continue;
      if (ev.value === 0 && rand() < 0.8) continue;
      return { tokens: t, terms, joins, ev, rows: uniq([].concat(...terms.map(x => x.rows || []))) };
    }
    throw new Error('genPvsExpr: keine gültige Aufgabe gefunden');
  }
  function genPvs(p, ctx) {
    const lvl = p.level || 1;
    const e = genPvsExpr(lvl, ctx, { differentNaive: rand() < 0.75 });
    return eqTask('pvs', p, 'pvs', [{ left: e.tokens, right: [{ b: 0 }], hints: pvsHelp(e.tokens), naive: evalLeftToRight(e.tokens) }], [e.ev.value], [], { rows: e.rows, prompt: 'Rechne. Denk an Punkt vor Strich!' });
  }
  function genPvsSteps(p, ctx) {
    const lvl = p.level || 1;
    const e = genPvsExpr(lvl, ctx, { differentNaive: rand() < 0.6 });
    const lines = e.ev.steps.map((s, k) => ({
      label: `Schritt ${k + 1}`,
      context: fmt(e.ev.states[k]),
      left: [s.a, s.op, s.b], right: [{ b: k }],
      hints: {
        h1: k === 0 ? RULE_PVS : 'Rechne mit dem Zwischenergebnis weiter.',
        h2: s.op === '*' ? multHelp(s.a, s.b).h2 : (s.op === ':' ? divHelp(s.a, s.b).h2 : `Rechne ${s.a} ${SYM[s.op]} ${s.b}. Zerlege dir die Zahlen, wenn es hilft.`),
        expl: [fmtStep(s)].concat(k === e.ev.steps.length - 1 ? [`Also: ${fmt(e.tokens)} = ${e.ev.value}`] : [`Danach geht es weiter mit: ${fmt(e.ev.states[k + 1])}`])
      }
    }));
    return eqTask('pvsSteps', p, 'pvs', lines, e.ev.steps.map(s => s.r), [], { rows: e.rows, staged: true, expr: e.tokens, prompt: `Löse Schritt für Schritt: ${fmt(e.tokens)}` });
  }
  function genFirstStep(p, ctx) {
    const lvl = p.level || 1;
    let e;
    for (let i = 0; i < 200; i++) {
      e = genPvsExpr(lvl, ctx, { minTerms: lvl >= 2 ? 3 : 2 });
      if (!allowedSteps(e.tokens).includes(1) || rand() < 0.2) break;
    }
    const accept = allowedSteps(e.tokens);
    const s0 = e.ev.steps[0];
    return base('firstStep', p, 'pvs', {
      type: 'first', tokens: e.tokens, accept, answer: e.ev.value, rows: e.rows,
      prompt: 'Welcher Rechenschritt kommt zuerst? Tippe auf das Rechenzeichen.',
      stages: [
        { hints: { h1: RULE_PVS, h2: 'Suche in der Rechnung nach · oder :. Gibt es mehrere hintereinander, beginnst du links.', expl: [`Zuerst kommt ${s0.a} ${SYM[s0.op]} ${s0.b}, weil Punkt vor Strich gilt.`].concat(accept.length > 1 ? ['Hier gibt es mehrere Punktrechnungen. Jede davon darfst du zuerst rechnen.'] : []) } },
        { line: { left: e.tokens, right: [{ b: 0 }], hints: pvsHelp(e.tokens), naive: evalLeftToRight(e.tokens) } }
      ]
    });
  }
  function genMissingOp(p, ctx) {
    const lvl = p.level || 1;
    let e, blanks;
    for (let tries = 0; tries < 500; tries++) {
      if (lvl === 1 && rand() < 0.5) {
        // eine einfache Aufgabe mit zwei Zahlen
        const op = pick(OPS); let a, b;
        if (op === '*') { a = pickRow(null, ctx, 2); b = pickFactor(2); }
        else if (op === ':') { b = pickRow(null, ctx, 2); a = b * pickFactor(2); }
        else { a = ri(10, 90); b = ri(2, op === '-' ? a - 1 : 90); }
        const t = [a, op, b]; const ev = evaluate(t); if (!ev.ok) continue;
        e = { tokens: t, ev, rows: isPoint(op) ? uniq([a, b].filter(x => x <= 10)) : [] };
      } else e = genPvsExpr(Math.min(lvl, 2), ctx, {});
      const opIdx = []; for (let i = 1; i < e.tokens.length; i += 2) opIdx.push(i);
      blanks = lvl >= 2 ? opIdx : [pick(opIdx)];
      // Nicht alle Zeichen dürfen passen – sonst wäre die Aufgabe beliebig
      const sols = countOpSolutions(e.tokens, blanks, e.ev.value);
      if (sols >= 1 && sols <= 2) break;
    }
    const left = e.tokens.map((x, i) => blanks.includes(i) ? { o: blanks.indexOf(i) } : x);
    const ops = blanks.map(i => e.tokens[i]);
    const alt = OPS.filter(o => o !== ops[0]);
    const h2 = blanks.length > 1
      ? `Das erste fehlende Zeichen ist ${SYM[ops[0]]}. Welches passt an die zweite Stelle?`
      : `Das fehlende Zeichen ist entweder ${SYM[ops[0]]} oder ${SYM[pick(alt)]}. Probiere beide aus.`;
    return eqTask('missingOp', p, 'missing', [{ left, right: [e.ev.value], hints: { h1: 'Probiere verschiedene Rechenzeichen aus und rechne nach. ' + (e.tokens.length > 3 ? 'Denk dabei an Punkt vor Strich!' : ''), h2, expl: pvsHelp(e.tokens).expl.concat([`Die Zeichen sind: ${ops.map(o => SYM[o]).join(' und ')}`]) } }], [], ops, { rows: e.rows, prompt: 'Setze die fehlenden Rechenzeichen ein.' });
  }
  function countOpSolutions(tokens, blanks, target) {
    let count = 0;
    const rec = (k, t) => {
      if (k === blanks.length) { const ev = evaluate(t); if (ev.ok && ev.value === target) count++; return; }
      for (const o of OPS) { const c = t.slice(); c[blanks[k]] = o; rec(k + 1, c); }
    };
    rec(0, tokens.slice());
    return count;
  }
  function genMissingNum(p, ctx) {
    const lvl = p.level || 2;
    for (let tries = 0; tries < 500; tries++) {
      const e = genPvsExpr(lvl, ctx, {});
      // eine Zahl in einem Malterm verstecken
      let pos = 0, cand = [];
      e.terms.forEach((term, ti) => {
        if (term.kind === 'mul') cand.push({ pos, ti, which: rand() < 0.5 ? 0 : 2 });
        pos += term.tokens.length + 1;
      });
      if (!cand.length) continue;
      const c = pick(cand), idx = c.pos + c.which;
      const x = e.tokens[idx];
      const term = e.terms[c.ti];
      const other = term.tokens[2 - c.which];
      const termVal = term.tokens[0] * term.tokens[2];
      const left = e.tokens.map((v, i) => i === idx ? { b: 0 } : v);
      const t = eqTask('missingNum', p, 'missing', [{
        left, right: [e.ev.value],
        hints: {
          h1: 'Arbeite rückwärts: Überlege zuerst, welches Ergebnis der Teil mit dem Malpunkt haben muss.',
          h2: `Der Malteil muss ${termVal} ergeben. Welche Zahl mal ${other} ergibt ${termVal}?`,
          expl: [`Der Malteil muss ${termVal} ergeben.`, `${termVal} : ${other} = ${x}`, `Probe: ${fmt(e.tokens)} = ${e.ev.value}`, `Also fehlt die ${x}.`]
        }
      }], [x], [], { rows: e.rows, prompt: 'Welche Zahl fehlt?' });
      if (validateTask(t)) return t;
    }
    throw new Error('genMissingNum fehlgeschlagen');
  }

  /* Fehlerdetektiv */
  const CULPRITS = ['Bandit Bromor', 'Bandit Juan', 'Bandit Skip', 'Bandit Esteban', 'Bandit Fisk', 'Der Schreiber des Lagers'];
  function genFixError(p, ctx) {
    const lvl = p.level || 2;
    const kinds = p.kinds || ['pvs', 'fact', 'calc'];
    for (let tries = 0; tries < 2000; tries++) {
      const kind = pick(kinds);
      const e = genPvsExpr(lvl, ctx, { numFirst: kind === 'pvs', minTerms: (lvl >= 3 || rand() < 0.65) ? 3 : 2 });
      let lines = null, why = '';
      if (kind === 'pvs') {
        if (allowedSteps(e.tokens).includes(1)) continue;
        lines = leftToRightStates(e.tokens); why = 'Hier wurde von links nach rechts gerechnet. Punkt vor Strich wurde vergessen.';
      } else {
        const st = e.ev.steps;
        const k = kind === 'fact' ? st.findIndex(s => isPoint(s.op)) : st.findIndex(s => !isPoint(s.op));
        if (k < 0) continue;
        const s = st[k];
        let wrong;
        if (kind === 'fact') wrong = s.op === '*' ? s.r + pick([-1, 1]) * pick([s.a, s.b, 1, 2]) : s.r + pick([-1, 1]);
        else wrong = s.r + pick([-10, 10, -1, 1, 2, -2]);
        if (wrong < 0 || wrong > MAX || wrong === s.r) continue;
        // ab Schritt k mit dem falschen Wert korrekt weiterrechnen
        const t = e.ev.states[k].slice();
        t.splice(s.pos - 1, 3, wrong);
        lines = e.ev.states.slice(1, k + 1);
        let cur = t; lines.push(cur.slice());
        let okPath = true;
        while (cur.length > 1) {
          const i = allowedSteps(cur)[0]; const r = apply(cur[i - 1], cur[i], cur[i + 1]);
          if (r === null) { okPath = false; break; }
          cur = cur.slice(0, i - 1).concat([r], cur.slice(i + 2)); lines.push(cur.slice());
        }
        if (!okPath) continue;
        why = kind === 'fact' ? `Hier ist ein Einmaleins-Fehler passiert: ${s.a} ${SYM[s.op]} ${s.b} ist nicht ${wrong}, sondern ${s.r}.` : `Hier wurde falsch gerechnet: ${s.a} ${SYM[s.op]} ${s.b} ist nicht ${wrong}, sondern ${s.r}.`;
      }
      if (!lines) continue;
      let wi = -1, prev = e.tokens;
      for (let i = 0; i < lines.length; i++) { if (!isValidStep(prev, lines[i])) { wi = i; break; } prev = lines[i]; }
      if (wi < 0) continue;
      const last = lines[lines.length - 1];
      if (last.length !== 1 || last[0] === e.ev.value) continue;
      const task = base('fixError', p, 'error', {
        type: 'fix', tokens: e.tokens, wrongLines: lines, wrongIndex: wi, answer: e.ev.value, kind, rows: e.rows,
        culprit: pick(CULPRITS),
        prompt: 'Finde den Fehler! Tippe auf die erste falsche Zeile.',
        stages: [
          {
            hints: {
              h1: 'Prüfe jede Zeile einzeln: Wurde Punkt vor Strich beachtet? Stimmt jedes Einmaleins-Ergebnis? Stimmt jedes Plus und Minus?',
              h2: kind === 'pvs' ? 'Achte darauf, was zuerst gerechnet wurde.' : (kind === 'fact' ? 'Überprüfe die Mal- und Geteiltaufgaben ganz genau.' : 'Die Mal- und Geteiltaufgaben stimmen. Prüfe die Plus- und Minusaufgaben.'),
              expl: [`Der Fehler steckt in Zeile ${wi + 1}.`, why]
            }
          },
          { line: { left: e.tokens, right: [{ b: 0 }], hints: pvsHelp(e.tokens), naive: evalLeftToRight(e.tokens) } }
        ]
      });
      if (validateTask(task)) return task;
    }
    throw new Error('genFixError fehlgeschlagen');
  }

  /* Sachaufgaben */
  function wordTemplates(lvl, ctx) {
    const r = () => pickRow(null, ctx, 2), f = () => pickFactor(2);
    const L1 = [
      () => { const a = r(), b = f(); return { text: `Harad schmiedet jeden Tag ${a} Schwerter. Wie viele Schwerter hat er nach ${b} Tagen geschmiedet?`, tokens: [a, '*', b], unit: 'Schwerter' }; },
      () => { const a = r(), b = f(); return { text: `In Xardas' Turm stehen ${a} Regale. In jedem Regal liegen ${b} Spruchrollen. Wie viele Spruchrollen sind es zusammen?`, tokens: [a, '*', b], unit: 'Spruchrollen' }; },
      () => { const d = r(), q = f(); return { text: `Ein Händler verteilt ${d * q} Äpfel gerecht auf ${d} Körbe. Wie viele Äpfel kommen in jeden Korb?`, tokens: [d * q, ':', d], unit: 'Äpfel' }; },
      () => { const p = r(), q = f(); return { text: `Ein Heiltrank kostet ${p} Gold. Du hast ${p * q} Gold. Wie viele Heiltränke kannst du kaufen?`, tokens: [p * q, ':', p], unit: 'Heiltränke' }; },
      () => { const a = r(), b = f(); return { text: `Ein Bauer bringt ${a} Säcke Rüben zum Markt. In jedem Sack sind ${b} Rüben. Wie viele Rüben sind es?`, tokens: [a, '*', b], unit: 'Rüben' }; },
      () => { const d = r(), q = f(); return { text: `${d * q} Pfeile werden gerecht auf ${d} Köcher verteilt. Wie viele Pfeile stecken in jedem Köcher?`, tokens: [d * q, ':', d], unit: 'Pfeile' }; }
    ];
    const L2 = [
      () => { const n = r(), p = f(), b = ri(10, 90); return { text: `Onar bezahlt ${n} Söldner mit je ${p} Gold. Lee bekommt zusätzlich ${b} Gold. Wie viel Gold zahlt Onar insgesamt?`, tokens: [n, '*', p, '+', b], unit: 'Gold' }; },
      () => { const n = r(), p = f(), g = n * p + ri(5, 150); return { text: `Du hast ${g} Gold. Du kaufst ${n} Heiltränke zu je ${p} Gold. Wie viel Gold bleibt dir übrig?`, tokens: [g, '-', n, '*', p], unit: 'Gold' }; },
      () => { const n = r(), q = f() + 2, k = ri(1, q - 1); return { text: `Greg teilt ${n * q} Goldmünzen gerecht unter ${n} Piraten auf. Jeder Pirat gibt davon ${k} Münzen für Grog aus. Wie viele Münzen bleiben jedem Piraten?`, tokens: [n * q, ':', n, '-', k], unit: 'Münzen' }; },
      () => { const n = r(), a = f(), m = r(), b = f(); return { text: `Im Wald erlegst du ${n} Scavenger mit je ${a} Fleischstücken und ${m} Molerats mit je ${b} Fleischstücken. Wie viele Fleischstücke hast du zusammen?`, tokens: [n, '*', a, '+', m, '*', b], unit: 'Fleischstücke' }; },
      () => { const n = r(), a = f(), k = ri(1, n * a - 1); return { text: `Auf ${n} Regalen liegen je ${a} Pfeile. Du verkaufst ${k} Pfeile. Wie viele Pfeile liegen danach noch auf den Regalen?`, tokens: [n, '*', a, '-', k], unit: 'Pfeile' }; },
      () => { const n = r(), p = f(), fx = ri(5, 40), g = n * p + fx + ri(5, 100); return { text: `Du hast ${g} Gold. Du kaufst ${n} Fackeln zu je ${p} Gold und eine Karte für ${fx} Gold. Wie viel Gold bleibt dir?`, tokens: [g, '-', n, '*', p, '-', fx], unit: 'Gold' }; },
      () => { const n = r(), p = f(), m = r(), q = f(); return { text: `Bei Matteo kaufst du ${n} Brote zu je ${p} Gold und ${m} Käse zu je ${q} Gold. Wie viel Gold musst du bezahlen?`, tokens: [n, '*', p, '+', m, '*', q], unit: 'Gold' }; },
      () => { const d = r(), q = f(), b = ri(5, 60); return { text: `${d * q} Banditen teilen sich gerecht auf ${d} Lagerfeuer auf. An das erste Feuer setzen sich zusätzlich ${b} Buddler. Wie viele sitzen jetzt am ersten Feuer?`, tokens: [d * q, ':', d, '+', b], unit: '' }; }
    ];
    return lvl <= 1 ? L1 : L2;
  }
  const DISTRACT = [d => `Der Weg dorthin dauert ${d} Stunden.`, d => `Es ist ${d} Tage her, dass du Xardas getroffen hast.`, d => `Am Himmel kreisen ${d} Krähen.`, d => `Im Lager brennen ${d} Fackeln.`];

  function genWord(p, ctx) {
    const lvl = p.level || 1;
    for (let tries = 0; tries < 500; tries++) {
      const tpl = pick(wordTemplates(lvl, ctx))();
      if (p.onlyMult && tpl.tokens[1] !== '*') continue;
      const ev = evaluate(tpl.tokens); if (!ev.ok) continue;
      const rows = uniq(tpl.tokens.filter((x, i) => i % 2 === 0 && x <= 10 && x >= 2));
      if (p.answerOnly || lvl <= 1 && !p.build) {
        const t = eqTask('word', p, 'word', [{
          left: [{ b: 0 }], right: [ev.value], hidden: true, unit: tpl.unit,
          hints: { h1: 'Lies genau: „je“ oder „jeder“ bedeutet oft Malnehmen. „Gerecht verteilen“ bedeutet Teilen.', h2: `Die passende Rechnung lautet: ${fmt(tpl.tokens)}`, expl: [`Rechnung: ${fmt(tpl.tokens)} = ${ev.value}`, `Antwort: ${ev.value} ${tpl.unit}`] }
        }], [ev.value], [], { rows, text: tpl.text, prompt: 'Löse die Sachaufgabe.' });
        if (validateTask(t)) return t;
        continue;
      }
      // Rechnung aus Zahlen- und Zeichenkärtchen zusammenbauen
      const needed = numbersOf(tpl.tokens);
      let text = tpl.text, distractor = null;
      if (p.distractor) {
        for (let k = 0; k < 20; k++) { const d = ri(2, 12); if (!needed.includes(d)) { distractor = d; break; } }
        if (distractor !== null) {
          const sentences = text.replace(/\. /g, '.\u0001').split('\u0001');
          const s = pick(DISTRACT)(distractor);
          sentences.splice(Math.max(0, sentences.length - 1), 0, s);
          text = sentences.join(' ');
        }
      }
      const tiles = shuffle(needed.concat(distractor !== null ? [distractor] : []));
      const firstPoint = ev.steps.find(s => isPoint(s.op)) || ev.steps[0];
      const t = base('word', p, 'word', {
        type: 'build', text, canonical: tpl.tokens, needed, tiles, answer: ev.value, unit: tpl.unit, rows, distractor,
        prompt: 'Baue die passende Rechnung aus den Kärtchen. Danach rechnest du sie aus.',
        stages: [
          { hints: { h1: 'Lies genau. „je“ oder „jeder“ bedeutet oft Malnehmen, „gerecht verteilen“ bedeutet Teilen, „bleibt übrig“ bedeutet Minus.' + (distractor !== null ? ' Achtung: Nicht jede Zahl im Text wird gebraucht!' : ''), h2: `Beginne mit ${firstPoint.a} ${SYM[firstPoint.op]} ${firstPoint.b}. Was kommt danach dazu oder weg?`, expl: [`Die passende Rechnung lautet: ${fmt(tpl.tokens)}`].concat(distractor !== null ? [`Die ${distractor} brauchst du nicht.`] : []) } },
          { line: { left: tpl.tokens, right: [{ b: 0 }], hints: pvsHelp(tpl.tokens), naive: evalLeftToRight(tpl.tokens) } }
        ]
      });
      if (validateTask(t)) return t;
    }
    throw new Error('genWord fehlgeschlagen');
  }

  /* Wiederholung / Mischung */
  const TOPIC_GENS = {
    mult: [['mult', {}], ['chest', { kinds: ['mult', 'mult', 'missingFactor'] }]],
    div: [['div', {}], ['umkehr', {}], ['chest', { kinds: ['div', 'div', 'missingFactor'], topic: 'div' }]],
    missing: [['missingFactor', {}], ['missingOp', { level: 1 }], ['missingOp', { level: 2 }], ['missingNum', { level: 2 }]],
    pvs: [['pvs', { level: 1 }], ['pvs', { level: 2 }], ['pvsSteps', { level: 2 }], ['firstStep', { level: 2 }]],
    error: [['fixError', { level: 2 }]],
    word: [['word', { level: 1 }], ['word', { level: 2, build: true }]]
  };
  function genReview(p, ctx) {
    const topics = p.topics || ['mult', 'div'];
    const w = topics.map(t => (ctx && ctx.topicWeights && ctx.topicWeights[t]) || 1);
    const topic = weightedPick(topics, w);
    let cands = TOPIC_GENS[topic];
    if (p.restrict) { const f = cands.filter(c => p.restrict.includes(c[0])); if (f.length) cands = f; }
    const [g, gp] = pick(cands);
    const t = GEN[g](Object.assign({}, gp, p.override || {}), ctx);
    t.review = true;
    return t;
  }
  function genMixed(p, ctx) {
    const lvl = p.level || 2;
    const pool = lvl <= 1
      ? [['mult', {}], ['div', {}], ['missingFactor', {}], ['pvs', { level: 1 }]]
      : [['pvs', { level: lvl }], ['missingOp', { level: 2 }], ['missingNum', { level: 2 }], ['firstStep', { level: lvl }], ['pvsSteps', { level: lvl }], ['word', { level: 2, build: true, distractor: lvl >= 3 }], ['fixError', { level: lvl }], ['div', { minFactor: 3 }], ['missingFactor', {}]];
    const [g, gp] = pick(p.pool ? pool.filter(x => p.pool.includes(x[0])) : pool);
    return GEN[g](gp, ctx);
  }

  const GEN = {
    mult: genMult, div: genDiv, missingFactor: genMissingFactor, umkehr: genUmkehr, chest: genChest,
    pvs: genPvs, pvsSteps: genPvsSteps, firstStep: genFirstStep, missingOp: genMissingOp, missingNum: genMissingNum,
    fixError: genFixError, word: genWord, review: genReview, mixed: genMixed
  };

  function uniq(a) { return Array.from(new Set(a)); }

  /* ---------- Prüfung jeder erzeugten Aufgabe ---------- */
  function allNumbersOk(items) { return items.every(x => (x && typeof x === 'object') || SYM[x] || (isInt(x) && x >= 0 && x <= MAX)); }
  function validateTask(t) {
    try {
      if (!t || !t.type) return false;
      if (t.type === 'eq') {
        for (const l of t.lines) {
          if (!allNumbersOk(l.left) || !allNumbersOk(l.right)) return false;
          if (!lineHolds(l, t.solution.nums, t.solution.ops)) return false;
          const { nb, no } = lineBlanks(l);
          if (l.given && (nb.length || no.length)) return false;
          // Zahlenlücke: genau eine Lösung im Zahlenraum
          if (nb.length === 1 && !no.length) {
            let count = 0; const nums = t.solution.nums.slice();
            for (let v = 0; v <= MAX && count < 2; v++) { nums[nb[0]] = v; if (lineHolds(l, nums, t.solution.ops)) count++; }
            if (count !== 1) return false;
          }
          // Zwischenergebnisse prüfen (evaluate liefert nur gültige Wege)
          const L = substitute(l.left, t.solution.nums, t.solution.ops);
          if (!evaluate(L).ok) return false;
        }
        return true;
      }
      if (t.type === 'first') {
        const ev = evaluate(t.tokens);
        if (!ev.ok || ev.value !== t.answer) return false;
        const acc = allowedSteps(t.tokens);
        if (!acc.length || acc.join() !== t.accept.join()) return false;
        return t.tokens.length >= 5 && lineHolds(t.stages[1].line, [t.answer], []);
      }
      if (t.type === 'fix') {
        const ev = evaluate(t.tokens);
        if (!ev.ok || ev.value !== t.answer) return false;
        if (!t.wrongLines.every(wellFormed)) return false;
        let prev = t.tokens;
        for (let i = 0; i < t.wrongIndex; i++) { if (!isValidStep(prev, t.wrongLines[i])) return false; prev = t.wrongLines[i]; }
        if (isValidStep(prev, t.wrongLines[t.wrongIndex])) return false;
        const last = t.wrongLines[t.wrongLines.length - 1];
        return last.length === 1 && last[0] !== t.answer;
      }
      if (t.type === 'build') {
        const ev = evaluate(t.canonical);
        if (!ev.ok || ev.value !== t.answer) return false;
        if (!sameMultiset(numbersOf(t.canonical), t.needed)) return false;
        for (const n of t.needed) if (!new RegExp('(^|\\D)' + n + '(\\D|$)').test(t.text)) return false;
        const pool = t.tiles.slice();
        for (const n of t.needed) { const i = pool.indexOf(n); if (i < 0) return false; pool.splice(i, 1); }
        return lineHolds(t.stages[1].line, [t.answer], []);
      }
      return false;
    } catch (e) { return false; }
  }

  function generate(gen, params, ctx) {
    for (let i = 0; i < 60; i++) {
      const t = GEN[gen](params || {}, ctx || {});
      if (validateTask(t)) return t;
    }
    throw new Error('Keine gültige Aufgabe für ' + gen);
  }

  /* ---------- Antworten prüfen ---------- */
  // eq: nums/ops = Eingaben; lineIdx = welche Zeilen geprüft werden
  function checkEqLines(task, lineIdx, nums, ops) {
    const res = {};
    for (const i of lineIdx) {
      const l = task.lines[i];
      const ok = lineHolds(l, nums, ops);
      let category = null;
      if (!ok) {
        const { nb } = lineBlanks(l);
        if (l.naive != null && nb.length === 1 && nums[nb[0]] === l.naive && l.naive !== task.solution.nums[nb[0]]) category = 'leftToRight';
      }
      res[i] = { ok, category };
    }
    return res;
  }
  function checkLine(line, num) {
    const ok = lineHolds(line, [num], []);
    let category = null;
    if (!ok && line.naive != null && num === line.naive) category = 'leftToRight';
    return { ok, category };
  }
  function checkBuild(task, tokens) {
    if (!wellFormed(tokens)) return { ok: false, reason: 'form' };
    const ev = evaluate(tokens);
    if (!ev.ok) return { ok: false, reason: ev.error };
    if (!sameMultiset(numbersOf(tokens), task.needed)) return { ok: false, reason: 'numbers', value: ev.value };
    if (ev.value !== task.answer) return { ok: false, reason: 'value', value: ev.value };
    return { ok: true };
  }
  function lineBlankList(line) { return lineBlanks(line); }

  return {
    MAX, SYM, OPS, setRandom, evaluate, evalLeftToRight, allowedSteps, isValidStep, fmt, fmtStep, wellFormed,
    lineHolds, lineBlanks: lineBlankList, substitute, validateTask, generate, GEN, TOPIC_GENS,
    checkEqLines, checkLine, checkBuild, countOpSolutions, apply, numbersOf
  };
});
