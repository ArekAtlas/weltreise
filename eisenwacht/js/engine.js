/* Spiellogik ohne Oberfläche: Spielstand, XP, Gold, Ränge, Händler, Statistik.
 * Läuft im Browser (window.ENGINE) und in Node (Tests). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./content.js'));
  else root.ENGINE = factory(root.CONTENT);
})(typeof self !== 'undefined' ? self : this, function (C) {
  'use strict';

  const VERSION = 1;
  const XP = { first: 100, second: 75, later: 50, streak5: 150, streak10: 300, chapter: 500, boss: 1000 };
  const GOLD = { first: 10, second: 7, later: 5, streak: 20 };
  const TOPIC_KEYS = Object.keys(C.TOPICS);

  function newState() {
    const rows = {}; for (let r = 1; r <= 10; r++) rows[r] = { n: 0, wrong: 0 };
    const topics = {}; for (const t of TOPIC_KEYS) topics[t] = { n: 0, first: 0, wrong: 0 };
    return {
      v: VERSION, started: Date.now(), heroName: '',
      xp: 0, gold: 0, streak: 0, bestStreak: 0,
      unlocked: 1,
      chapters: C.CHAPTERS.map(() => ({ done: false, slot: 0, task: null, introSeen: false, timesDone: 0 })),
      runes: [false, false, false, false, false],
      inventory: [], equipped: { weapon: null, armor: null },
      rankSeen: 0,
      awarded: [],
      stats: { solved: 0, firstTry: 0, answers: 0, wrong: 0, topics, rows, pvsErrors: { leftToRight: 0, firstStep: 0, calc: 0, fixFind: 0 }, recent: [] },
      arena: {},
      training: { solved: 0 }
    };
  }

  // Ältere oder unvollständige Spielstände ergänzen
  function migrate(s) {
    const d = newState();
    if (!s || typeof s !== 'object') return d;
    const out = Object.assign({}, d, s);
    out.stats = Object.assign({}, d.stats, s.stats || {});
    out.stats.topics = Object.assign({}, d.stats.topics, (s.stats || {}).topics || {});
    out.stats.rows = Object.assign({}, d.stats.rows, (s.stats || {}).rows || {});
    out.stats.pvsErrors = Object.assign({}, d.stats.pvsErrors, (s.stats || {}).pvsErrors || {});
    out.equipped = Object.assign({}, d.equipped, s.equipped || {});
    if (!Array.isArray(out.chapters) || out.chapters.length !== d.chapters.length) out.chapters = d.chapters;
    out.chapters = out.chapters.map((c, i) => Object.assign({}, d.chapters[i], c));
    if (!Array.isArray(out.runes) || out.runes.length !== 5) out.runes = d.runes;
    if (!Array.isArray(out.awarded)) out.awarded = [];
    return out;
  }

  function chaptersDone(s) { return s.chapters.filter(c => c.done).length; }
  function rankIndex(s) {
    if (s.chapters[C.CHAPTERS.length - 1].done) return C.RANKS.length - 1;
    const done = chaptersDone(s);
    let r = 0;
    for (let i = 1; i < C.RANKS.length; i++) {
      const rk = C.RANKS[i];
      if (rk.bossOnly) break;
      if (s.xp >= rk.xp && done >= rk.chapters) r = i;
    }
    return r;
  }
  function rankProgress(s) {
    const i = rankIndex(s);
    const cur = C.RANKS[i], next = C.RANKS[i + 1];
    if (!next) return { rank: cur, next: null, pct: 100, label: 'Höchster Rang erreicht' };
    if (next.bossOnly) return { rank: cur, next, pct: 100, label: 'Besiege Raven, um Drachenjäger zu werden' };
    const span = next.xp - cur.xp;
    const pct = Math.max(0, Math.min(100, Math.round((s.xp - cur.xp) / span * 100)));
    let label = `${s.xp} / ${next.xp} XP bis ${next.name}`;
    if (s.xp >= next.xp && chaptersDone(s) < next.chapters) label = `Schließe ${next.chapters} Kapitel ab, um ${next.name} zu werden`;
    return { rank: cur, next, pct, label };
  }

  /* ---------- Antworten ---------- */
  function recordWrong(s, task, category, mode) {
    if (mode !== 'arena') s.streak = 0;
    task.attempts = (task.attempts || 0) + 1;
    s.stats.answers++; s.stats.wrong++;
    const tp = s.stats.topics[task.topic]; if (tp) tp.wrong++;
    for (const r of task.rows || []) if (s.stats.rows[r]) s.stats.rows[r].wrong++;
    if (category && s.stats.pvsErrors[category] != null) s.stats.pvsErrors[category]++;
    else if (task.topic === 'pvs' || task.type === 'first') s.stats.pvsErrors.calc++;
    s.stats.recent.push({ t: task.topic, ok: false, rows: task.rows || [] });
    if (s.stats.recent.length > 60) s.stats.recent.shift();
  }

  // Liefert die Belohnung; mehrfaches Absenden derselben Aufgabe bringt nichts.
  function awardCorrect(s, task, mode) {
    if (!task || !task.id) return { xp: 0, gold: 0, duplicate: true };
    if (task.solved || s.awarded.indexOf(task.id) >= 0) return { xp: 0, gold: 0, duplicate: true };
    task.solved = true;
    s.awarded.push(task.id);
    if (s.awarded.length > 400) s.awarded.splice(0, s.awarded.length - 400);

    const a = task.attempts || 0;
    let xp, gold;
    if (task.retry) { xp = XP.later; gold = GOLD.later; }
    else if (a === 0) { xp = XP.first; gold = GOLD.first; }
    else if (a === 1) { xp = XP.second; gold = GOLD.second; }
    else { xp = XP.later; gold = GOLD.later; }
    if (mode === 'arena') { xp = 20; gold = 2; }

    let bonus = 0, bonusGold = 0;
    const clean = a === 0 && !task.retry;
    if (mode !== 'arena') {
      if (clean) {
        s.streak++;
        if (s.streak % 10 === 0) { bonus = XP.streak10; bonusGold = GOLD.streak; }
        else if (s.streak % 5 === 0) { bonus = XP.streak5; bonusGold = GOLD.streak; }
      } else s.streak = 0;
      s.bestStreak = Math.max(s.bestStreak, s.streak);
    }

    const before = rankIndex(s);
    s.xp += xp + bonus; s.gold += gold + bonusGold;
    s.stats.answers++; s.stats.solved++;
    if (clean) s.stats.firstTry++;
    const tp = s.stats.topics[task.topic];
    if (tp) { tp.n++; if (clean) tp.first++; }
    for (const r of task.rows || []) if (s.stats.rows[r]) s.stats.rows[r].n++;
    s.stats.recent.push({ t: task.topic, ok: clean, rows: task.rows || [] });
    if (s.stats.recent.length > 60) s.stats.recent.shift();
    if (mode === 'training') s.training.solved++;
    const after = rankIndex(s);
    return { xp, gold, bonus, bonusGold, streak: s.streak, rankUp: after > before ? after : null };
  }

  function completeChapter(s, i) {
    const ch = C.CHAPTERS[i], st = s.chapters[i];
    const first = !st.done;
    const before = rankIndex(s);
    const res = { first, xp: 0, gold: 0, rune: null, item: null, rankUp: null, boss: !!ch.boss };
    st.timesDone++;
    st.slot = 0; st.task = null;
    if (first) {
      st.done = true;
      res.xp = XP.chapter + (ch.boss ? XP.boss : 0);
      res.gold = (ch.reward && ch.reward.gold) || 0;
      if (ch.reward && ch.reward.rune != null) { s.runes[ch.reward.rune] = true; res.rune = ch.reward.rune; }
      if (ch.boss) {
        if (s.inventory.indexOf('drachenruestung') < 0) s.inventory.push('drachenruestung');
        s.equipped.armor = 'drachenruestung';
        res.item = 'drachenruestung';
      }
      s.xp += res.xp; s.gold += res.gold;
      s.unlocked = Math.max(s.unlocked, Math.min(C.CHAPTERS.length, i + 2));
    }
    const after = rankIndex(s);
    if (after > before) res.rankUp = after;
    return res;
  }

  /* ---------- Händler & Inventar ---------- */
  function item(id) { return C.ITEMS.find(x => x.id === id); }
  function canBuy(s, id) {
    const it = item(id);
    if (!it) return { ok: false, why: 'Unbekannt' };
    if (s.inventory.indexOf(id) >= 0) return { ok: false, why: 'Schon in deinem Besitz' };
    if (it.reward) return { ok: false, why: 'Nur als Belohnung für den Sieg über Raven' };
    if (rankIndex(s) < it.rank) return { ok: false, why: `Erst ab Rang ${C.RANKS[it.rank].name}` };
    if (s.gold < it.price) return { ok: false, why: `Dir fehlen ${it.price - s.gold} Gold` };
    return { ok: true };
  }
  function buy(s, id) {
    const c = canBuy(s, id);
    if (!c.ok) return c;
    const it = item(id);
    s.gold -= it.price; s.inventory.push(id);
    return { ok: true, item: it };
  }
  function equip(s, id) {
    const it = item(id);
    if (!it || s.inventory.indexOf(id) < 0) return false;
    s.equipped[it.slot] = id; return true;
  }
  function unequip(s, slot) { s.equipped[slot] = null; }

  /* ---------- Adaptives Lernen ---------- */
  function rowWeights(s) {
    const w = {};
    for (let r = 1; r <= 10; r++) {
      const x = s.stats.rows[r]; const tot = x.n + x.wrong;
      let v = 1 + 6 * x.wrong / (tot + 2);
      if (tot < 3) v += 0.5;
      const recentWrong = s.stats.recent.filter(e => !e.ok && e.rows.indexOf(r) >= 0).length;
      v += recentWrong * 0.8;
      w[r] = r === 1 ? v * 0.3 : v;
    }
    return w;
  }
  function topicWeights(s) {
    const w = {};
    for (const t of TOPIC_KEYS) {
      const x = s.stats.topics[t]; const tot = x.n + x.wrong;
      w[t] = 1 + 5 * x.wrong / (tot + 2) + s.stats.recent.filter(e => !e.ok && e.t === t).length * 0.7;
    }
    return w;
  }
  function genCtx(s) { return { rowWeights: rowWeights(s), topicWeights: topicWeights(s) }; }

  function weakRows(s) {
    const out = [];
    for (let r = 1; r <= 10; r++) {
      const x = s.stats.rows[r]; const tot = x.n + x.wrong;
      if (tot === 0) continue;
      out.push({ row: r, n: x.n, wrong: x.wrong, rate: Math.round(x.n / tot * 100) });
    }
    return out.filter(x => x.wrong >= 2 && x.rate < 80).sort((a, b) => a.rate - b.rate);
  }

  return { VERSION, XP, GOLD, newState, migrate, rankIndex, rankProgress, chaptersDone, recordWrong, awardCorrect, completeChapter, canBuy, buy, equip, unequip, item, rowWeights, topicWeights, genCtx, weakRows };
});
