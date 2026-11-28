"""Collect untranslated English UI strings while visiting routes in Turkish (QA)."""
import asyncio, json, sys, os
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'www', 'index.html')
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from shots11 import SEED, pages
EXTRA = ['help', 'okuma/study/all/all', 'okuma/test/all/all', 'okuma/case/all/all', 'day/1/1', 'drill/painting/1/1', 'drill/people/1/2', 'drill/predict/1/3', 'drill/review/1/4', 'gym/schulte', 'gym/nback', 'lab/case/1', 'bakis/sinav', 'field/new', 'logs/open', 'videos/ab']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1400, 'height': 900})
        await pg.goto(URL); await pg.evaluate("(d) => { localStorage.clear(); localStorage.setItem('bell-method-v1', JSON.stringify(d)); }", SEED); await pg.reload(); await pg.wait_for_timeout(900)
        for (_, _, k, _) in pages():
            await pg.goto(URL + '#/' + k); await pg.wait_for_timeout(350)
        for k in EXTRA:
            await pg.goto(URL + '#/' + k); await pg.wait_for_timeout(350)
        await pg.keyboard.press('i'); await pg.wait_for_timeout(300)
        miss = await pg.evaluate("() => [...(window.__i18nMisses || [])]")
        await b.close()
    miss = sorted(set(m for m in miss if any(c.isalpha() for c in m)))
    json.dump(miss, open(os.path.join(ROOT, 'tools', 'i18n_misses.json'), 'w'), ensure_ascii=False, indent=0)
    print(len(miss))
asyncio.run(main())
