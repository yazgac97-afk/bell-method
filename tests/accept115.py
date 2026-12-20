# 11.5 acceptance: the order-book reference flow, keyboard only.
# Today → "Emir defteri · 5 dk" → wrong answer 1.200 → review marks 98,30/600 and the 98,25/1.200 row →
# "Aynı beceriyi çalış" (3 new questions, same skill) → back → "İlk soruyu incele" (exact same table) →
# attempts recorded as first / transfer / replay. Runs on a phone (390×860, folded ↔ unfolded 820×1000)
# and on a desktop window (1440×900). Offline; nothing leaves the page.
import asyncio, json, sys, os
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'www', 'index.html')
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from shots11 import SEED
fails = []
def check(c, m): print(('PASS ' if c else 'FAIL ') + m); (None if c else fails.append(m))
st = lambda pg: pg.evaluate("() => JSON.parse(localStorage.getItem('bell-method-v1'))")
sess = lambda pg: pg.evaluate("() => JSON.parse(sessionStorage.getItem('obs-session-v1'))")
EXPECT = 'Doğru cevap 600 lot. 1.200 lot bir üst satırdaki 98,25 fiyatına aitti.'

async def tab_to(pg, text, limit=120):
    """Press Tab until the focused element's text contains `text`; return True when found."""
    for _ in range(limit):
        await pg.keyboard.press('Tab')
        got = await pg.evaluate("() => { const a = document.activeElement; if (!a || a === document.body || !a.matches('button, a, input, select, textarea, [tabindex]')) return ''; return (a.innerText || a.value || '').trim(); }")
        if text in got: return True
    return False

async def cells(pg):
    return await pg.evaluate("() => Object.fromEntries([...document.querySelectorAll('.otb td[data-cell]')].map(td => [td.dataset.cell, td.innerText.trim()]))")

async def observe_then_answer(pg):
    await pg.wait_for_selector('.obs-panel')
    await pg.wait_for_timeout(250)
    ok = await tab_to(pg, 'Hazırım')
    await pg.keyboard.press('Enter'); await pg.wait_for_timeout(250)
    return ok

