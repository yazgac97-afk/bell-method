"""11.2 Observation Lab end-to-end: session flow, automatic answer review, show-me-where, automatic next,
fold/unfold and remount persistence, language switch, batch review and mistake notebook. Prints FAILS: n."""
import asyncio, json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools'))
from shots11 import SEED, URL
from playwright.async_api import async_playwright
fails = 0
def ok(c, m):
    global fails
    print(('PASS ' if c else 'FAIL ') + m)
    if not c: fails += 1
SS = "()=>JSON.parse(sessionStorage.getItem('obs-session-v1')||'null')"
ST = "()=>JSON.parse(localStorage.getItem('bell-method-v1'))"
async def answer_all(pg):
    ex0 = None
    for _ in range(15):
        s = await pg.evaluate(SS)
        if not s or s['phase'] != 'answer': return
        if ex0 is None: ex0 = s['ex']
        if s['ex'] != ex0: return
        if await pg.locator('.obs-choice').count(): await pg.locator('.obs-choice').first.click()
        elif await pg.locator('.obs-num input').count(): await pg.locator('.obs-num input').fill('2')
        await pg.locator('.obs-panel .btn.primary').last.click(); await pg.wait_for_timeout(150)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 390, 'height': 860})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        seed = json.loads(json.dumps(SEED)); seed['settings']['lang'] = 'en'
        seed['obs'] = {'settings': {'autoDelay': 5, 'observe': 120}}
        await pg.goto(URL); await pg.evaluate("(d)=>{localStorage.clear();sessionStorage.clear();localStorage.setItem('bell-method-v1',JSON.stringify(d));}", seed); await pg.reload(); await pg.wait_for_timeout(600)
        await pg.goto(URL + '#/obs'); await pg.wait_for_timeout(700)
        ok(await pg.locator('.obs-tile').count() == 10, 'hub lists 4 scene and 6 table types')
        await pg.locator('.obs-tile').nth(0).locator('.chip').nth(0).click(); await pg.wait_for_timeout(800)
        s1 = await pg.evaluate(SS)
        ok(s1['phase'] == 'observe' and s1['obsEnd'], 'observation phase with a running clock')
        # zoom, then fold/unfold
        box = await pg.locator('.ins-box').bounding_box()
        await pg.mouse.move(box['x'] + 100, box['y'] + 80); await pg.mouse.wheel(0, -400); await pg.wait_for_timeout(200)
        t1 = await pg.locator('.ins-stage').get_attribute('style')
        await pg.set_viewport_size({'width': 820, 'height': 1000}); await pg.wait_for_timeout(500)
        s2 = await pg.evaluate(SS)
        ok(s2['phase'] == 'observe' and s2['obsEnd'] == s1['obsEnd'] and s2['ex'] == s1['ex'], 'unfolding keeps the exercise and the timer')
        z2 = await pg.locator('.ins-pct option[hidden]').inner_text()
        ok(z2 not in ('41%', '23%'), f'zoom kept after resize ({z2})')
        await pg.set_viewport_size({'width': 390, 'height': 860}); await pg.wait_for_timeout(400)
        # remount: leave and come back
        await pg.goto(URL + '#/today'); await pg.wait_for_timeout(300); await pg.goto(URL + '#/obs/run'); await pg.wait_for_timeout(500)
        s3 = await pg.evaluate(SS)
        ok(s3['phase'] == 'observe' and s3['obsEnd'] == s1['obsEnd'], 'leaving and returning keeps the session')
        await pg.locator('.obs-panel .btn.primary').click(); await pg.wait_for_timeout(300)
        ok((await pg.evaluate(SS))['phase'] == 'answer', 'ready → questions')
        ok(await pg.locator('.obs-hidden').count() == 1, 'picture hidden while answering from memory')
        if await pg.locator('.obs-choice').count():
            await pg.locator('.obs-choice').nth(1).click()
        else:
            await pg.locator('.obs-num input').fill('4')
        before = (await pg.evaluate(SS))['answers']
        await pg.set_viewport_size({'width': 820, 'height': 1000}); await pg.wait_for_timeout(300)
        ok((await pg.evaluate(SS))['answers'] == before, 'selected answer kept when unfolding')
        await answer_all(pg); await pg.wait_for_timeout(400)
        ok((await pg.evaluate(SS))['phase'] == 'solution', 'answer review opens automatically after the last question')
        n = await pg.locator('.obs-sol-list > li').count()
        ok(n >= 3 and await pg.locator('.obs-sol-a').count() == n, f'every question shown with your answer and the correct one ({n})')
        ok(await pg.locator('.obs-hl').count() > 0, 'evidence highlighted on the picture')
        st = await pg.evaluate(ST)
        ok(len(st['obs']['history']) == 1, 'result recorded')
        await pg.get_by_role('button', name='Show me where').first.click(); await pg.wait_for_timeout(700)
        ok((await pg.evaluate(SS))['focusQ'] is not None, 'show me where focuses one question')
        ok(await pg.locator('.obs-hl.focus').count() > 0, 'focused evidence highlighted')
        # auto continue (paused by the click above) → press Next
        ex0 = (await pg.evaluate(SS))['ex']
        await pg.locator('.obs-next .btn.primary').click(); await pg.wait_for_timeout(700)
        ex1 = (await pg.evaluate(SS))['ex']
        ok(ex1['seed'] != ex0['seed'], 'next exercise is a new, unseen seed')
        # automatic progression
        await pg.locator('.obs-panel .btn.primary').last.click() if (await pg.evaluate(SS))['phase'] == 'observe' else None
        await pg.wait_for_timeout(300)
        await answer_all(pg); await pg.wait_for_timeout(300)
        exA = (await pg.evaluate(SS))['ex']
        await pg.wait_for_timeout(6500)
        exB = (await pg.evaluate(SS))['ex']
        ok(exB['seed'] != exA['seed'], 'continues automatically after the configured delay')
        # language switch mid-exercise
        before = await pg.evaluate(SS)
        await pg.evaluate("()=>{const s=JSON.parse(localStorage.getItem('bell-method-v1'));s.obs.settings.lang='tr';localStorage.setItem('bell-method-v1',JSON.stringify(s));}")
        await pg.goto(URL + '#/obs'); await pg.wait_for_timeout(200); await pg.reload(); await pg.wait_for_timeout(600); await pg.goto(URL + '#/obs/run'); await pg.wait_for_timeout(600)
        after = await pg.evaluate(SS)
        ok(after['ex'] == before['ex'] and after.get('obsEnd') == before.get('obsEnd'), 'switching the training language keeps the exercise and timer')
        # batch review mode
        await pg.evaluate("()=>{const s=JSON.parse(localStorage.getItem('bell-method-v1'));s.obs.settings.cont='batch';s.obs.settings.lang='en';localStorage.setItem('bell-method-v1',JSON.stringify(s));sessionStorage.clear();}")
        await pg.reload(); await pg.wait_for_timeout(500); await pg.goto(URL + '#/obs'); await pg.wait_for_timeout(500)
        await pg.locator('.obs-tile').nth(6).locator('.chip').nth(1).click(); await pg.wait_for_timeout(600)
        await answer_all(pg); await pg.wait_for_timeout(500)
        s = await pg.evaluate(SS)
        ok(len(s['log']) == 1 and s['phase'] in ('start', 'observe', 'answer'), 'batch mode stores the result and moves straight on')
        await pg.get_by_role('button', name='End session').click(); await pg.wait_for_timeout(600)
        ok('obs/review' in pg.url and await pg.locator('.obs-sol-list > li').count() >= 3, 'end-of-session review shows the full answers')
        await pg.goto(URL + '#/obs/mistakes'); await pg.wait_for_timeout(600)
        ok(await pg.locator('.obs-mlist > li').count() >= 1, 'mistake notebook lists wrong answers')
        await pg.goto(URL + '#/obs/stats'); await pg.wait_for_timeout(600)
        ok(await pg.locator('.obs-bars').count() >= 4, 'analytics tables render')
        ok(not errs, f'no page errors {errs[:2]}')
        await b.close()
    print(f'FAILS: {fails}')
asyncio.run(main())
