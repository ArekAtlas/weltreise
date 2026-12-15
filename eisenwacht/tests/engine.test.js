// Aufruf: node gothic-mathe/tests/engine.test.js
const MG = require('../js/mathgen.js');
const C = require('../js/content.js');
const E = require('../js/engine.js');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FEHLER:', m); } else console.log('ok  ', m); };

// XP-Regeln
let s = E.newState();
let t = MG.generate('mult', {}, {});
let r = E.awardCorrect(s, t, 'story');
ok(r.xp === 100 && s.xp === 100 && s.gold === 10, 'erster Versuch: 100 XP, 10 Gold');
r = E.awardCorrect(s, t, 'story');
ok(r.duplicate && s.xp === 100, 'gleiche Aufgabe nochmal absenden bringt keine XP');
const t2 = JSON.parse(JSON.stringify(MG.generate('mult', {}, {})));
E.awardCorrect(s, t2, 'story');
const copy = JSON.parse(JSON.stringify(t2)); copy.solved = false;
ok(E.awardCorrect(s, copy, 'story').duplicate, 'auch eine kopierte (z. B. neu geladene) gelöste Aufgabe bringt keine XP');
t = MG.generate('div', {}, {}); E.recordWrong(s, t); const xpBefore = s.xp;
r = E.awardCorrect(s, t, 'story');
ok(r.xp === 75 && s.xp === xpBefore + 75, 'zweiter Versuch: 75 XP');
ok(s.streak === 0, 'Fehler unterbricht die Serie');
t = MG.generate('div', {}, {}); E.recordWrong(s, t); E.recordWrong(s, t); E.recordWrong(s, t);
ok(s.xp === xpBefore + 75, 'falsche Antworten kosten keine XP');
ok(E.awardCorrect(s, t, 'story').xp === 50, 'weitere Versuche: 50 XP');
t = MG.generate('div', {}, {}); t.retry = true;
ok(E.awardCorrect(s, t, 'story').xp === 50, 'Ersatzaufgabe nach dem 3. Fehler: 50 XP');

s = E.newState();
let bonuses = [];
for (let i = 1; i <= 15; i++) { const rr = E.awardCorrect(s, MG.generate('mult', {}, {}), 'story'); bonuses.push(rr.bonus); }
ok(bonuses[4] === 150 && bonuses[9] === 300 && bonuses[14] === 150 && bonuses.filter(b => b).length === 3, '5er-Serie 150, 10er-Serie 300 Bonus-XP');
ok(s.xp === 15 * 100 + 150 + 300 + 150, 'XP-Summe der Serie stimmt');

// Kapitelabschluss und Boss
s = E.newState();
let cr = E.completeChapter(s, 0);
ok(cr.xp === 500 && s.unlocked === 2, 'Kapitel abgeschlossen: 500 XP, nächstes Kapitel frei');
cr = E.completeChapter(s, 0);
ok(cr.xp === 0, 'Kapitelbonus nur beim ersten Mal');
cr = E.completeChapter(s, 1);
ok(s.runes[0] === true && cr.rune === 0, 'Rune als Questbelohnung');

// Ränge bei langsamstem regulären Durchspielen (jede Aufgabe erst nach vielen Versuchen, keine Serie)
function play(minimal) {
  const st = E.newState(); const ranks = [];
  C.CHAPTERS.forEach((ch, i) => {
    for (const [g, p] of ch.plan) {
      const task = MG.generate(g, p, E.genCtx(st));
      if (minimal) { E.recordWrong(st, task); E.recordWrong(st, task); }
      E.awardCorrect(st, task, 'story');
    }
    E.completeChapter(st, i);
    ranks.push(C.RANKS[E.rankIndex(st)].name + ' (' + st.xp + ' XP, ' + st.gold + ' Gold)');
  });
  return { st, ranks };
}
let p = play(true);
console.log('     langsamster Verlauf:', p.ranks.join(' → '));
ok(E.rankIndex(p.st) === 7, 'alle Ränge auch bei langsamem Spiel erreichbar');
const seen = new Set(); { const st = E.newState(); C.CHAPTERS.forEach((ch, i) => { for (const [g, pp] of ch.plan) { const tk = MG.generate(g, pp, {}); E.recordWrong(st, tk); E.recordWrong(st, tk); E.awardCorrect(st, tk, 'story'); seen.add(E.rankIndex(st)); } E.completeChapter(st, i); seen.add(E.rankIndex(st)); }); }
ok(seen.size === 8, 'jeder der 8 Ränge wird unterwegs erreicht');
p = play(false);
console.log('     perfekter Verlauf:  ', p.ranks.join(' → '));
ok(E.rankIndex(p.st) === 7, 'perfekter Verlauf endet als Drachenjäger');

