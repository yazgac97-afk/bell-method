# 11.0 feature-preservation sweep: every game, artwork, case, topic, book module and legacy route
# opens without a page error and renders content. Offline.
import asyncio, json, sys, os, re
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'www', 'index.html')
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from shots11 import SEED, pages
src = lambda f: open(os.path.join(ROOT, 'src', f), encoding='utf-8').read()
games = re.findall(r"\{ id: '([a-z0-9-]+)', cat:", src('screens/Gym.jsx'))
cases = re.findall(r"\{ id: '(c\d\d)', theme:", src('lab.js'))
topics = re.findall(r"^\s*\['([a-z_-]+)', '", src('okuma.js'), re.M)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1280, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.evaluate("(d) => { localStorage.clear(); localStorage.setItem('bell-method-v1', JSON.stringify(d)); }", SEED); await pg.reload(); await pg.wait_for_timeout(600)
        works = await pg.evaluate("() => null")
        routes = [k for _, _, k, _ in pages()] + ['help', 'logs/open', 'okuma/browse/all', 'okuma/study/all/all', 'okuma/test/all/all', 'okuma/case/all/all', 'videos/ab/' + '/'.join([]), 'week', 'day/1', 'review', 'bakis', 'sor', '6mx', 'ekman']
        routes += ['gym/' + g for g in games] + ['lab/case/' + c for c in cases] + ['okuma/t/' + t for t in topics]
        bad = []
        for r in routes:
            n0 = len(errs)
            await pg.goto(URL + '#/' + r); await pg.wait_for_timeout(250)
            txt = (await pg.evaluate("() => (document.querySelector('main') || document.body).innerText")).strip()
            if len(errs) > n0 or len(txt) < 20: bad.append((r, errs[n0:][:1], len(txt)))
        # Art studio: open every work
        keys = await pg.evaluate("() => [...document.querySelectorAll('a,button')].length")
        await pg.goto(URL + '#/studio'); await pg.wait_for_timeout(300)
        nworks = await pg.locator('.st-card').count()
        for i in range(nworks):
            await pg.goto(URL + '#/studio'); await pg.wait_for_timeout(200)
            n0 = len(errs); await pg.locator('.st-thumb').nth(i).click(); await pg.wait_for_timeout(300)
            if len(errs) > n0 or await pg.locator('.st-ws').count() != 1: bad.append(('studio work %d' % i, errs[n0:][:1], 0))
        print(f'games {len(games)} · cases {len(cases)} · topics {len(topics)} · artworks {nworks} · routes {len(routes)}')
        for x in bad: print('FAIL', x)
        print('FAILS:', len(bad))
        await b.close()
asyncio.run(main())
