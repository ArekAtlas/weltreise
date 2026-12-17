/* Oberfläche und Spielablauf */
(function () {
  'use strict';
  const MG = window.MG, C = window.CONTENT, E = window.ENGINE, A = window.ART;
  const AU = window.AUDIO || { unlock() {}, play() {}, stopMusic() {}, sfx() {}, speak(w, t, cb) { if (cb) cb(false); return false; }, hush() {}, set() {}, cfg: {}, hasVoice: false };
  const KEY = 'gothic-mathe-runen-v1';
  let S = null;
  let currentView = null;
  let arenaTimer = null;

  /* ---------- Hilfsfunktionen ---------- */
  const $ = (sel, el) => (el || document).querySelector(sel);
  const $$ = (sel, el) => Array.from((el || document).querySelectorAll(sel));
  function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
  const SYM = MG.SYM;
  function sym(x) { return typeof x === 'number' ? String(x) : SYM[x]; }

  function load() {
    try { const raw = localStorage.getItem(KEY); return raw ? E.migrate(JSON.parse(raw)) : null; } catch (e) { return null; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* Speicher nicht verfügbar */ } }

  const SPEAKER_NPC = { Elra: 'elra', Brandt: 'brandt', Mila: 'mila', Gerold: 'gerold', Rena: 'rena', Krell: 'krell', Finn: 'finn', Morvak: 'morvak' };
  // Rundes Porträt: Figur aus der Geschichte oder der eigene Held
  function portrait(sp, size) {
    const inner = sp === 'Du' ? '<img class="face" src="img/hero_portrait.png" alt="">' : (sp === 'Morvak' ? '<img class="face" src="img/morvak_portrait.png" alt="">' : A.npc(SPEAKER_NPC[sp] || 'elra', size * .95, true));
    return `<div class="portrait ${sp === 'Du' ? 'p-hero' : 'p-' + (SPEAKER_NPC[sp] || '')}" style="width:${size}px;height:${size}px">${inner}</div>`;
  }

  function toast(msg, kind) {
    const t = el(`<div class="toast ${kind || ''}">${msg}</div>`);
    $('#toasts').appendChild(t);
    setTimeout(() => t.classList.add('out'), 2600);
    setTimeout(() => t.remove(), 3200);
  }
  function floatGain(text, anchor) {
    const f = el(`<div class="float-gain">${text}</div>`);
    (anchor || document.body).appendChild(f);
    setTimeout(() => f.remove(), 1800);
  }

  /* ---------- HUD ---------- */
  function updateHud() {
    if (!S) return;
    const rp = E.rankProgress(S);
    $('#hud-rank').textContent = rp.rank.name;
    $('#hud-xpbar').style.width = rp.pct + '%';
    $('#hud-xplabel').textContent = rp.label;
    $('#hud-xp').textContent = S.xp + ' XP';
    $('#hud-gold').textContent = S.gold;
    $('#hud-runes').innerHTML = C.RUNES.map((r, i) => A.rune(i, r.color, S.runes[i], 26)).join('');
    $('#hud-runes').title = S.runes.filter(Boolean).length + ' von 5 Edelsteinen gefunden';
  }
  function setChrome(on) {
    document.body.classList.toggle('no-chrome', !on);
  }
  function setNav(view) {
    currentView = view;
    $$('#nav button').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  }
  function view() { return $('#view'); }
  function show(html, viewName) {
    stopArena();
    AU.hush();
    const v = view();
    v.innerHTML = '';
    if (viewName !== 'title') $('#backdrop').innerHTML = '';
    const node = typeof html === 'string' ? el(`<div class="screen">${html}</div>`) : html;
    v.appendChild(node);
    setNav(viewName || null);
    window.scrollTo(0, 0);
    return node;
  }

  /* ---------- Modal ---------- */
  function modal(html, opts) {
    opts = opts || {};
    const ov = $('#overlay');
    ov.innerHTML = '';
    const box = el(`<div class="modal ${opts.cls || ''}" role="dialog" aria-modal="true">${html}</div>`);
    ov.appendChild(box);
    ov.classList.add('show');
    const close = () => { ov.classList.remove('show'); ov.innerHTML = ''; };
    $$('[data-close]', box).forEach(b => b.addEventListener('click', () => { close(); if (opts.onClose) opts.onClose(b.dataset.close); }));
    const first = $('button', box); if (first) setTimeout(() => first.focus(), 50);
    return { box, close };
  }
  function confirmModal(title, text, yes, onYes) {
    modal(`<h2>${title}</h2><p>${text}</p><div class="row"><button class="btn danger" data-close="yes">${yes}</button><button class="btn ghost" data-close="no">Abbrechen</button></div>`,
      { onClose: v => { if (v === 'yes') onYes(); } });
  }

  function showRankUp(idx, then) {
    const rk = C.RANKS[idx];
    AU.sfx('levelup'); setTimeout(() => AU.speak(rk.line[0], rk.line[1]), 900);
    S.rankSeen = Math.max(S.rankSeen, idx); save();
    const [sp, line] = rk.line;
    modal(`<div class="rays"></div>
      <div class="rankup-inner">
        <div class="sparkles">${Array.from({ length: 12 }, (_, i) => `<i style="left:${8 + (i * 37) % 84}%;top:${10 + (i * 53) % 70}%;animation-delay:${(i % 6) * .25}s"></i>`).join('')}</div>
        <div class="rankup-sigil">${A.hero({ weapon: S.equipped.weapon }, 120, idx)}</div>
        <div class="eyebrow">Rangaufstieg</div>
        <h2 class="rank-title">${esc(rk.name)}</h2>
        <div class="dialog-line">${portrait(sp, 64)}<div><b>${esc(sp)}</b><p>${esc(line)}</p></div></div>
        <button class="btn gold" data-close="ok">Weiter</button>
      </div>`, { cls: 'rankup', onClose: () => { AU.hush(); updateHud(); if (then) then(); } });
  }

  /* ---------- Ton-Einstellungen ---------- */
  function soundModal() {
    const c = AU.cfg;
    const row = (k, label, sub) => `<label class="toggle"><input type="checkbox" data-k="${k}" ${c[k] ? 'checked' : ''}><span class="sw"></span><span><b>${label}</b><small>${sub}</small></span></label>`;
    const m = modal(`<h2>Ton</h2>
      <div class="toggles">${row('music', 'Musik', 'Mittelalterliche Melodien')}${row('voice', 'Sprecher', AU.hasVoice ? 'Figuren und Erzähler sprechen die Texte' : 'Auf diesem Gerät nicht verfügbar')}${row('sfx', 'Geräusche', 'Schwerter, Münzen, Zauber')}</div>
      <label class="vol">Lautstärke <input type="range" min="0" max="1" step="0.05" value="${c.vol}" id="snd-vol"></label>
      <div class="row center"><button class="btn gold" data-close="ok">Fertig</button></div>`);
    $$('[data-k]', m.box).forEach(i => i.addEventListener('change', () => { AU.unlock(); AU.set(i.dataset.k, i.checked); updateSoundIcon(); }));
    $('#snd-vol', m.box).addEventListener('input', e => AU.set('vol', parseFloat(e.target.value)));
  }
  function updateSoundIcon() {
    const b = $('#hud-sound'); if (!b) return;
    const c = AU.cfg; b.classList.toggle('muted', !(c.music || c.voice || c.sfx));
  }

  /* ---------- Titelbildschirm ---------- */
  function titleScreen() {
    setChrome(false);
    const has = !!load();
    const n = show(`<div class="title-screen">
      <div class="title-box panel-dark">
        <div class="eyebrow">Ein Rechen-Abenteuer</div>
        <div class="title-crown">${A.crown(150)}</div>
        <h1 class="game-title">Eisenwacht<span>Die gestohlene Sonnenkrone</span></h1>
        <p class="lead">Der Schattenfürst Morvak hat die fünf Edelsteine der Sonnenkrone geraubt. Nur wer klug rechnet, kann sie zurückholen.</p>
        <div class="col">
          ${has ? '<button class="btn gold big" id="b-continue">Abenteuer fortsetzen</button>' : ''}
          <button class="btn ${has ? 'ghost' : 'gold big'}" id="b-new">${has ? 'Neues Spiel beginnen' : 'Neues Abenteuer beginnen'}</button>
          ${has ? '<button class="btn ghost small" id="b-intro">Intro ansehen</button>' : ''}
          <button class="btn ghost small" id="b-sound">Ton-Einstellungen</button>
          <button class="btn ghost small" id="b-parents">Elternbereich</button>
        </div>
        <p class="fineprint">Dein Fortschritt wird automatisch in diesem Browser gespeichert.</p>
      </div></div>`, 'title');
    $('#backdrop').innerHTML = A.scene('title');
    AU.play('title');
    const startNew = () => { S = E.newState(); save(); introScreen(() => { setChrome(true); updateHud(); openChapter(0); }); };
    if (has) $('#b-continue', n).onclick = () => { S = load(); setChrome(true); updateHud(); mapScreen(); };
    $('#b-new', n).onclick = () => has ? confirmModal('Neues Spiel?', 'Der bisherige Spielstand wird dabei gelöscht.', 'Ja, neu beginnen', startNew) : startNew();
    if ($('#b-intro', n)) $('#b-intro', n).onclick = () => { S = load(); introScreen(titleScreen); };
    $('#b-sound', n).onclick = soundModal;
    $('#b-parents', n).onclick = () => { S = load() || E.newState(); setChrome(true); updateHud(); parentsScreen(); };
  }

  /* ---------- Karte ---------- */
  function mapScreen() {
    setChrome(true);
    AU.play('town');
    const next = S.chapters.findIndex((c, i) => !c.done && i < S.unlocked);
    const n = show(`<div class="panel parchment map-panel">
        <div class="panel-head"><h2>Weltkarte</h2><p>${next >= 0 ? `Nächstes Ziel: <b>${esc(C.CHAPTERS[next].title)}</b>` : 'Alle Orte sind befreit. Du kannst jedes Kapitel wiederholen.'}</p></div>
        <div class="map-wrap">${A.worldMap(C.CHAPTERS, S.chapters, S.unlocked)}</div>
        <p class="hint-line">Tippe auf einen Ort, um das Kapitel zu starten. Abgeschlossene Orte kannst du jederzeit noch einmal spielen.</p>
      </div>`, 'map');
    const cur = $('.map-node.current', n), wrap = $('.map-wrap', n);
    if (cur && wrap) requestAnimationFrame(() => {
      const r = cur.getBoundingClientRect(), w = wrap.getBoundingClientRect();
      const mh = el(`<div class="map-hero">${A.hero(S.equipped, 40, E.rankIndex(S))}</div>`);
      mh.style.left = (r.left - w.left + r.width / 2 - 20) + 'px'; mh.style.top = (r.top - w.top - 52) + 'px';
      wrap.appendChild(mh);
    });
    $$('.map-node', n).forEach(g => {
      const go = () => openChapter(+g.dataset.ch);
      g.addEventListener('click', go);
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
  }

  /* ---------- Dialoge ---------- */
  function dialogScreen(ch, lines, onDone, opts) {
    opts = opts || {};
    let k = 0;
    const n = show(`<div class="dialog-screen">
      <div class="scene-banner tall cutscene">${A.scene(ch.scene)}<div class="scene-hero walk-in">${A.hero(S.equipped, 110, E.rankIndex(S))}</div><div class="scene-npc"></div><div class="scene-title"><span>${esc(ch.region)}</span>${esc(ch.title)}</div></div>
      <div class="dialog-box panel-dark">
        <div class="dialog-portrait"></div>
        <div class="dialog-text"><div class="speaker"></div><p class="words"></p></div>
        <div class="dialog-actions"><button class="btn ghost small" id="d-skip">Überspringen</button><button class="btn gold" id="d-next">Weiter</button></div>
      </div></div>`, opts.nav || null);
    const render = () => {
      const [sp, txt] = lines[k];
      $('.dialog-portrait', n).innerHTML = portrait(sp, 108) + `<div class="nameplate">${esc(sp)}</div>`;
      const pz = $('.dialog-portrait .portrait', n); if (pz) { pz.classList.add('talk'); }
      $('.speaker', n).textContent = sp === 'Du' ? 'Du' : sp;
      const w = $('.words', n); w.textContent = txt; w.classList.remove('fade'); void w.offsetWidth; w.classList.add('fade');
      // Sprecher in der Szene hervorheben
      const npcBox = $('.scene-npc', n), heroBox = $('.scene-hero', n);
      if (sp !== 'Du' && SPEAKER_NPC[sp] && npcBox.dataset.who !== sp) {
        npcBox.dataset.who = sp; npcBox.innerHTML = A.npc(SPEAKER_NPC[sp], 120);
        npcBox.classList.remove('enter'); void npcBox.offsetWidth; npcBox.classList.add('enter');
        if (sp === 'Morvak') AU.sfx('shadow');
      }
      npcBox.classList.toggle('speaking', sp !== 'Du'); heroBox.classList.toggle('speaking', sp === 'Du');
      AU.speak(sp, txt);
      $('#d-next', n).textContent = k === lines.length - 1 ? (opts.lastLabel || 'Los geht\'s') : 'Weiter';
    };
    $('#d-next', n).onclick = () => { AU.sfx('page'); if (k < lines.length - 1) { k++; render(); } else { AU.hush(); onDone(); } };
    $('#d-skip', n).onclick = () => { AU.hush(); onDone(); };
    AU.play(ch.boss ? 'night' : 'town');
    render();
    setTimeout(() => $('#d-next', n).focus(), 30);
  }

  /* ---------- Kapitel ---------- */
  function openChapter(i) {
    if (i >= S.unlocked) { toast('Dieser Ort ist noch verschlossen. Schließe zuerst das vorherige Kapitel ab.', 'bad'); return; }
    const ch = C.CHAPTERS[i], st = S.chapters[i];
    if (st.slot === 0 && !st.task) dialogScreen(ch, ch.intro, () => { st.introSeen = true; save(); playChapter(i); });
    else playChapter(i);
  }

  function playChapter(i) {
    const ch = C.CHAPTERS[i], st = S.chapters[i];
    if (st.slot >= ch.plan.length) return finishChapter(i);
    if (!st.task || !MG.validateTask(st.task)) {
      const [g, p] = ch.plan[st.slot];
      st.task = MG.generate(g, p, E.genCtx(S));
      save();
    }
    AU.play(ch.boss ? 'boss' : 'town');
    const N = ch.plan.length;
    const pips = ch.plan.map((_, k) => `<span class="pip ${k < st.slot ? 'done' : (k === st.slot ? 'now' : '')}"></span>`).join('');
    const bossHp = ch.boss ? ch.bossHp - st.slot * ch.bossHit : 0;
    const n = show(`<div class="chapter-screen ${ch.boss ? 'boss-mode' : ''}">
      <div class="scene-banner">${A.scene(ch.scene)}<div class="scene-hero">${A.hero(S.equipped, 74, E.rankIndex(S))}</div>${ch.boss ? '' : `<div class="scene-enemy enter">${A.enemy(A.enemyFor(ch.scene, st.slot), 84)}<div class="enemy-name">${esc(A.enemyName(A.enemyFor(ch.scene, st.slot)))}</div></div>`}<div class="scene-title"><span>Kapitel ${i + 1} · ${esc(ch.topic)}</span>${esc(ch.title)}</div></div>
      ${ch.boss ? bossPanel(bossHp, ch.bossHp) : ''}
      <div class="progress-row"><div class="pips">${pips}</div><div class="count">${ch.boss ? `Treffer ${st.slot} von ${N}` : `Aufgabe ${st.slot + 1} von ${N}`}</div></div>
      <div id="task-host"></div>
      <div class="row center"><button class="btn ghost small" id="b-leave">Zur Karte</button></div>
    </div>`, 'map');
    $('#b-leave', n).onclick = mapScreen;
    mountTask($('#task-host', n), st.task, {
      mode: ch.boss ? 'boss' : 'story',
      onWrong: () => { if (ch.boss) bossAttack(n); else enemyLunge(n); },
      onSolved: (res) => {
        st.slot++; st.task = null; save(); updateHud();
        if (ch.boss) { magicBolt(n); setTimeout(() => bossHit(n, ch.bossHp - st.slot * ch.bossHit, ch.bossHp), 450); }
        else { const en = $('.scene-enemy', n); if (en && res && res.xp === 100) en.dataset.crit = '1'; heroAttack(n); }
      },
      onNext: (res) => {
        const go = () => playChapter(i);
        if (res && res.rankUp != null) showRankUp(res.rankUp, go); else go();
      },
      onRetry: (t) => { st.task = t; save(); playChapter(i); }
    });
  }

  function bossPanel(hp, max) {
    return `<div class="boss-panel panel-dark">
      <div class="fighter hero-side">${A.hero(S.equipped, 64, E.rankIndex(S))}<div class="fname">Du</div><div class="shield-fx"></div></div>
      <div class="boss-center"><div class="boss-name">Schattenfürst Morvak</div>
        <div class="hpbar"><div class="hpfill" style="width:${hp / max * 100}%"></div><span class="hptext">${hp} / ${max} Lebenspunkte</span></div>
        <div class="boss-note">Jede richtige Rechnung schickt das Licht der Edelsteine auf Morvak: 100 Schaden. Seine Schattenblitze prallen an deinem Schild ab.</div>
      </div>
      <div class="fighter boss-side"><div class="boss-sprite">${A.npc('morvak', 96)}</div><div class="fname">Morvak</div><div class="bolt"></div></div>
    </div>`;
  }


  /* ---------- Intro ---------- */
  function introScreen(onDone) {
    setChrome(false);
    const STEPS = [
      { cls: 'i-day', text: 'Im Königreich Eisenwacht leuchtete einst die Sonnenkrone hoch über der Burg. Solange sie strahlte, war das Land hell und friedlich.' },
      { cls: 'i-night', text: 'Doch eines Nachts kam der Schattenfürst Morvak – und mit ihm die Dunkelheit.' },
      { cls: 'i-break', text: 'Er brach die fünf Edelsteine aus der Krone und schleuderte sie in alle Richtungen: in Schmieden und Häfen, in Schluchten und finstere Täler.' },
      { cls: 'i-hero', text: 'Die Edelsteine verbergen sich hinter Zahlenrätseln. Nur wer klug rechnen kann, kann sie zurückholen …' },
      { cls: 'i-title', text: '… und dieser Held bist du!' }
    ];
    const n = show(`<div class="intro"><div class="intro-stage i-day">
        <div class="intro-scene">${A.scene('title')}</div>
        <div class="intro-night"></div>
        <div class="intro-crown"><div class="crown-rays"></div>${A.crown(150)}</div>
        <div class="intro-gems">${C.RUNES.map((r, i) => `<span class="ig ig${i}">${A.gem(i, r.color, true, 30)}</span>`).join('')}</div>
        <div class="intro-villain">${A.npc('morvak', 170)}</div>
        <div class="intro-hero">${A.hero({}, 120, 0)}</div>
        <div class="intro-logo"><h1 class="game-title">Eisenwacht<span>Die gestohlene Sonnenkrone</span></h1></div>
      </div>
      <div class="intro-caption panel-dark"><p id="i-text" aria-live="polite"></p><div class="row"><button class="btn ghost small" id="i-skip">Überspringen</button><button class="btn gold" id="i-next">Weiter</button></div></div></div>`, 'title');
    const stage = $('.intro-stage', n), txt = $('#i-text', n);
    let k = 0, timer = null, typer = null;
    const alive = () => document.body.contains(stage);
    const stop = () => { clearTimeout(timer); clearInterval(typer); AU.hush(); };
    const end = () => { stop(); if (alive()) onDone(); };
    const next = () => { if (!alive()) return stop(); if (k < STEPS.length - 1) { k++; go(); } else end(); };
    function go() {
      stop();
      stage.className = 'intro-stage ' + STEPS.slice(0, k + 1).map(x => x.cls).join(' ');
      const full = STEPS[k].text; let i = 0;
      if (calm()) txt.textContent = full;
      else { txt.textContent = ''; typer = setInterval(() => { i += 2; txt.textContent = full.slice(0, i); if (i >= full.length) clearInterval(typer); }, 28); }
      $('#i-next', n).textContent = k === STEPS.length - 1 ? 'Abenteuer beginnen' : 'Weiter';
      AU.play(['title', 'night', 'night', 'town', 'title'][k]);
      if (k === 1) AU.sfx('shadow'); if (k === 2) AU.sfx('bolt'); if (k === 4) AU.sfx('victory');
      const auto = () => { if (k < STEPS.length - 1) timer = setTimeout(next, 1400); };
      if (!AU.speak('Erzähler', full, ok => { if (ok && alive()) auto(); })) { if (k < STEPS.length - 1) timer = setTimeout(next, 7000); }
    }
    $('#i-next', n).onclick = () => { AU.sfx('page'); next(); };
    $('#i-skip', n).onclick = end;
    go();
    setTimeout(() => { const b = $('#i-next', n); if (b) b.focus(); }, 50);
  }

  function comboBanner(streak) {
    if (calm()) return;
    AU.sfx('combo');
    const b = el(`<div class="combo">Serie ×${streak}!</div>`);
    document.body.appendChild(b);
    document.body.classList.remove('shake-screen'); void document.body.offsetWidth; document.body.classList.add('shake-screen');
    burst(document.body, window.innerWidth / 2 + window.scrollX, 150 + window.scrollY, ['#ffe08a', '#ff9a3a', '#ffffff', '#f0c040'], 26, 160);
    setTimeout(() => b.remove(), 1700);
  }

  /* ---------- Bewegung & Effekte ---------- */
  const calm = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function burst(container, x, y, colors, count, spread) {
    if (calm()) return;
    for (let i = 0; i < count; i++) {
      const p = el(`<i class="px" style="left:${x}px;top:${y}px;background:${colors[i % colors.length]}"></i>`);
      container.appendChild(p);
      const a = Math.random() * Math.PI * 2, d = spread * (.5 + Math.random() * .7);
      p.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - 20}px)`, opacity: 0 }], { duration: 700 + Math.random() * 400, easing: 'steps(8)' }).onfinish = () => p.remove();
    }
  }
  function heroAttack(n) {
    const hero = $('.scene-hero', n), enemy = $('.scene-enemy', n), banner = $('.scene-banner', n);
    if (!hero || !enemy) return;
    const hb = hero.getBoundingClientRect(), eb = enemy.getBoundingClientRect(), bb = banner.getBoundingClientRect();
    const dx = Math.max(40, eb.left - hb.right + 8);
    AU.sfx('swing');
    const finish = () => {
      AU.sfx('hit'); setTimeout(() => AU.sfx('enemyDie'), 120);
      enemy.classList.add('defeated');
      const pop = el(`<i class="dmg" style="left:${eb.left - bb.left + eb.width / 2 - 60}px;top:${eb.top - bb.top - 10}px">${enemy.dataset.crit ? 'Volltreffer!' : 'Treffer!'}</i>`); banner.appendChild(pop); setTimeout(() => pop.remove(), 1100);
      const cx = eb.left - bb.left + eb.width / 2, cy = eb.top - bb.top + eb.height / 2;
      const slash = el(`<i class="slash" style="left:${cx - 40}px;top:${cy - 40}px"></i>`); banner.appendChild(slash); setTimeout(() => slash.remove(), 500);
      burst(banner, cx, cy, ['#ffffff', '#ffe08a', '#c8c8c8', '#ff9a5a'], 16, 70);
    };
    if (calm()) { finish(); return; }
    hero.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${dx * .45}px,-30px)` }, { transform: `translate(${dx}px,0)` }, { transform: `translate(${dx}px,0)` }, { transform: 'translate(0,0)' }],
      { duration: 1000, easing: 'steps(10)' });
    const w = $('.weapon', hero);
    if (w) w.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-60deg)' }, { transform: 'rotate(120deg)' }, { transform: 'rotate(120deg)' }, { transform: 'rotate(0deg)' }], { duration: 600, delay: 250, easing: 'steps(6)' });
    setTimeout(finish, 450);
  }
  function enemyLunge(n) {
    const hero = $('.scene-hero', n), enemy = $('.scene-enemy', n);
    if (!hero || !enemy || calm()) return;
    enemy.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-60px)' }, { transform: 'translateX(0)' }], { duration: 500, easing: 'steps(5)' });
    AU.sfx('wrong');
    setTimeout(() => { AU.sfx('block'); hero.classList.remove('block'); void hero.offsetWidth; hero.classList.add('block'); }, 220);
  }
  function magicBolt(n, reverse) {
    let a = $('.hero-side', n), b = $('.boss-side', n);
    if (!a || !b || calm()) return;
    if (reverse) [a, b] = [b, a];
    AU.sfx(reverse ? 'shadow' : 'bolt');
    const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    const color = reverse ? '#9a40e0' : C.RUNES[Math.floor(Math.random() * 5)].color;
    const bolt = el(`<i class="bolt-fx" style="left:${ra.left + ra.width / 2}px;top:${ra.top + ra.height / 2}px;background:${color};box-shadow:0 0 14px ${color}"></i>`);
    document.body.appendChild(bolt);
    bolt.animate([{ transform: 'translate(0,0) scale(.6)' }, { transform: `translate(${rb.left - ra.left}px,${rb.top - ra.top - 20}px) scale(1.4)` }], { duration: 450, easing: 'steps(9)' }).onfinish = () => {
      bolt.remove();
      burst(document.body, rb.left + rb.width / 2 + window.scrollX, rb.top + rb.height / 2 + window.scrollY, [color, '#ffffff'], 18, 80);
    };
  }
  function flyCoins(fromEl, count) {
    const target = $('#hud-gold'); if (!fromEl || !target || calm()) return;
    const f = fromEl.getBoundingClientRect(), t = target.getBoundingClientRect();
    for (let i = 0; i < count; i++) {
      const c = el(`<i class="coin-fx" style="left:${f.left + f.width / 2 + (Math.random() - .5) * 120}px;top:${f.top + 40}px"></i>`);
      document.body.appendChild(c);
      const dx = t.left - parseFloat(c.style.left), dy = t.top - parseFloat(c.style.top);
      c.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${dx * .3}px,${dy * .3 - 60}px)` }, { transform: `translate(${dx}px,${dy}px)` }], { duration: 800 + i * 90, easing: 'steps(12)' }).onfinish = () => {
        c.remove(); if (i % 2 === 0) AU.sfx('coin'); target.classList.remove('bump'); void target.offsetWidth; target.classList.add('bump');
      };
    }
  }

  function bossHit(n, hp, max) {
    const side = $('.boss-side', n); if (!side) return;
    side.classList.remove('hit'); void side.offsetWidth; side.classList.add('hit');
    $('.hpfill', n).style.width = (hp / max * 100) + '%';
    $('.hptext', n).textContent = `${hp} / ${max} Lebenspunkte`;
    floatGain('−100', side);
  }
  function bossAttack(n) {
    const h = $('.hero-side', n); if (!h) return;
    magicBolt(n, true);
    h.classList.remove('blocked'); void h.offsetWidth; h.classList.add('blocked');
  }

  function finishChapter(i) {
    const ch = C.CHAPTERS[i];
    const res = E.completeChapter(S, i);
    save(); updateHud();
    dialogScreen(ch, ch.outro, () => rewardScreen(i, res), { lastLabel: 'Belohnung ansehen' });
  }

  function rewardScreen(i, res) {
    const ch = C.CHAPTERS[i];
    const items = [];
    if (res.first) {
      items.push(`<li><span class="big-num">+${res.xp}</span> Erfahrungspunkte${ch.boss ? ' <small>(500 Kapitel + 1.000 Endgegner)</small>' : ''}</li>`);
      if (res.gold) items.push(`<li><span class="big-num">+${res.gold}</span> Gold</li>`);
      if (res.rune != null) items.push(`<li class="gem-cutscene"><div class="gem-rise" style="--gc:${C.RUNES[res.rune].color}"><div class="gem-rays"></div>${A.gem(res.rune, C.RUNES[res.rune].color, true, 96)}</div><div class="gem-crown">${A.crown(170, S.runes)}</div><span>Du hast den <b>${C.RUNES[res.rune].name}</b> gefunden! ${S.runes.filter(Boolean).length < 5 ? `Noch ${5 - S.runes.filter(Boolean).length} Edelsteine fehlen.` : 'Die Krone ist wieder vollständig!'}</span></li>`);
      if (res.item) items.push(`<li class="rune-reward">${A.itemIcon(res.item, 64)}<span><b>${E.item(res.item).name}</b> – sie ist bereits angelegt.</span></li>`);
      if (i + 1 < C.CHAPTERS.length) items.push(`<li>Neuer Ort freigeschaltet: <b>${esc(C.CHAPTERS[i + 1].title)}</b></li>`);
    } else items.push('<li>Kapitel erneut gemeistert! Die XP und das Gold für jede gelöste Aufgabe hast du schon bekommen. Den Kapitelbonus gibt es nur beim ersten Mal.</li>');
    const n = show(`<div class="panel parchment reward-panel ${ch.boss ? 'victory' : ''}">
      <div class="rays soft"></div>
      <div class="eyebrow">${ch.boss ? 'Sieg!' : 'Quest erfüllt'}</div>
      <h2>${esc(ch.title)}</h2>
      ${ch.boss ? `<div class="victory-hero">${A.hero(S.equipped, 170, E.rankIndex(S))}</div>` : ''}
      <ul class="reward-list">${items.join('')}</ul>
      <div class="row center">${ch.boss ? '<button class="btn gold" id="b-cert">Abschlussurkunde ansehen</button>' : ''}<button class="btn ${ch.boss ? 'ghost' : 'gold'}" id="b-map">Zur Karte</button></div>
    </div>`, 'map');
    if (res.rune != null && res.first) { AU.sfx('gem'); setTimeout(() => AU.sfx('chest'), 1400); } else AU.sfx('victory');
    if (ch.boss) AU.play('title');
    const after = (f) => () => { if (res.rankUp != null) showRankUp(res.rankUp, f); else f(); };
    $('#b-map', n).onclick = after(mapScreen);
    if (ch.boss) $('#b-cert', n).onclick = after(certificateScreen);
  }

  /* ---------- Aufgaben-Komponente ---------- */
  function hintsFor(task) {
    if (task.type === 'eq') {
      const idx = task.staged ? task.stage : (task.hintLine != null ? task.hintLine : task.lines.findIndex(l => !l.given));
      return task.lines[idx].hints;
    }
    const st = task.stages[task.stage || 0];
    return st.line ? st.line.hints : st.hints;
  }

  function chestSvg(openLocks, total, opened) {
    const locks = Array.from({ length: total }, (_, i) => {
      const x = 60 + i * 50; const o = i < openLocks;
      return `<g transform="translate(${x} 92)"><rect x="-12" y="0" width="24" height="20" rx="3" fill="${o ? '#6a8a3a' : '#8a6a2a'}" stroke="#2a1a0a" stroke-width="2"/><path d="M-7 0 v-6 a7 7 0 0 1 14 0 ${o ? 'v-4' : 'v6'}" stroke="${o ? '#6a8a3a' : '#8a6a2a'}" stroke-width="4" fill="none" ${o ? 'transform="translate(6 -4) rotate(-20)"' : ''}/></g>`;
    }).join('');
    return `<svg class="chest ${opened ? 'open' : ''}" viewBox="0 0 220 150" aria-hidden="true">
      <rect x="20" y="70" width="180" height="70" rx="6" fill="#5a3a1e" stroke="#2a1a0a" stroke-width="3"/>
      <rect x="20" y="70" width="180" height="10" fill="#8a6a2a"/><rect x="20" y="128" width="180" height="8" fill="#8a6a2a"/>
      <g class="chest-glow"><ellipse cx="110" cy="72" rx="70" ry="16" fill="#ffd060" opacity=".75"/><circle cx="90" cy="68" r="7" fill="#ffd060"/><circle cx="110" cy="64" r="8" fill="#ffe08a"/><circle cx="128" cy="69" r="6" fill="#ffd060"/></g>
      <g class="chest-lid"><path d="M20 72 q0 -52 90 -52 q90 0 90 52z" fill="#6a4424" stroke="#2a1a0a" stroke-width="3"/><path d="M20 72 q0 -52 90 -52 q90 0 90 52" fill="none" stroke="#8a6a2a" stroke-width="6" stroke-dasharray="0 40 400"/></g>
      ${locks}</svg>`;
  }

  function mountTask(host, task, opts) {
    window.__currentTask = task;
    task.stage = task.stage || 0;
    task.stageWrong = task.stageWrong || 0;
    task.filled = task.filled || { nums: {}, ops: {} };
    const vals = { nums: Object.assign({}, task.filled.nums), ops: Object.assign({}, task.filled.ops) };
    let selectedOp = null;
    let buildTokens = [];
    let feedback = null;

    const card = el(`<div class="task-card panel parchment" tabindex="-1"></div>`);
    host.innerHTML = ''; host.appendChild(card);

    function render() {
      let body = '';
      const story = task.text ? `<div class="story-text">${esc(task.text)}</div>` : '';
      if (task.type === 'eq') body = renderEq();
      else if (task.type === 'first') body = renderFirst();
      else if (task.type === 'fix') body = renderFix();
      else if (task.type === 'build') body = renderBuild();
      const solved = task.solved;
      card.innerHTML = `
        <div class="task-head"><span class="topic-tag">${esc(C.TOPICS[task.topic] || '')}</span>${task.review ? '<span class="topic-tag review">Wiederholung</span>' : ''}${task.retry ? '<span class="topic-tag review">Neue Aufgabe</span>' : ''}</div>
        <div class="prompt">${esc(currentPrompt())}</div>
        ${story}
        <div class="task-body">${body}</div>
        <div class="feedback-host">${feedback || ''}</div>
        <div class="task-actions">${solved ? '<button class="btn gold" data-act="next">Weiter</button>' : primaryButton()}</div>`;
      wire();
      const firstInput = $$('input.blank:not([disabled])', card).find(i => !i.value) || $('input.blank:not([disabled])', card);
      if (firstInput && !solved && !('ontouchstart' in window)) firstInput.focus();
    }
    function currentPrompt() {
      if (task.type === 'first' && task.stage === 1) return 'Richtig erkannt! Jetzt rechne die ganze Aufgabe aus.';
      if (task.type === 'fix' && task.stage === 1) return 'Gut gefunden! Wie lautet das richtige Ergebnis?';
      if (task.type === 'build' && task.stage === 1) return 'Die Rechnung passt! Jetzt rechne sie aus.';
      return task.prompt || 'Löse die Aufgabe.';
    }
    function primaryButton() {
      if (task.stageWrong >= 3) return '';
      if (task.type === 'first' && task.stage === 0) return '';
      if (task.type === 'fix' && task.stage === 0) return '';
      if (task.type === 'build' && task.stage === 0) return '<button class="btn gold" data-act="check-build">Rechnung prüfen</button>';
      return '<button class="btn gold" data-act="check">Prüfen</button>';
    }

    /* --- Darstellung einzelner Bausteine --- */
    function itemHtml(it, lineIdx) {
      if (it && typeof it === 'object') {
        if ('b' in it) {
          const k = it.b; const locked = task.solved || (task.locked && task.locked[lineIdx]);
          const v = locked ? (task.filled.nums[k] != null ? task.filled.nums[k] : (task.solution ? task.solution.nums[k] : '')) : (vals.nums[k] != null ? vals.nums[k] : '');
          return `<input class="blank ${locked ? 'ok' : ''}" data-b="${k}" data-line="${lineIdx}" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="4" aria-label="Lücke" value="${v}" ${locked || task.stageWrong >= 3 ? 'disabled' : ''}>`;
        }
        const k = it.o; const locked = task.solved || (task.locked && task.locked[lineIdx]);
        const v = locked ? (task.filled.ops[k] || (task.solution ? task.solution.ops[k] : '')) : vals.ops[k];
        return `<button class="opblank ${locked ? 'ok' : ''} ${selectedOp === k ? 'sel' : ''}" data-o="${k}" ${locked ? 'disabled' : ''} aria-label="Rechenzeichen wählen">${v ? SYM[v] : '?'}</button>`;
      }
      return typeof it === 'number' ? `<span class="num">${it}</span>` : `<span class="op">${SYM[it]}</span>`;
    }
    function eqLineHtml(l, i) {
      if (l.given) return `<div class="eq-line given"><span class="lbl">Merke:</span> ${l.left.map(x => itemHtml(x, i)).join(' ')} <span class="op">=</span> ${l.right.map(x => itemHtml(x, i)).join(' ')}</div>`;
      const st = task.locked && task.locked[i] ? 'ok' : (task.wrongLines && task.wrongLines[i] ? 'bad' : '');
      const label = l.label ? `<span class="lbl">${esc(l.label)}</span>` : '';
      const ctx = l.context ? `<div class="eq-context">Rechnung: <b>${esc(l.context)}</b></div>` : '';
      if (l.hidden) return `<div class="eq-line ${st}" data-line="${i}">${label}<span class="lbl">Antwort:</span> ${l.left.map(x => itemHtml(x, i)).join(' ')} <span class="unit">${esc(l.unit || '')}</span></div>`;
      return `${ctx}<div class="eq-line ${st}" data-line="${i}">${label}<span class="eq">${l.left.map(x => itemHtml(x, i)).join(' ')} <span class="op">=</span> ${l.right.map(x => itemHtml(x, i)).join(' ')}</span></div>`;
    }
    function renderEq() {
      const lines = task.staged ? task.lines.slice(0, task.stage + 1) : task.lines;
      const hasOps = task.solution.ops.length > 0 && !task.solved && task.stageWrong < 3;
      let html = '';
      if (task.style === 'chest') {
        const total = task.lines.filter(l => !l.given).length;
        const open = Object.keys(task.locked || {}).length;
        html += `<div class="chest-wrap">${chestSvg(task.solved ? total : open, total, task.solved)}</div>`;
      }
      html += `<div class="eq-lines">${lines.map((l, i) => eqLineHtml(l, i)).join('')}</div>`;
      if (hasOps) html += `<div class="op-palette" aria-label="Rechenzeichen">${MG.OPS.map(o => `<button class="btn op-btn" data-pal="${o}">${SYM[o]}</button>`).join('')}</div><p class="small-hint">Tippe auf ein Fragezeichen und dann auf ein Rechenzeichen.</p>`;
      return html;
    }
    function renderExpr(tokens, clickable, mark) {
      return `<div class="expr">${tokens.map((x, i) => {
        if (i % 2 === 0) return `<span class="num ${mark && (i === mark - 1 || i === mark + 1) ? 'mark' : ''}">${x}</span>`;
        const cls = mark === i ? 'mark' : '';
        return clickable ? `<button class="op-click ${cls}" data-pos="${i}" aria-label="Rechenzeichen ${SYM[x]}">${SYM[x]}</button>` : `<span class="op ${cls}">${SYM[x]}</span>`;
      }).join(' ')}</div>`;
    }
    function renderFirst() {
      if (task.stage === 0) return renderExpr(task.tokens, true);
      return renderExpr(task.tokens, false, task.firstPick) + `<div class="eq-lines">${eqLineHtml(stageLine(), 0)}</div>`;
    }
    function stageLine() { return task.stages[1].line; }
    function renderFix() {
      const rows = task.wrongLines.map((l, i) => {
        const marked = task.stage === 1 && i === task.wrongIndex;
        const tag = task.stage === 0 ? `<button class="fix-row" data-row="${i}">` : `<div class="fix-row ${marked ? 'bad' : ''}">`;
        const end = task.stage === 0 ? '</button>' : '</div>';
        return `${tag}<span class="lbl">Zeile ${i + 1}</span><span class="eq">= ${esc(MG.fmt(l))}</span>${marked ? '<span class="tag-bad">Fehler!</span>' : ''}${end}`;
      }).join('');
      return `<div class="culprit">${esc(task.culprit)} hat so gerechnet:</div>
        <div class="fix-sheet"><div class="fix-problem">${esc(MG.fmt(task.tokens))}</div>${rows}</div>
        ${task.stage === 1 ? `<div class="eq-lines">${eqLineHtml(stageLine(), 0)}</div>` : ''}`;
    }
    function renderBuild() {
      if (task.stage === 1) return `<div class="built">${esc(MG.fmt(task.canonical))}</div><div class="eq-lines">${eqLineHtml(stageLine(), 0)}</div>`;
      const used = buildTokens.filter((x, i) => i % 2 === 0 && typeof x === 'object').map(x => x.tile);
      const tiles = task.tiles.map((n, i) => `<button class="tile num-tile" data-tile="${i}" ${used.includes(i) ? 'disabled' : ''}>${n}</button>`).join('');
      const ops = MG.OPS.map(o => `<button class="tile op-tile" data-optile="${o}">${SYM[o]}</button>`).join('');
      const shown = buildTokens.length ? buildTokens.map(x => typeof x === 'object' ? `<span class="num">${x.n}</span>` : `<span class="op">${SYM[x]}</span>`).join(' ') : '<span class="placeholder">Tippe Zahlen und Rechenzeichen an …</span>';
      return `<div class="build-area"><div class="build-expr">${shown}</div>
        <div class="tiles"><div class="tile-group">${tiles}</div><div class="tile-group">${ops}</div></div>
        <div class="row center"><button class="btn ghost small" data-act="undo">Zurück</button><button class="btn ghost small" data-act="clear">Alles löschen</button></div></div>`;
    }

    /* --- Ereignisse --- */
    function wire() {
      $$('input.blank', card).forEach(inp => {
        inp.addEventListener('input', () => {
          inp.value = inp.value.replace(/[^0-9]/g, '').slice(0, 4);
          vals.nums[inp.dataset.b] = inp.value === '' ? null : parseInt(inp.value, 10);
          inp.classList.remove('bad');
        });
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
      });
      $$('.opblank', card).forEach(b => b.addEventListener('click', () => { selectedOp = +b.dataset.o; render(); }));
      $$('[data-pal]', card).forEach(b => b.addEventListener('click', () => {
        let k = selectedOp;
        if (k == null) { const free = $$('.opblank:not([disabled])', card).map(x => +x.dataset.o).find(x => !vals.ops[x]); k = free != null ? free : +($('.opblank:not([disabled])', card) || { dataset: { o: 0 } }).dataset.o; }
        vals.ops[k] = b.dataset.pal;
        const next = $$('.opblank:not([disabled])', card).map(x => +x.dataset.o).find(x => !vals.ops[x] && x !== k);
        selectedOp = next != null ? next : null;
        render();
      }));
      $$('.op-click', card).forEach(b => b.addEventListener('click', () => pickFirst(+b.dataset.pos)));
      $$('.fix-row[data-row]', card).forEach(b => b.addEventListener('click', () => pickFix(+b.dataset.row)));
      $$('[data-tile]', card).forEach(b => b.addEventListener('click', () => {
        const i = +b.dataset.tile;
        if (buildTokens.length % 2 === 1) { buildTokens.push('+'); }
        buildTokens.push({ n: task.tiles[i], tile: i }); render();
      }));
      $$('[data-optile]', card).forEach(b => b.addEventListener('click', () => {
        if (buildTokens.length % 2 === 1) buildTokens.push(b.dataset.optile);
        else if (buildTokens.length) buildTokens[buildTokens.length - 1] = b.dataset.optile;
        render();
      }));
      const act = a => $(`[data-act="${a}"]`, card);
      if (act('undo')) act('undo').onclick = () => { buildTokens.pop(); render(); };
      if (act('clear')) act('clear').onclick = () => { buildTokens = []; render(); };
      if (act('check')) act('check').onclick = submit;
      if (act('check-build')) act('check-build').onclick = submitBuild;
      if (act('next')) { act('next').onclick = () => opts.onNext(task._res); setTimeout(() => act('next') && act('next').focus(), 30); }
      const retry = $('[data-act="retry"]', card);
      if (retry) retry.onclick = () => { const t = MG.generate(task.gen, task.params, E.genCtx(S)); t.retry = true; opts.onRetry(t); };
    }

    function setFeedback(kind, html) { feedback = `<div class="feedback ${kind}">${html}</div>`; }
    function showHint() {
      const hs = hintsFor(task);
      const lvl = task.stageWrong;
      if (lvl === 1) setFeedback('hint', `<b>Nicht ganz.</b> ${A_hintIcon()} ${esc(hs.h1)}`);
      else if (lvl === 2) setFeedback('hint', `<b>Noch nicht.</b> ${A_hintIcon()} ${esc(hs.h2)}`);
      else setFeedback('explain', `<b>So geht der Lösungsweg:</b><ol>${hs.expl.map(x => `<li>${esc(x)}</li>`).join('')}</ol><p>Versuche jetzt eine ähnliche Aufgabe. Du schaffst das!</p><button class="btn gold" data-act="retry">Neue Aufgabe dieser Art</button>`);
    }
    function A_hintIcon() { return '<span class="hint-icon" aria-hidden="true">✦</span>'; }

    function wrong(category) {
      E.recordWrong(S, task, category, opts.mode);
      task.stageWrong++;
      save();
      showHint();
      if (opts.onWrong) opts.onWrong(); else AU.sfx('wrong');
      render();
      card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
      if (task.stageWrong >= 3) { const r = $('[data-act="retry"]', card); if (r) r.focus(); }
    }
    function stageAdvance(msg) {
      task.stage++; task.stageWrong = 0; save();
      setFeedback('ok', msg); render();
    }
    function solved() {
      if (task.solved) return;
      const res = E.awardCorrect(S, task, opts.mode);
      task._res = res;
      save();
      let msg = `<b>Richtig!</b> <span class="gain">+${res.xp} XP</span> <span class="gain gold-t">+${res.gold} Gold</span>`;
      if (res.bonus) msg += `<div class="streak">Serie! ${res.streak} richtige Antworten in Folge: <span class="gain">+${res.bonus} Bonus-XP</span></div>`;
      if (opts.mode === 'boss') msg += `<div class="streak">Die Edelsteine leuchten auf – Morvak verliert 100 Lebenspunkte!</div>`;
      setFeedback('ok', msg);
      card.classList.add('solved');
      if (task.style === 'chest') AU.sfx('chest');
      if (opts.onSolved) opts.onSolved(res);
      render();
      floatGain(`+${res.xp + (res.bonus || 0)} XP`, card);
      flyCoins(card, Math.min(8, 3 + Math.round(res.gold / 4)));
      if (res.bonus) comboBanner(res.streak);
    }

    function submit() {
      if (task.solved || task.stageWrong >= 3) return;
      if (task.type === 'eq') return submitEq();
      // Stufe mit einer einzelnen Ergebniszeile (first/fix/build Stufe 2)
      const v = vals.nums[0];
      if (v == null || isNaN(v)) { setFeedback('info', 'Trage zuerst eine Zahl ein.'); render(); return; }
      const r = MG.checkLine(stageLine(), v);
      if (r.ok) { task.filled.nums[0] = v; solved(); }
      else { vals.nums[0] = null; wrong(r.category || (task.topic === 'pvs' || task.type === 'first' ? 'calc' : null)); }
    }
    function submitEq() {
      const idxs = [];
      task.lines.forEach((l, i) => {
        if (l.given) return;
        if (task.staged && i !== task.stage) return;
        if (task.locked && task.locked[i]) return;
        idxs.push(i);
      });
      // Vollständigkeit prüfen (zählt nicht als Fehler)
      for (const i of idxs) {
        const { nb, no } = MG.lineBlanks(task.lines[i]);
        if (nb.some(k => vals.nums[k] == null || isNaN(vals.nums[k])) || no.some(k => !vals.ops[k])) {
          setFeedback('info', no.length ? 'Setze zuerst alle Rechenzeichen ein.' : 'Trage zuerst alle Zahlen ein.'); render(); return;
        }
      }
      const nums = task.solution.nums.map((s, k) => (task.filled.nums[k] != null ? task.filled.nums[k] : (vals.nums[k] != null ? vals.nums[k] : null)));
      const ops = task.solution.ops.map((s, k) => task.filled.ops[k] || vals.ops[k] || null);
      const res = MG.checkEqLines(task, idxs, nums, ops);
      task.locked = task.locked || {};
      task.wrongLines = {};
      let firstWrong = null, cat = null;
      for (const i of idxs) {
        const { nb, no } = MG.lineBlanks(task.lines[i]);
        if (res[i].ok) {
          task.locked[i] = true;
          nb.forEach(k => task.filled.nums[k] = nums[k]); no.forEach(k => task.filled.ops[k] = ops[k]);
        } else {
          task.wrongLines[i] = true;
          if (firstWrong == null) { firstWrong = i; cat = res[i].category; }
          nb.forEach(k => { vals.nums[k] = null; });
        }
      }
      if (firstWrong == null) {
        if (task.staged && task.stage < task.lines.length - 1) {
          const s = task.lines[task.stage];
          return stageAdvance(`<b>Richtig!</b> ${esc(MG.fmt(s.left))} = ${task.filled.nums[task.stage]}. Weiter mit dem nächsten Schritt.`);
        }
        return solved();
      }
      task.hintLine = firstWrong;
      const partial = idxs.filter(i => res[i].ok).length;
      wrong(cat || ((task.topic === 'pvs') ? 'calc' : null));
      if (partial) { feedback = feedback.replace('</div>', ` <div class="small-hint">${partial === 1 ? 'Eine Zeile' : partial + ' Zeilen'} stimmt schon – sie ist jetzt grün.</div></div>`); render(); }
    }
    function pickFirst(pos) {
      if (task.solved || task.stageWrong >= 3) return;
      if (task.accept.includes(pos)) {
        task.firstPick = pos;
        const a = task.tokens[pos - 1], b = task.tokens[pos + 1];
        stageAdvance(`<b>Genau!</b> Zuerst kommt ${a} ${SYM[task.tokens[pos]]} ${b}.`);
      } else wrong('firstStep');
    }
    function pickFix(row) {
      if (task.solved || task.stageWrong >= 3) return;
      if (row === task.wrongIndex) stageAdvance(`<b>Erwischt!</b> ${esc(task.stages[0].hints.expl[1] || '')}`);
      else wrong('fixFind');
    }
    function submitBuild() {
      if (task.solved || task.stageWrong >= 3) return;
      const tokens = buildTokens.map(x => typeof x === 'object' ? x.n : x);
      if (tokens.length < 3 || tokens.length % 2 === 0) { setFeedback('info', 'Die Rechnung ist noch nicht vollständig.'); render(); return; }
      const r = MG.checkBuild(task, tokens);
      if (r.ok) { stageAdvance('<b>Die Rechnung passt zur Geschichte!</b>'); return; }
      const why = { numbers: 'Du hast nicht genau die passenden Zahlen benutzt.', value: 'Diese Rechnung passt noch nicht zur Geschichte.', rest: 'Diese Geteiltaufgabe geht nicht ohne Rest auf.', negativ: 'Hier würde etwas unter null herauskommen.', zuGross: 'Das Ergebnis wäre größer als 1.000.' }[r.reason] || '';
      wrong(null);
      feedback = feedback.replace('<b>', `<b>${why}</b> <b>`);
      render();
    }

    // Enter-Taste
    card.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.target.tagName === 'INPUT') return;
      const nx = $('[data-act="next"]', card); if (nx && e.target === nx) return;
      const ck = $('[data-act="check"]', card) || $('[data-act="check-build"]', card);
      if (ck && e.target.tagName !== 'BUTTON') { e.preventDefault(); ck.click(); }
    });

    if (task.stageWrong >= 3) showHint();
    render();
    return { card };
  }

  /* ---------- Charakter ---------- */
  function characterScreen() {
    const rp = E.rankProgress(S);
    const w = S.equipped.weapon ? E.item(S.equipped.weapon) : null;
    const ar = S.equipped.armor ? E.item(S.equipped.armor) : null;
    const done = E.chaptersDone(S);
    const n = show(`<div class="panel parchment char-panel">
      <div class="panel-head"><h2>Charakter</h2></div>
      <div class="char-grid">
        <div class="char-figure">${A.hero(S.equipped, 220, E.rankIndex(S))}</div>
        <div class="char-stats">
          <div class="stat-row"><span>Rang</span><b>${esc(rp.rank.name)}</b></div>
          <div class="stat-row"><span>Erfahrung</span><b>${S.xp} XP</b></div>
          <div class="bar"><div style="width:${rp.pct}%"></div></div><div class="small-hint">${esc(rp.label)}</div>
          <div class="stat-row"><span>Gold</span><b>${S.gold}</b></div>
          <div class="stat-row"><span>Kapitel</span><b>${done} / 8</b></div>
          <div class="stat-row"><span>Längste Serie</span><b>${S.bestStreak}</b></div>
          <div class="stat-row"><span>Angriff</span><b>${10 + (w ? w.power : 0)}</b></div>
          <div class="stat-row"><span>Schutz</span><b>${5 + (ar ? ar.power : 0)}</b></div>
          <h3>Ausrüstung</h3>
          <div class="equip-slot">${w ? A.itemIcon(w.id, 44) : '<span class="empty-slot"></span>'}<div><small>Waffe</small><b>${w ? esc(w.name) : 'Fäuste'}</b></div></div>
          <div class="equip-slot">${ar ? A.itemIcon(ar.id, 44) : '<span class="empty-slot"></span>'}<div><small>Rüstung</small><b>${ar ? esc(ar.name) : 'Sträflingskleidung'}</b></div></div>
          <h3>Edelsteine der Sonnenkrone</h3>
          <div class="rune-row">${C.RUNES.map((r, i) => `<div class="rune-cell ${S.runes[i] ? '' : 'missing'}">${A.rune(i, r.color, S.runes[i], 44)}<small>${S.runes[i] ? r.name : '???'}</small></div>`).join('')}</div>
          <div class="row"><button class="btn gold small" id="b-inv">Zum Inventar</button><button class="btn ghost small" id="b-shop">Zum Händler</button></div>
        </div>
      </div></div>`, 'char');
    $('#b-inv', n).onclick = inventoryScreen;
    $('#b-shop', n).onclick = shopScreen;
  }

  /* ---------- Inventar ---------- */
  function inventoryScreen() {
    const items = S.inventory.map(id => E.item(id)).filter(Boolean);
    const n = show(`<div class="panel parchment">
      <div class="panel-head"><h2>Inventar</h2><p>Gold: <b>${S.gold}</b></p></div>
      ${items.length ? `<div class="item-grid">${items.map(it => {
        const eq = S.equipped[it.slot] === it.id;
        return `<div class="item-card ${eq ? 'equipped' : ''}">${A.itemIcon(it.id, 56)}<div class="item-info"><b>${esc(it.name)}</b><small>${it.slot === 'weapon' ? 'Waffe · Angriff +' : 'Rüstung · Schutz +'}${it.power}</small><p>${esc(it.desc)}</p></div>
          <button class="btn small ${eq ? 'ghost' : 'gold'}" data-${eq ? 'off' : 'on'}="${it.id}">${eq ? 'Ablegen' : 'Ausrüsten'}</button></div>`;
      }).join('')}</div>` : '<p class="empty">Dein Beutel ist noch leer. Beim Händler kannst du dir mit deinem Gold Waffen und Rüstungen kaufen.</p>'}
      <h3>Edelsteine der Sonnenkrone</h3>
      <div class="rune-row">${C.RUNES.map((r, i) => `<div class="rune-cell ${S.runes[i] ? '' : 'missing'}">${A.rune(i, r.color, S.runes[i], 48)}<small>${S.runes[i] ? r.name : 'noch nicht gefunden'}</small></div>`).join('')}</div>
      <div class="row"><button class="btn ghost small" id="b-shop">Zum Händler</button><button class="btn ghost small" id="b-char">Zum Charakter</button></div>
    </div>`, 'inv');
    $$('[data-on]', n).forEach(b => b.onclick = () => { E.equip(S, b.dataset.on); save(); toast(`${E.item(b.dataset.on).name} angelegt.`); inventoryScreen(); });
    $$('[data-off]', n).forEach(b => b.onclick = () => { E.unequip(S, E.item(b.dataset.off).slot); save(); inventoryScreen(); });
    $('#b-shop', n).onclick = shopScreen;
    $('#b-char', n).onclick = characterScreen;
  }

  /* ---------- Händler ---------- */
  function shopScreen() {
    const n = show(`<div class="panel parchment">
      <div class="panel-head merchant-head">${portrait('Mila', 76)}<div><h2>Milas Laden</h2><p>„Willkommen, Abenteurer! Gute Ware für ehrliches Gold.“</p></div><div class="gold-pill">${S.gold} Gold</div></div>
      <div class="item-grid">${C.ITEMS.map(it => {
        const c = E.canBuy(S, it.id); const owned = S.inventory.includes(it.id);
        return `<div class="item-card ${owned ? 'owned' : ''}">${A.itemIcon(it.id, 56)}<div class="item-info"><b>${esc(it.name)}</b><small>${it.slot === 'weapon' ? 'Waffe · Angriff +' : 'Rüstung · Schutz +'}${it.power}${it.rank ? ` · ab ${esc(C.RANKS[it.rank].name)}` : ''}</small><p>${esc(it.desc)}</p></div>
          <div class="buy">${it.price != null ? `<div class="price">${it.price} Gold</div>` : '<div class="price">Belohnung</div>'}
          ${owned ? '<span class="owned-tag">Im Besitz</span>' : `<button class="btn small ${c.ok ? 'gold' : 'ghost'}" data-buy="${it.id}" ${c.ok ? '' : 'disabled'}>Kaufen</button>${c.ok ? '' : `<small class="why">${esc(c.why)}</small>`}`}</div></div>`;
      }).join('')}</div>
      <p class="hint-line">Gold bekommst du für jede gelöste Aufgabe – im Abenteuer und im Training.</p>
    </div>`, 'shop');
    $$('[data-buy]', n).forEach(b => b.onclick = () => {
      const r = E.buy(S, b.dataset.buy);
      if (!r.ok) { toast(r.why, 'bad'); return; }
      save(); updateHud();
      modal(`${A.itemIcon(r.item.id, 80)}<h2>${esc(r.item.name)}</h2><p>„Eine gute Wahl!“ Der Gegenstand liegt jetzt in deinem Inventar.</p>
        <div class="row center"><button class="btn gold" data-close="equip">Sofort ausrüsten</button><button class="btn ghost" data-close="no">Später</button></div>`,
        { onClose: v => { if (v === 'equip') { E.equip(S, r.item.id); save(); toast(`${r.item.name} angelegt.`); } shopScreen(); } });
    });
  }

  /* ---------- Questbuch ---------- */
  function questScreen() {
    const found = S.runes.filter(Boolean).length;
    const n = show(`<div class="panel parchment quest-panel">
      <div class="panel-head"><h2>Questbuch</h2></div>
      <div class="main-quest"><h3>Hauptquest: Die gestohlene Sonnenkrone</h3>
        <div class="quest-crown">${A.crown(110, S.runes)}</div>
        <p>Finde die fünf Edelsteine, die der Schattenfürst Morvak aus der Sonnenkrone gebrochen hat, und besiege ihn im Schattentempel.</p>
        <div class="rune-row">${C.RUNES.map((r, i) => A.rune(i, r.color, S.runes[i], 40)).join('')}</div><p><b>${found} von 5</b> Edelsteinen gefunden.</p></div>
      <ol class="quest-list">${C.CHAPTERS.map((ch, i) => {
        const st = S.chapters[i]; const open = i < S.unlocked;
        const status = st.done ? '<span class="q-done">Erfüllt</span>' : (open ? `<span class="q-open">Aktiv · ${st.slot} von ${ch.plan.length}</span>` : '<span class="q-locked">Verschlossen</span>');
        const reward = ch.reward.rune != null ? `Belohnung: ${C.RUNES[ch.reward.rune].name}` : (ch.boss ? 'Belohnung: Drachenjägerrüstung' : `Belohnung: ${ch.reward.gold} Gold`);
        return `<li class="${st.done ? 'done' : (open ? 'open' : 'locked')}">${open ? portrait(ch.giver, 52) : '<div class="portrait locked" style="width:52px;height:52px"></div>'}<div><b>${esc(ch.title)}</b> <small>– ${esc(ch.giver)}</small><p>${open ? esc(ch.quest) : 'Noch unbekannt …'}</p><small>${esc(ch.topic)} · ${reward}</small></div>${status}${open ? `<button class="btn small ${st.done ? 'ghost' : 'gold'}" data-ch="${i}">${st.done ? 'Wiederholen' : 'Spielen'}</button>` : ''}</li>`;
      }).join('')}</ol>
      ${S.chapters[7].done ? '<div class="row center"><button class="btn gold" id="b-cert">Abschlussurkunde</button></div>' : ''}
    </div>`, 'quest');
    $$('[data-ch]', n).forEach(b => b.onclick = () => openChapter(+b.dataset.ch));
    if ($('#b-cert', n)) $('#b-cert', n).onclick = certificateScreen;
  }

  /* ---------- Training ---------- */
  function trainingScreen() {
    const tw = E.topicWeights(S);
    const n = show(`<div class="panel parchment">
      <div class="panel-head"><h2>Trainingsplatz</h2><p>Hier übst du ohne Zeitdruck, so lange du willst. Für jede Aufgabe gibt es XP und Gold.</p></div>
      <div class="topic-grid">${C.TRAINING.map(t => `<button class="topic-card" data-t="${t.id}"><b>${esc(t.name)}</b><small>${esc(t.desc)}</small></button>`).join('')}
        <button class="topic-card weak" data-t="weak"><b>Schwächen üben</b><small>Aufgaben aus den Bereichen, die dir noch schwerfallen</small></button></div>
      <div class="row center"><button class="btn ghost" id="b-arena">Zur Trainingsarena (mit Zeit)</button></div>
    </div>`, 'train');
    $$('[data-t]', n).forEach(b => b.onclick = () => trainingSession(b.dataset.t, 0));
    $('#b-arena', n).onclick = arenaScreen;
    void tw;
  }
  function trainingSession(topicId, count) {
    let task;
    const ctx = E.genCtx(S);
    if (topicId === 'weak') task = MG.generate('review', { topics: ['mult', 'div', 'pvs', 'missing', 'error', 'word'] }, ctx);
    else { const t = C.TRAINING.find(x => x.id === topicId); const [g, p] = t.pool[Math.floor(Math.random() * t.pool.length)]; task = MG.generate(g, p, ctx); }
    runTraining(topicId, count, task);
  }
  function runTraining(topicId, count, task) {
    const name = topicId === 'weak' ? 'Schwächen üben' : C.TRAINING.find(x => x.id === topicId).name;
    const n = show(`<div class="training-screen">
      <div class="panel-dark training-head"><div><div class="eyebrow">Training</div><h2>${esc(name)}</h2></div><div class="count">In dieser Runde gelöst: <b>${count}</b></div></div>
      <div id="task-host"></div>
      <div class="row center"><button class="btn ghost small" id="b-back">Thema wechseln</button></div></div>`, 'train');
    $('#b-back', n).onclick = trainingScreen;
    mountTask($('#task-host', n), task, {
      mode: 'training',
      onSolved: () => updateHud(),
      onNext: (res) => { const go = () => trainingSession(topicId, count + 1); if (res && res.rankUp != null) showRankUp(res.rankUp, go); else go(); },
      onRetry: (t) => runTraining(topicId, count, t)
    });
  }

  /* ---------- Arena (freiwillig, mit Zeit) ---------- */
  function stopArena() { if (arenaTimer) { clearInterval(arenaTimer); arenaTimer = null; } }
  function arenaScreen() {
    const n = show(`<div class="panel parchment">
      <div class="panel-head"><h2>Trainingsarena</h2><p>Wie viele Aufgaben schaffst du in 60 Sekunden? Die Arena ist freiwillig – im Abenteuer gibt es nie Zeitdruck.</p></div>
      <div class="topic-grid">${C.ARENA.map(a => `<button class="topic-card" data-a="${a.id}"><b>${esc(a.name)}</b><small>Bestleistung: ${(S.arena[a.id] || 0)}</small></button>`).join('')}</div>
    </div>`, 'train');
    $$('[data-a]', n).forEach(b => b.onclick = () => arenaRun(b.dataset.a));
  }
  function arenaRun(id) {
    const def = C.ARENA.find(a => a.id === id);
    let score = 0, left = 60, task = null, busy = false;
    const n = show(`<div class="arena-screen panel-dark">
      <div class="arena-top"><div class="eyebrow">Arena · ${esc(def.name)}</div><div class="timer"><span id="a-time">60</span> s</div><div class="score">Treffer: <b id="a-score">0</b></div></div>
      <div class="arena-task"><div class="expr big" id="a-expr"></div><input id="a-in" class="blank big" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="4" aria-label="Ergebnis"></div>
      <div class="arena-fb" id="a-fb"></div>
      <div class="row center"><button class="btn gold" id="a-ok">Prüfen</button><button class="btn ghost small" id="a-stop">Beenden</button></div></div>`, 'train');
    const inp = $('#a-in', n);
    const next = () => {
      const [g, p] = def.pool[Math.floor(Math.random() * def.pool.length)];
      task = MG.generate(g, p, E.genCtx(S));
      const l = task.lines[0];
      $('#a-expr', n).innerHTML = l.left.map(x => typeof x === 'object' ? (('b' in x) ? '<span class="qm">?</span>' : '?') : `<span class="${typeof x === 'number' ? 'num' : 'op'}">${sym(x)}</span>`).join(' ') + ' <span class="op">=</span> ' + l.right.map(x => typeof x === 'object' ? '<span class="qm">?</span>' : `<span class="num">${x}</span>`).join(' ');
      inp.value = ''; inp.focus();
    };
    const check = () => {
      if (busy || !task || left <= 0) return;
      const v = parseInt(inp.value, 10);
      if (isNaN(v)) return;
      const ok = MG.lineHolds(task.lines[0], [v], []);
      if (ok) { E.awardCorrect(S, task, 'arena'); score++; $('#a-score', n).textContent = score; $('#a-fb', n).innerHTML = '<span class="ok-t">Treffer!</span>'; save(); updateHud(); next(); }
      else {
        E.recordWrong(S, task, null, 'arena'); save();
        busy = true; $('#a-fb', n).innerHTML = `<span class="bad-t">Daneben – richtig ist ${task.solution.nums[0]}.</span>`;
        inp.classList.add('bad'); setTimeout(() => { busy = false; inp.classList.remove('bad'); next(); }, 1300);
      }
    };
    const end = () => {
      stopArena();
      const best = S.arena[id] || 0; const rec = score > best;
      if (rec) S.arena[id] = score; save();
      const m = show(`<div class="panel parchment reward-panel"><div class="eyebrow">Arena beendet</div><h2>${score} Treffer</h2>
        <p>${rec ? 'Neuer Rekord! Die Zuschauer jubeln.' : `Deine Bestleistung: ${best}.`}</p><p>Jeder Treffer bringt 20 XP und 2 Gold.</p>
        <div class="row center"><button class="btn gold" id="b-again">Noch einmal</button><button class="btn ghost" id="b-ar">Andere Disziplin</button></div></div>`, 'train');
      $('#b-again', m).onclick = () => arenaRun(id); $('#b-ar', m).onclick = arenaScreen;
    };
    inp.addEventListener('input', () => { inp.value = inp.value.replace(/[^0-9]/g, ''); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); check(); } });
    $('#a-ok', n).onclick = check;
    $('#a-stop', n).onclick = end;
    next();
    arenaTimer = setInterval(() => { left--; const t = $('#a-time', n); if (t) t.textContent = left; if (left <= 0) end(); }, 1000);
  }

  /* ---------- Elternbereich ---------- */
  function parentsScreen() {
    const st = S.stats;
    const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
    const topics = Object.keys(C.TOPICS).map(k => {
      const t = st.topics[k]; const p = pct(t.first, t.n);
      return `<tr><td>${esc(C.TOPICS[k])}</td><td>${t.n}</td><td>${t.n ? `<div class="mini-bar"><div style="width:${p}%"></div></div> ${p} %` : '–'}</td><td>${t.wrong}</td></tr>`;
    }).join('');
    const rows = Array.from({ length: 10 }, (_, i) => i + 1).map(r => {
      const x = st.rows[r]; const tot = x.n + x.wrong; const p = pct(x.n, tot);
      return `<div class="row-bar"><span>${r}er</span><div class="vbar"><div style="height:${tot ? Math.max(4, p) : 0}%" class="${tot && p < 70 ? 'weak' : ''}"></div></div><small>${tot ? p + ' %' : '–'}</small></div>`;
    }).join('');
    const weak = E.weakRows(S);
    const pe = st.pvsErrors;
    const rp = E.rankProgress(S);
    const n = show(`<div class="panel parchment parents">
      <div class="panel-head"><h2>Elternbereich</h2><p>Lernstatistik für dieses Gerät. Alle Daten bleiben im Browser und werden nirgendwohin gesendet.</p></div>
      <div class="kpi-row">
        <div class="kpi"><b>${st.solved}</b><span>gelöste Aufgaben</span></div>
        <div class="kpi"><b>${st.firstTry}</b><span>beim ersten Versuch richtig (${pct(st.firstTry, st.solved)} %)</span></div>
        <div class="kpi"><b>${E.chaptersDone(S)} / 8</b><span>Kapitel abgeschlossen</span></div>
        <div class="kpi"><b>${esc(rp.rank.name)}</b><span>aktueller Rang</span></div>
        <div class="kpi"><b>${S.xp}</b><span>Erfahrungspunkte</span></div>
      </div>
      <h3>Erfolgsquote nach Themengebiet</h3>
      <p class="small-hint">Anteil der Aufgaben, die beim ersten Versuch richtig gelöst wurden.</p>
      <table class="stat-table"><thead><tr><th>Thema</th><th>Gelöst</th><th>Erster Versuch richtig</th><th>Falsche Antworten</th></tr></thead><tbody>${topics}</tbody></table>
      <h3>Einmaleinsreihen</h3>
      <p class="small-hint">Anteil richtiger Antworten in Aufgaben mit dieser Reihe. Rot markierte Reihen werden im Spiel automatisch häufiger geübt.</p>
      <div class="rows-chart">${rows}</div>
      <p><b>Schwache Reihen:</b> ${weak.length ? weak.map(w => `${w.row}er-Reihe (${w.rate} % richtig)`).join(', ') : 'bisher keine auffälligen Reihen'}</p>
      <h3>Häufige Fehler bei Punkt vor Strich</h3>
      <ul class="err-list">
        <li><b>${pe.leftToRight}×</b> von links nach rechts gerechnet (Punkt vor Strich vergessen)</li>
        <li><b>${pe.firstStep}×</b> den falschen ersten Rechenschritt gewählt</li>
        <li><b>${pe.calc}×</b> Rechenfehler in Punkt-vor-Strich-Aufgaben</li>
        <li><b>${pe.fixFind}×</b> beim Fehlerdetektiv die falsche Zeile gewählt</li>
      </ul>
      <h3>Weitere Angaben</h3>
      <ul class="err-list"><li>Abgegebene Antworten insgesamt: <b>${st.answers}</b>, davon falsch: <b>${st.wrong}</b></li><li>Längste Serie richtiger Antworten: <b>${S.bestStreak}</b></li><li>Im Training gelöst: <b>${S.training.solved}</b></li><li>Arena-Bestleistungen: ${C.ARENA.map(a => `${esc(a.name)} ${S.arena[a.id] || 0}`).join(' · ')}</li></ul>
      <details class="about"><summary>So funktioniert das Spiel</summary>
        <p>Alle Aufgaben werden bei jedem Spielen neu erzeugt und vor der Anzeige automatisch geprüft: Zahlen und Zwischenergebnisse bleiben zwischen 0 und 1.000, Divisionen gehen immer ohne Rest auf, es gibt keine negativen Zahlen, Brüche oder Klammern.</p>
        <p>Bei einer falschen Antwort gibt es zuerst einen Hinweis auf die Rechenregel, dann eine konkrete Hilfe für den ersten Schritt. Nach dem dritten Fehler wird der Lösungsweg erklärt und eine vergleichbare neue Aufgabe gestellt. Falsche Antworten kosten keine Erfahrungspunkte.</p>
        <p>XP: 100 beim ersten, 75 beim zweiten, 50 bei weiteren Versuchen; 150 Bonus für 5 und 300 für 10 richtige Antworten in Folge (jeweils beim ersten Versuch); 500 je Kapitel, 1.000 für den Endgegner. Eine gelöste Aufgabe bringt nur einmal XP.</p>
      </details>
      <div class="row"><button class="btn danger small" id="b-reset">Spielstand zurücksetzen</button></div>
    </div>`, 'parents');
    $('#b-reset', n).onclick = () => confirmModal('Spielstand zurücksetzen?', 'Fortschritt, Ausrüstung und Statistik werden gelöscht. Das lässt sich nicht rückgängig machen.', 'Ja, alles löschen', () => {
      try { localStorage.removeItem(KEY); } catch (e) { }
      S = null; titleScreen();
    });
  }

  /* ---------- Urkunde ---------- */
  function certificateScreen() {
    const d = new Date().toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
    const n = show(`<div class="cert-wrap">
      <div class="certificate">
        <div class="cert-border">
          <div class="cert-seal">${A.crown(120)}</div>
          <div class="eyebrow">Urkunde</div>
          <h1>Drachenjäger</h1>
          <p>Hiermit wird feierlich bestätigt, dass</p>
          <div class="cert-name"><input id="cert-name" placeholder="Name eintragen" value="${esc(S.heroName || '')}" maxlength="40" aria-label="Name für die Urkunde"></div>
          <p>alle fünf Edelsteine der Sonnenkrone gefunden, den Schattenfürsten Morvak im Schattentempel besiegt und dabei das Einmaleins, das Teilen und die Regel „Punkt vor Strich“ gemeistert hat.</p>
          <div class="cert-runes">${C.RUNES.map((r, i) => A.rune(i, r.color, true, 40)).join('')}</div>
          <div class="cert-foot"><div><span>${d}</span><small>Datum</small></div><div><span class="sig">Elra</span><small>Hofzauberin von Eisenwacht</small></div></div>
          <p class="cert-stats">${S.stats.solved} Aufgaben gelöst · ${S.xp} Erfahrungspunkte</p>
        </div>
      </div>
      <div class="row center no-print"><button class="btn gold" id="b-print">Urkunde drucken</button><button class="btn ghost" id="b-map">Zur Karte</button></div></div>`, 'quest');
    $('#cert-name', n).addEventListener('input', e => { S.heroName = e.target.value; save(); });
    $('#b-print', n).onclick = () => window.print();
    $('#b-map', n).onclick = mapScreen;
  }

  /* ---------- Start ---------- */
  function init() {
    $$('#nav button').forEach(b => b.addEventListener('click', () => {
      if (!S) return;
      ({ map: mapScreen, char: characterScreen, inv: inventoryScreen, quest: questScreen, shop: shopScreen, train: trainingScreen, parents: parentsScreen })[b.dataset.view]();
    }));
    $('#hud-home').addEventListener('click', () => { if (S) mapScreen(); });
    $('#hud-sound').addEventListener('click', soundModal);
    const unlock = () => AU.unlock();
    document.addEventListener('pointerdown', unlock, true); document.addEventListener('keydown', unlock, true);
    updateSoundIcon();
    titleScreen();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  // Für automatische Tests
  window.__game = { get state() { return S; }, mapScreen, openChapter, playChapter, shopScreen, trainingScreen, parentsScreen, characterScreen, inventoryScreen, questScreen, certificateScreen, arenaScreen };
})();
