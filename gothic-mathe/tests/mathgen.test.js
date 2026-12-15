// Aufruf: node gothic-mathe/tests/mathgen.test.js
const MG = require('../js/mathgen.js');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FEHLER:', m); } };

// Rechenkern
ok(MG.evaluate([5, '+', 3, '*', 4]).value === 17, 'Punkt vor Strich');
ok(MG.evaluate([24, ':', 4, '*', 2]).value === 12, 'links nach rechts bei Punkt');
ok(MG.evaluate([10, '-', 3, '+', 2]).value === 9, 'links nach rechts bei Strich');
ok(!MG.evaluate([3, '-', 5]).ok, 'keine negativen');
ok(!MG.evaluate([7, ':', 2]).ok, 'kein Rest');
ok(!MG.evaluate([40, '*', 30]).ok, 'max 1000');
ok(!MG.evaluate([900, '+', 200, '-', 300]).ok, 'Zwischenergebnis > 1000');
ok(MG.evalLeftToRight([5, '+', 3, '*', 4]) === 32, 'naiv');
ok(JSON.stringify(MG.allowedSteps([3, '*', 4, '+', 20, ':', 5])) === '[1,5]', 'erlaubte Schritte');

const gens = [
  ['mult', {}], ['mult', { rows: [7] }], ['div', {}], ['missingFactor', {}], ['umkehr', {}], ['chest', {}],
  ['chest', { kinds: ['div', 'div', 'missingFactor'] }],
  ['pvs', { level: 1 }], ['pvs', { level: 2 }], ['pvs', { level: 3 }], ['pvsSteps', { level: 1 }], ['pvsSteps', { level: 3 }],
  ['firstStep', { level: 1 }], ['firstStep', { level: 3 }], ['missingOp', { level: 1 }], ['missingOp', { level: 2 }],
  ['missingNum', { level: 2 }], ['missingNum', { level: 3 }], ['fixError', { level: 2 }], ['fixError', { level: 3 }],
  ['word', { level: 1 }], ['word', { level: 2, build: true }], ['word', { level: 2, build: true, distractor: true }],
  ['review', { topics: ['mult', 'div', 'pvs', 'missing', 'error', 'word'] }], ['mixed', { level: 1 }], ['mixed', { level: 3 }]
];
const N = 1500;
function checkRange(x) { return Number.isInteger(x) && x >= 0 && x <= 1000; }
for (const [g, p] of gens) {
  const t0 = Date.now(); let bad = 0;
  for (let i = 0; i < N; i++) {
    const t = MG.generate(g, p, {});
    if (!MG.validateTask(t)) { bad++; continue; }
    // unabhängige Nachprüfung
    if (t.type === 'eq') {
      t.lines.forEach(l => {
        const L = MG.substitute(l.left, t.solution.nums, t.solution.ops), R = MG.substitute(l.right, t.solution.nums, t.solution.ops);
        const a = MG.evaluate(L), b = MG.evaluate(R);
        if (!(a.ok && b.ok && a.value === b.value)) bad++;
        a.states && a.states.flat().forEach(v => { if (typeof v === 'number' && !checkRange(v)) bad++; });
        // Falsche Antwort wird abgelehnt
        const { nb } = MG.lineBlanks(l);
        if (nb.length) { const n = t.solution.nums.slice(); n[nb[0]] = n[nb[0]] + 1; if (MG.lineHolds(l, n, t.solution.ops)) bad++; }
      });
      if (t.staged && t.lines.length < 1) bad++;
    } else if (t.type === 'first') {
      if (!t.accept.length || MG.evaluate(t.tokens).value !== t.answer) bad++;
    } else if (t.type === 'fix') {
      if (t.wrongLines.flat().some(v => typeof v === 'number' && !checkRange(v))) bad++;
    } else if (t.type === 'build') {
      if (!MG.checkBuild(t, t.canonical).ok) bad++;
      if (t.distractor != null && MG.checkBuild(t, t.canonical.concat(['+', t.distractor])).ok) bad++;
    }
  }
  ok(bad === 0, `${g} ${JSON.stringify(p)}: ${bad} ungültig`);
  console.log(`${g.padEnd(14)} ${JSON.stringify(p).padEnd(48)} ok  (${Date.now() - t0} ms für ${N})`);
}
// Beispielausgabe
for (const g of ['pvsSteps', 'fixError', 'word', 'missingOp', 'firstStep']) {
  const t = MG.generate(g, { level: 2, build: true, distractor: true }, {});
  console.log('\n#', g, t.text || '', t.tokens ? MG.fmt(t.tokens) : '', t.lines ? t.lines.map(l => (l.context || '') + ' | ' + JSON.stringify(l.left) + '=' + JSON.stringify(l.right)).join(' ; ') : '', t.wrongLines ? t.wrongLines.map(MG.fmt).join(' / ') + ' falsch:' + t.wrongIndex : '');
}
console.log(fails ? `\n${fails} Fehler` : '\nAlle Mathe-Tests bestanden.');
process.exit(fails ? 1 : 0);