async def flow(pg, label, fold):
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    seed = json.loads(json.dumps(SEED)); seed['settings']['lang'] = 'tr'
    seed['obs'] = {'seed': 1001, 'settings': {'level': 3, 'adaptive': True, 'tables': ['orderbook'], 'tableModes': ['recall'], 'distract': 'off'}}
    await pg.goto(URL); await pg.evaluate("(d) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('bell-method-v1', JSON.stringify(d)); }", seed)
    await pg.goto(URL + '#/'); await pg.reload(); await pg.wait_for_timeout(800)
    vh = pg.viewport_size['height']
    main = await pg.locator('.td-main').bounding_box()
    check(main is not None and main['y'] + main['height'] <= vh, f'{label}: the main start button is visible without scrolling ({main and round(main["y"] + main["height"])} ≤ {vh})')
    check(await pg.locator('.btn.primary:visible').count() == 1, f'{label}: Today has exactly one primary button on screen')
    found = await tab_to(pg, 'Emir defteri · 5 dk')
    check(found, f'{label}: Tab reaches the quick session "Emir defteri · 5 dk"')
    await pg.keyboard.press('Enter'); await pg.wait_for_timeout(500)
    s0 = await sess(pg)
    check(s0 and s0['ex']['kind'] == 'orderbook' and s0['ex']['seed'] == 1002 and s0['cfg'].get('minutes') == 5, f'{label}: a 5-minute order-book session started (seed {s0 and s0["ex"]["seed"]})')
    original = await cells(pg)
    check(original.get('3:ask') == '98,30' and original.get('3:asz') == '600' and original.get('2:ask') == '98,25' and original.get('2:asz') == '1.200', f'{label}: the reference table is on screen in Turkish number format')
    if fold:
        await pg.set_viewport_size({'width': 820, 'height': 1000}); await pg.wait_for_timeout(300)
        s1 = await sess(pg)
        check(s1['phase'] == 'observe' and s1['obsStart'] == s0['obsStart'], f'{label}: unfolding keeps the observation and its clock')
        await pg.set_viewport_size({'width': 390, 'height': 860}); await pg.wait_for_timeout(300)
    check(await observe_then_answer(pg), f'{label}: Tab reaches "Hazırım — sorular"')
    qtext = (await pg.locator('.obs-q').first.inner_text()).strip()
    check(qtext == '98,30 fiyatında kaç lot satışta bekliyordu?', f'{label}: first question “{qtext}”')
    inp = pg.locator('.obs-num input')
    check(await pg.evaluate("() => document.activeElement && document.activeElement.matches('.obs-num input')"), f'{label}: the answer box has focus')
    await pg.keyboard.type('1.200'); await pg.wait_for_timeout(150)
    s2 = await sess(pg)
    check(s2['qi'] == 0, f'{label}: typing does not submit by itself')
    await pg.keyboard.press('Enter'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(450)
    s3 = await sess(pg)
    check(s3['qi'] == 1, f'{label}: Enter submits once — a quick second Enter is ignored (now on question {s3["qi"] + 1})')
    # the remaining three questions: one typed answer, one "Bilmiyorum", one skipped
    await pg.keyboard.type('600'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(450)
    check(await tab_to(pg, 'Bilmiyorum', 30), f'{label}: Tab reaches "Bilmiyorum"')
    await pg.keyboard.press('Enter'); await pg.wait_for_timeout(450)
    check(await tab_to(pg, 'Bitir', 30), f'{label}: Tab reaches "Bitir ve cevapları göster"')
    await pg.keyboard.press('Enter'); await pg.wait_for_timeout(500)
    s4 = await sess(pg)
    check(s4['phase'] == 'solution', f'{label}: the review opens')
    check(await pg.locator('.obs-sol-list li .coach-btn').count() == 4, f'{label}: every reviewed question has an AI coach button')
    expl = (await pg.evaluate("() => { const e = document.querySelector('.obs-sol-list li .obs-sol-e').cloneNode(true); e.querySelectorAll('.obs-local').forEach((x) => x.remove()); return e.textContent; }")).strip()
    check(await pg.locator('.obs-sol-list li').first.locator('.obs-local').count() == 1, f'{label}: without an API key the explanation is labelled “Yerel açıklama”')
    check(expl == EXPECT, f'{label}: explanation “{expl}”')
    marks = await pg.evaluate("() => Object.fromEntries([...document.querySelectorAll('.otb td[class*=hl-]')].map(td => [td.dataset.cell, [...td.classList].find(c => c.startsWith('hl-'))]))")
    check(marks.get('3:ask') == 'hl-miss' and marks.get('3:asz') == 'hl-miss', f'{label}: 98,30 and 600 are marked together as the answer {marks}')
    check(marks.get('2:ask') == 'hl-near' and marks.get('2:asz') == 'hl-near', f'{label}: 98,25 / 1.200 one row up get the thin mark')
    al = await pg.locator('.otb td[data-cell="2:asz"]').get_attribute('aria-label')
    check(al and 'senin cevabın buradaydı' in al, f'{label}: the thin mark is announced to screen readers ({al})')
    rec = (await st(pg))['obs']['history'][-1]
    states = {p['qid']: p['state'] for p in rec['per']}
    check(rec['att'] == 'first' and list(states.values()).count('unknown') == 1 and list(states.values()).count('skipped') == 1, f'{label}: first attempt recorded with answer states {list(states.values())}')
    # same skill: three new questions
    check(await tab_to(pg, 'Aynı beceriyi çalış'), f'{label}: Tab reaches "Aynı beceriyi çalış"')
    await pg.keyboard.press('Enter'); await pg.wait_for_timeout(500)
    tpl = None
    for i in range(3):
        sd = await sess(pg)
        if i == 0: tpl = sd['cfg']['drill']['tpl']
        check(sd['ex']['seed'] != 1002 and sd['ex'].get('only') == tpl, f'{label}: drill {i + 1}/3 is a new table (seed {sd["ex"]["seed"]}) with the same skill')
        if fold and i == 1:
            await pg.set_viewport_size({'width': 820, 'height': 1000}); await pg.wait_for_timeout(300)
            check((await sess(pg))['ex']['seed'] == sd['ex']['seed'], f'{label}: unfolding mid-drill keeps the exercise')
        await observe_then_answer(pg)
        await pg.keyboard.type('1'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(450)
        if i < 2:
            check(await tab_to(pg, 'Sıradaki', 40), f'{label}: Tab reaches the next drill exercise')
            await pg.keyboard.press('Enter'); await pg.wait_for_timeout(450)
        else:
            await pg.keyboard.press('Tab')
    if fold: await pg.set_viewport_size({'width': 390, 'height': 860}); await pg.wait_for_timeout(200)
    check(await tab_to(pg, 'Sıradaki', 150), f'{label}: Tab reaches "Sıradaki" after the third drill')
    await pg.keyboard.press('Enter'); await pg.wait_for_timeout(450)
    sm = await sess(pg)
    check(sm['phase'] == 'summary' and len(sm['results']) == 3 and all(r['att'] == 'transfer' for r in sm['results']), f'{label}: drill summary after 3 new questions')
    check(await tab_to(pg, 'Oturuma dön', 30), f'{label}: Tab reaches "Oturuma dön"')
    await pg.keyboard.press('Enter'); await pg.wait_for_timeout(450)
    sb = await sess(pg)
    check(sb['phase'] == 'solution' and sb['ex']['seed'] == 1002, f'{label}: back on the first review')
    # exact replay of the first table
    check(await tab_to(pg, 'İlk soruyu incele'), f'{label}: Tab reaches "İlk soruyu incele"')
    await pg.keyboard.press('Enter'); await pg.wait_for_timeout(500)
    again = await cells(pg)
    check(again == original, f'{label}: the replay shows exactly the original table')
    await observe_then_answer(pg)
    check((await pg.locator('.obs-q').first.inner_text()).strip() == qtext, f'{label}: the replay asks the same question')
    await pg.keyboard.type('600'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(450)
    hist = (await st(pg))['obs']['history']
    atts = [h['att'] for h in hist[-5:]]
    check(atts == ['first', 'transfer', 'transfer', 'transfer', 'replay'], f'{label}: attempts recorded separately {atts}')
    check(hist[-1]['ok'] == 1, f'{label}: the replay answer 600 is correct')
    lv = (await st(pg))['obs']['settings']['level']
    check(lv == 2, f'{label}: only the first attempt moved the level (3 → {lv})')
    check(not errs, f'{label}: no page errors {errs[:2]}')

async def palette(pg):
    seed = json.loads(json.dumps(SEED)); seed['settings']['lang'] = 'tr'
    await pg.goto(URL); await pg.evaluate("(d) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('bell-method-v1', JSON.stringify(d)); }", seed)
    await pg.goto(URL + '#/'); await pg.reload(); await pg.wait_for_timeout(700)
    for typed, want in [('emir defteri 5 dk', 'Emir defteri · 5 dk'), ('yanlislarim', 'Yanlışlarım'), ('yeni tahmin', 'Yeni tahmin')]:
        await pg.keyboard.press('Control+k'); await pg.wait_for_timeout(250)
        await pg.keyboard.type(typed); await pg.wait_for_timeout(200)
        first = (await pg.locator('.pal-item').first.inner_text()).strip()
        check(want in first, f'palette: “{typed}” → first result “{first.splitlines()[0]}”')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(150)
    await pg.keyboard.press('Control+k'); await pg.wait_for_timeout(250)
    await pg.keyboard.type('emir defteri 5 dk'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(600)
    s0 = await sess(pg)
    check(s0 and s0['cfg'].get('minutes') == 5 and s0['ex']['kind'] == 'orderbook' and '#/obs/run' in pg.url, 'palette: Enter starts the 5-minute order-book session offline')

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ph = await b.new_page(viewport={'width': 390, 'height': 860}, has_touch=True, is_mobile=True)
        await flow(ph, 'phone', True)
        pc = await b.new_page(viewport={'width': 1440, 'height': 900})
        await flow(pc, 'windows', False)
        await palette(pc)
        await b.close()
    print('FAILS:', len(fails))
    sys.exit(1 if fails else 0)
asyncio.run(main())
