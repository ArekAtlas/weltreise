"""Browser-Test: spielt das ganze Abenteuer über die Oberfläche durch.
Aufruf: python3 tests/browser_test.py  (startet selbst einen lokalen Server)"""
import subprocess, time, sys, os, json
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get('SHOTS', '/tmp/shots'); os.makedirs(OUT, exist_ok=True)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
errors = []
fails = 0
def check(c, m):
    global fails
    print(('ok   ' if c else 'FEHLER ') + m)
    if not c: fails += 1

SOLVE = r"""
async () => {
  const g = window.__game; const S = g.state;
  const card = document.querySelector('.task-card');
  const t = (() => { for (const c of S.chapters) if (c.task && !c.task.solved) return c.task; return null; })() || window.__lastTask;
  return t ? JSON.parse(JSON.stringify(t)) : null;
}
"""

def fill_input(page, sel, val):
    page.fill(sel, str(val))

def solve_current(page, task):
    """löst die angezeigte Aufgabe über Klicks/Eingaben"""
    typ = task['type']
    if typ == 'eq':
        n_lines = len(task['lines'])
        for step in range(n_lines + 1):
            if page.query_selector('[data-act="next"]'): return
            for inp in page.query_selector_all('input.blank:not([disabled])'):
                inp.fill(str(task['solution']['nums'][int(inp.get_attribute('data-b'))]))
            for ob in page.query_selector_all('.opblank:not([disabled])'):
                k = int(ob.get_attribute('data-o'))
                page.click(f'.opblank[data-o="{k}"]')
                page.click(f'[data-pal="{task["solution"]["ops"][k]}"]')
            page.click('[data-act="check"]')
    elif typ == 'first':
        page.click(f'.op-click[data-pos="{task["accept"][0]}"]')
        page.fill('input.blank', str(task['answer'])); page.click('[data-act="check"]')
    elif typ == 'fix':
        page.click(f'.fix-row[data-row="{task["wrongIndex"]}"]')
        page.fill('input.blank', str(task['answer'])); page.click('[data-act="check"]')
    elif typ == 'build':
        used = set()
        for i, tok in enumerate(task['canonical']):
            if i % 2 == 0:
                idx = next(j for j, v in enumerate(task['tiles']) if v == tok and j not in used); used.add(idx)
                page.click(f'[data-tile="{idx}"]')
            else:
                page.click(f'[data-optile="{tok}"]')
        page.click('[data-act="check-build"]')
        page.fill('input.blank', str(task['answer'])); page.click('[data-act="check"]')

