# 11.6 mistake notebook suggestion: text from the records, numbers open their records, the button starts the drill.
import asyncio, json, sys, os
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'www', 'index.html')
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from shots11 import SEED
fails = []
def check(c, m): print(('PASS ' if c else 'FAIL ') + m); (None if c else fails.append(m))
TPL = 'orderbook.cell.num.ask+asz'
def rec(i, per): return {'id': f'table:orderbook:recall:3:{1002 + i}', 't': 1.8e12 + i * 1000, 'd': '2026-12-19', 'fam': 'table', 'kind': 'orderbook', 'mode': 'recall', 'level': 3, 'att': 'first', 'score': 0.5, 'n': len(per), 'ok': sum(p['ok'] for p in per), 'per': per}
def q(ok, **k): return {'qid': 'q0', 'fam': 'cell', 'type': 'num', 'ok': ok, 'tpl': TPL, 'state': 'answered', **k}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 390, 'height': 860}, is_mobile=True, has_touch=True)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        seed = json.loads(json.dumps(SEED)); seed['settings']['lang'] = 'tr'
        hist = [rec(i, [q(True)] * 4) for i in range(4)] + [rec(9, [q(False, conf='adjacent-row')] * 3 + [q(False, conf='same-row'), q(False, state='unknown')])]
        seed['obs'] = {'seed': 3000, 'history': hist, 'mistakes': [], 'settings': {'level': 3}}
        await pg.goto(URL); await pg.evaluate("(d) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('bell-method-v1', JSON.stringify(d)); }", seed)
        await pg.goto(URL + '#/obs/mistakes'); await pg.reload(); await pg.wait_for_timeout(700)
        txt = (await pg.locator('.obs-advice p').inner_text()).strip()
        check(txt == 'Son 20 yeni soruda 5 hata yaptın (1 tanesi cevapsız). 3 tanesinde komşu satırdaki değeri yazdın.', f'suggestion text “{txt}”')
        await pg.locator('.adv-n').nth(2).click(); await pg.wait_for_timeout(200)
        check(await pg.locator('.obs-basis li').count() == 3, 'tapping 3 lists the three records it rests on')
        await pg.locator('.adv-n').nth(1).click(); await pg.wait_for_timeout(200)
        check(await pg.locator('.obs-basis li.bad').count() == 5, 'tapping 5 lists the five mistakes')
        await pg.click('.obs-advice .btn.primary'); await pg.wait_for_timeout(600)
        s = await pg.evaluate("() => JSON.parse(sessionStorage.getItem('obs-session-v1'))")
        check(s and s['cfg']['drill']['tpl'] == TPL and s['cfg']['minutes'] == 3 and '#/obs/run' in pg.url, 'the button starts a 3-minute same-skill drill')
        check(not errs, f'no page errors {errs[:2]}')
        await b.close()
    print('FAILS:', len(fails)); sys.exit(1 if fails else 0)
asyncio.run(main())