// Drachenjäger nur nach Endkampf
s = E.newState(); s.xp = 99999;
for (let i = 0; i < 7; i++) E.completeChapter(s, i);
ok(C.RANKS[E.rankIndex(s)].name === 'Elite-Söldner', 'ohne Endkampf kein Drachenjäger, auch mit vielen XP');
E.completeChapter(s, 7);
ok(C.RANKS[E.rankIndex(s)].name === 'Drachenjäger' && s.equipped.armor === 'drachenruestung', 'nach dem Sieg: Drachenjäger + Rüstung');
s = E.newState(); s.xp = 99999;
ok(E.rankIndex(s) === 0, 'Training-XP überspringen keine Kapitel');

// Händler
s = E.newState(); s.gold = 50;
ok(E.buy(s, 'ast').ok && s.gold === 35 && s.inventory.includes('ast'), 'Kaufen zieht Gold ab, Gegenstand im Inventar');
ok(!E.buy(s, 'ast').ok, 'nicht doppelt kaufen');
ok(!E.buy(s, 'leder').ok && s.gold === 35, 'zu wenig Gold');
s.gold = 999; ok(!E.buy(s, 'erzschwert').ok, 'Rangvoraussetzung');
ok(!E.buy(s, 'drachenruestung').ok, 'Drachenjägerrüstung nicht kaufbar');
ok(E.equip(s, 'ast') && s.equipped.weapon === 'ast', 'ausrüsten');
ok(!E.equip(s, 'leder'), 'nicht besessene Dinge nicht ausrüstbar');

// Gold reicht im regulären Spiel für die meisten Dinge
console.log('     Gold nach perfektem Durchgang:', p.st.gold, '| Summe aller Preise:', C.ITEMS.filter(i => i.price).reduce((a, i) => a + i.price, 0));

// Speichern/Laden (JSON wie localStorage)
s = E.newState(); E.awardCorrect(s, MG.generate('mult', {}, {}), 'story'); s.chapters[0].task = MG.generate('pvs', { level: 1 }, {});
const loaded = E.migrate(JSON.parse(JSON.stringify(s)));
ok(loaded.xp === s.xp && loaded.chapters[0].task.id === s.chapters[0].task.id && MG.validateTask(loaded.chapters[0].task), 'Spielstand übersteht Speichern und Laden');
ok(E.migrate({ xp: 5 }).chapters.length === 8 && E.migrate(null).xp === 0, 'kaputte Spielstände werden repariert');

// Adaptiv
s = E.newState();
for (let i = 0; i < 6; i++) { const tk = MG.generate('mult', { rows: [7] }, {}); tk.rows = [7]; E.recordWrong(s, tk); E.awardCorrect(s, tk, 'story'); }
const w = E.rowWeights(s);
ok(w[7] > 2 * w[3], '7er-Reihe wird nach Fehlern häufiger geübt');
let sevens = 0; for (let i = 0; i < 400; i++) { const tk = MG.generate('mult', {}, E.genCtx(s)); if (tk.rows.includes(7)) sevens++; }
ok(sevens > 400 * 0.3, `schwache Reihe taucht öfter auf (${sevens} von 400)`);
ok(E.weakRows(s)[0].row === 7, 'Elternbereich zeigt 7er-Reihe als schwach');

console.log(fails ? `\n${fails} Fehler` : '\nAlle Spiellogik-Tests bestanden.');
process.exit(fails ? 1 : 0);