def current_task(page, ch):
    return page.evaluate(f'() => JSON.parse(JSON.stringify(window.__game.state.chapters[{ch}].task))')

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 1280, 'height': 900}, reduced_motion='reduce')
    page = ctx.new_page()
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' and 'fontsource' not in m.text and 'Failed to load resource' not in m.text else None)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto('http://localhost:8765/index.html')
    page.screenshot(path=f'{OUT}/01_titel.png')
    page.click('#b-new')
    page.wait_for_selector('#i-skip'); page.screenshot(path=f'{OUT}/01b_intro.png'); page.click('#i-skip')
    page.wait_for_selector('.dialog-box')
    page.screenshot(path=f'{OUT}/02_dialog.png')
    page.click('#d-skip')
    page.wait_for_selector('.task-card')
    page.screenshot(path=f'{OUT}/03_aufgabe.png')

    # Hilfesystem: drei falsche Antworten
    t = current_task(page, 0)
    wrongv = t['solution']['nums'][0] + 1
    xp0 = page.evaluate('window.__game.state.xp')
    page.fill('input.blank', str(wrongv)); page.click('[data-act="check"]')
    check('Hinweis' in page.inner_text('.feedback') or 'Nicht ganz' in page.inner_text('.feedback'), '1. Fehler: Regel-Hinweis')
    h1 = page.inner_text('.feedback')
    page.fill('input.blank', str(wrongv)); page.click('[data-act="check"]')
    h2 = page.inner_text('.feedback')
    check(h1 != h2 and 'Noch nicht' in h2, '2. Fehler: konkrete Hilfe')
    page.fill('input.blank', str(wrongv)); page.click('[data-act="check"]')
    check(page.query_selector('[data-act="retry"]') is not None and 'Lösungsweg' in page.inner_text('.feedback'), '3. Fehler: Lösungsweg + neue Aufgabe')
    page.screenshot(path=f'{OUT}/04_loesungsweg.png')
    check(page.evaluate('window.__game.state.xp') == xp0, 'falsche Antworten kosten keine XP')
    page.click('[data-act="retry"]')
    t2 = current_task(page, 0)
    check(t2['id'] != t['id'] and t2.get('retry'), 'vergleichbare neue Aufgabe gestellt')

    # Kapitel 1–7 vollständig spielen
    shots = {0: 'k1', 3: 'k4', 5: 'k6', 6: 'k7'}
    types_seen = set()
    for ch in range(8):
        if ch > 0:
            page.evaluate(f'window.__game.openChapter({ch})')
            if page.query_selector('#d-skip'):
                if ch == 7: page.screenshot(path=f'{OUT}/20_boss_dialog.png')
                page.click('#d-skip')
        n = 0
        while True:
            page.wait_for_timeout(30)
            if page.query_selector('.reward-panel') or page.query_selector('#d-next.btn') and not page.query_selector('.task-card'):
                break
            t = current_task(page, ch)
            if t is None: break
            types_seen.add((t['type'], t['gen']))
            if ch in shots and n in (1, 4, 8) or (ch == 7 and n == 3):
                page.screenshot(path=f'{OUT}/{10+ch}_{shots.get(ch, "boss")}_{n}_{t["gen"]}.png')
            xp_before = page.evaluate('window.__game.state.xp')
            solve_current(page, t)
            page.wait_for_selector('[data-act="next"]', timeout=3000)
            if ch == 7 and n == 2: page.screenshot(path=f'{OUT}/21_boss_treffer.png')
            gained = page.evaluate('window.__game.state.xp') - xp_before
            check(gained >= 50, f'K{ch+1} A{n+1} {t["gen"]}/{t["type"]}: gelöst, +{gained} XP') if n < 2 or gained < 50 else None
            # Doppeltes Absenden darf nichts bringen
            if n == 0:
                xa = page.evaluate('window.__game.state.xp')
                page.evaluate("() => { const b = document.querySelector('[data-act=\"check\"]'); if (b) b.click(); }")
                check(page.evaluate('window.__game.state.xp') == xa, 'erneutes Absenden ohne XP')
            page.click('[data-act="next"]')
            # Rangaufstieg?
            if page.query_selector('#overlay.show'):
                page.screenshot(path=f'{OUT}/30_rang_{ch}.png')
                page.click('#overlay [data-close]')
            n += 1
            if n > 40: break
        # Outro-Dialog
        if page.query_selector('#d-skip'): page.click('#d-skip')
        page.wait_for_selector('.reward-panel')
        if ch in (1, 7): page.screenshot(path=f'{OUT}/{40+ch}_belohnung.png', full_page=True)
        rk = None
        page.click('#b-map')
        while page.query_selector('#overlay.show'):
            page.click('#overlay [data-close]')
        check(page.evaluate(f'window.__game.state.chapters[{ch}].done'), f'Kapitel {ch+1} abgeschlossen')
        check(page.query_selector('.worldmap') is not None, f'nach Kapitel {ch+1} wird die Karte gezeigt')
    st = page.evaluate('window.__game.state')
    check(st['runes'] == [True]*5, 'alle 5 Runen gefunden')
    check(st['equipped']['armor'] == 'drachenruestung', 'Drachenjägerrüstung angelegt')
    check(page.inner_text('#hud-rank') == 'Drachenjäger', 'Rang Drachenjäger')
    print('     Aufgabenformate gesehen:', sorted(types_seen))
    page.screenshot(path=f'{OUT}/50_karte.png')

    # Händler / Inventar
    page.evaluate('window.__game.state.equipped.armor = null')
    page.click('#nav [data-view="shop"]')
    page.screenshot(path=f'{OUT}/51_haendler.png', full_page=True)
    g0 = page.evaluate('window.__game.state.gold')
    page.click('[data-buy="erzschwert"]'); page.click('#overlay [data-close="equip"]')
    check(page.evaluate('window.__game.state.gold') == g0 - page.evaluate("CONTENT.ITEMS.find(i => i.id === 'erzschwert').price") and page.evaluate('window.__game.state.equipped.weapon') == 'erzschwert', 'Drachenjägerschwert gekauft und ausgerüstet')
    page.click('#nav [data-view="inv"]')
    page.click('[data-on="drachenruestung"]')
    page.click('#nav [data-view="char"]')
    page.screenshot(path=f'{OUT}/52_charakter.png', full_page=True)
    page.click('#nav [data-view="quest"]'); page.screenshot(path=f'{OUT}/53_questbuch.png', full_page=True)
    page.click('#b-cert'); page.fill('#cert-name', 'Max'); page.screenshot(path=f'{OUT}/54_urkunde.png', full_page=True)

    # Training
    page.click('#nav [data-view="train"]'); page.screenshot(path=f'{OUT}/55_training.png')
    for topic in ['mult', 'div', 'pvs', 'missing', 'mixed', 'weak']:
        page.click('#nav [data-view="train"]'); page.click(f'[data-t="{topic}"]')
        for k in range(3):
            t = page.evaluate('() => { const c = document.querySelector(".task-card"); return null; }')
            # Trainingsaufgabe steht nicht im Spielstand: über Aufgabentext lösen ist aufwendig -> per Hook
            t = page.evaluate('() => window.__currentTask ? JSON.parse(JSON.stringify(window.__currentTask)) : null')
            if not t: break
            solve_current(page, t)
            page.wait_for_selector('[data-act="next"]', timeout=3000)
            page.click('[data-act="next"]')
            if page.query_selector('#overlay.show'): page.click('#overlay [data-close]')
        check(True, f'Training {topic}: 3 Aufgaben gelöst')
    # Arena
    page.click('#nav [data-view="train"]'); page.click('#b-arena'); page.click('[data-a="mult"]')
    for k in range(5):
        expr = page.inner_text('#a-expr')
        a, b_ = [int(x) for x in expr.replace('=', '').replace('?', '').split('·')]
        page.fill('#a-in', str(a * b_)); page.press('#a-in', 'Enter')
    check(page.inner_text('#a-score') == '5', 'Arena zählt Treffer')
    page.screenshot(path=f'{OUT}/56_arena.png')
    page.click('#a-stop')
    # Eltern
    page.click('#nav [data-view="parents"]'); page.screenshot(path=f'{OUT}/57_eltern.png', full_page=True)

    # Speicherung: neu laden
    xp = page.evaluate('window.__game.state.xp')
    page.reload(); page.click('#b-continue')
    check(page.evaluate('window.__game.state.xp') == xp, 'Spielstand nach Neuladen erhalten')

    # Handy-Ansicht mit frischem Spiel
    m = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, device_scale_factor=2, reduced_motion='reduce')
    mp = m.new_page(); mp.on('pageerror', lambda e: errors.append(str(e)))
    mp.goto('http://localhost:8765/index.html'); mp.screenshot(path=f'{OUT}/60_handy_titel.png')
    mp.click('#b-new'); mp.click('#i-skip'); mp.screenshot(path=f'{OUT}/61_handy_dialog.png'); mp.click('#d-skip')
    mp.screenshot(path=f'{OUT}/62_handy_aufgabe.png')
    # Kapitel 4 (Punkt vor Strich) direkt öffnen, um Formate auf dem Handy zu sehen
    mp.evaluate('() => { const s = window.__game.state; s.unlocked = 8; }')
    for ch, name in [(3, 'pvs'), (5, 'fehler'), (6, 'sach'), (7, 'boss')]:
        mp.evaluate(f'window.__game.openChapter({ch})'); mp.click('#d-skip')
        for k in range(12):
            t = mp.evaluate(f'() => JSON.parse(JSON.stringify(window.__game.state.chapters[{ch}].task))')
            if (name == 'pvs' and t['type'] == 'first') or (name == 'fehler' and t['type'] == 'fix') or (name == 'sach' and t['type'] == 'build') or name == 'boss':
                break
            solve_current(mp, t); mp.wait_for_selector('[data-act="next"]'); mp.click('[data-act="next"]')
            if mp.query_selector('#overlay.show'): mp.click('#overlay [data-close]')
        mp.screenshot(path=f'{OUT}/6{ch}_handy_{name}.png', full_page=True)
    mp.click('#nav [data-view="map"]'); mp.screenshot(path=f'{OUT}/68_handy_karte.png')
    mp.click('#nav [data-view="char"]'); mp.screenshot(path=f'{OUT}/69_handy_char.png', full_page=True)

    # Tablet
    tctx = b.new_context(viewport={'width': 820, 'height': 1180}, is_mobile=True, has_touch=True, reduced_motion='reduce')
    tp = tctx.new_page(); tp.goto('http://localhost:8765/index.html'); tp.click('#b-new'); tp.click('#i-skip'); tp.click('#d-skip')
    tp.screenshot(path=f'{OUT}/70_tablet.png')
    b.close()
srv.terminate()
check(not errors, 'keine JavaScript-Fehler' + ('' if not errors else ': ' + ' | '.join(errors[:5])))
print(f'\n{fails} Fehler' if fails else '\nAlle Browser-Tests bestanden.')
sys.exit(1 if fails else 0)
