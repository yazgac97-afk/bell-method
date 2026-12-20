# 11.7 flexible plan: 5–60 minutes, never over the time chosen, priorities from what is due, items start
# the right activity, and the Bell programme day is not changed by the plan.
import asyncio, json, sys, os, re
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'www', 'index.html')
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from shots11 import SEED
fails = []
def check(c, m): print(('PASS ' if c else 'FAIL ') + m, flush=True); (None if c else fails.append(m))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 390, 'height': 860}, is_mobile=True, has_touch=True)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        seed = json.loads(json.dumps(SEED)); seed['settings']['lang'] = 'tr'
        seed['predictions'] = [{'id': 'p1', 'kind': 'binary', 'text': 'Toplantı zamanında başlar', 'outcomeDef': '10:05 herkes odada', 'p': 40, 'made': '2026-11-15T09:00:00Z', 'resolveBy': '2026-11-18'}]
        await pg.goto(URL); await pg.evaluate("(d) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('bell-method-v1', JSON.stringify(d)); }", seed)
        await pg.reload(); await pg.wait_for_timeout(700)
        days0 = await pg.evaluate("() => JSON.stringify(JSON.parse(localStorage.getItem('bell-method-v1')).days || {})")
        main = await pg.locator('.td-main').bounding_box()
        check(main['y'] + main['height'] <= 860, 'the main start button is still visible without scrolling')
        for m in [5, 10, 20, 30, 45, 60]:
            await pg.locator('.td-plan .chip').filter(has_text=re.compile(rf'^{m} dk$')).click(); await pg.wait_for_timeout(200)
            mins = await pg.evaluate("() => [...document.querySelectorAll('.td-plan-list small')].map((x) => parseInt(x.textContent))")
            check(sum(mins) <= m and len(mins) >= 1, f'{m} dk: {len(mins)} items, {sum(mins)} min ≤ {m}')
            await pg.locator('.td-plan .chip').filter(has_text=re.compile(rf'^{m} dk$')).click(); await pg.wait_for_timeout(100)
        await pg.locator('.td-plan .chip').filter(has_text=re.compile(r'^20 dk$')).click(); await pg.wait_for_timeout(200)
        first = (await pg.locator('.td-plan-list li').first.inner_text()).strip()
        check('tahmini sonuçlandır' in first, f'what is due comes first: “{first.splitlines()[0]}”')
        await pg.locator('.td-plan-list li button:has-text("Emir defteri")').click(); await pg.wait_for_timeout(500)
        s = await pg.evaluate("() => JSON.parse(sessionStorage.getItem('obs-session-v1'))")
        check(s and s['cfg'].get('minutes') == 5 and '#/obs/run' in pg.url, 'a plan item starts its activity (5-minute order book)')
        await pg.evaluate("() => { sessionStorage.clear(); location.hash = '#/'; }"); await pg.wait_for_timeout(600)
        check('başlatıldı' in (await pg.locator('.td-plan-list li:has-text("Emir defteri")').inner_text()), 'the started item is marked')
        days1 = await pg.evaluate("() => JSON.stringify(JSON.parse(localStorage.getItem('bell-method-v1')).days || {})")
        check(days0 == days1, 'the Bell programme days are unchanged by the plan')
        check(not errs, f'no page errors {errs[:2]}')
        await b.close()
    print('FAILS:', len(fails)); sys.exit(1 if fails else 0)
asyncio.run(main())
