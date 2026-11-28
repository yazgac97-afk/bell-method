# 11.0: folding / unfolding (viewport change) must not restart exercises or lose input.
import asyncio, json, sys, os
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'www', 'index.html')
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from shots11 import SEED
fails = []
def check(c, m): print(('PASS ' if c else 'FAIL ') + m); (None if c else fails.append(m))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 360, 'height': 800})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.evaluate("(d) => { localStorage.clear(); localStorage.setItem('bell-method-v1', JSON.stringify(d)); }", SEED); await pg.reload(); await pg.wait_for_timeout(800)
        # Bayes practice: typed answer survives fold/unfold, same question, no extra log
        await pg.goto(URL + '#/bayes/practice'); await pg.wait_for_timeout(500)
        q0 = await pg.evaluate("() => document.querySelector('main').innerText.split('\\n').find(l => l.includes('%') && l.length > 40) || ''")
        await pg.fill('.est-in', '37')
        n0 = await pg.evaluate("() => (JSON.parse(localStorage.getItem('bell-method-v1')).bayes || {log: []}).log.length")
        for w, h in ((820, 1000), (360, 800), (1440, 900), (600, 900)):
            await pg.set_viewport_size({'width': w, 'height': h}); await pg.wait_for_timeout(250)
        v = await pg.input_value('.est-in')
        q1 = await pg.evaluate("() => document.querySelector('main').innerText.split('\\n').find(l => l.includes('%') && l.length > 40) || ''")
        n1 = await pg.evaluate("() => (JSON.parse(localStorage.getItem('bell-method-v1')).bayes || {log: []}).log.length")
        check(v == '37', 'unsent answer kept across 4 viewport changes')
        check(q0 == q1 and q0 != '', 'same question after fold/unfold (exercise not restarted)')
        check(n0 == n1, 'no scoring event created by layout change')
        # Studio session text survives
        await pg.goto(URL + '#/journal'); await pg.wait_for_timeout(400)
        await pg.fill('textarea', 'Taslak metin')
        await pg.set_viewport_size({'width': 820, 'height': 1000}); await pg.wait_for_timeout(300)
        check(await pg.input_value('textarea') == 'Taslak metin', 'journal draft kept when unfolding')
        # language switch keeps input
        await pg.evaluate("() => { const s = JSON.parse(localStorage.getItem('bell-method-v1')); }")
        await pg.click('.sg-lang'); await pg.wait_for_timeout(300)
        check(await pg.input_value('textarea') == 'Taslak metin', 'language switch keeps input')
        # horizontal overflow at narrow width on key routes
        await pg.set_viewport_size({'width': 320, 'height': 720})
        for r in ['', 'gym', 'settings', 'okuma', 'bayes', 'calib/stats', 'lab/cases', 'videos']:
            await pg.goto(URL + '#/' + r); await pg.wait_for_timeout(400)
            ov = await pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
            check(ov <= 1, f'no horizontal overflow at 320px on #/{r} ({ov}px)')
        check(not errs, 'no page errors ' + str(errs[:2]))
        await b.close()
    print('FAILS:', len(fails))
asyncio.run(main())
