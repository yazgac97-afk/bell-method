# 11.6 acceptance: 20 consecutive Observation Lab exercises must not pile up event listeners, timers or
# media elements. Listeners and timers are counted by wrapping the browser APIs before the app loads.
import asyncio, json, sys, os
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'www', 'index.html')
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from shots11 import SEED
fails = []
def check(c, m): print(('PASS ' if c else 'FAIL ') + m, flush=True); (None if c else fails.append(m))
COUNT = """(() => {
  const live = new Map(); window.__live = live;
  const key = (t, type) => (t === window ? 'window' : t === document ? 'document' : 'node') + ':' + type;
  const add = EventTarget.prototype.addEventListener, rem = EventTarget.prototype.removeEventListener;
  const reg = new WeakMap();
  EventTarget.prototype.addEventListener = function (type, fn, opt) {
    if (this === window || this === document) { const cap = !!(opt && (opt === true || opt.capture)); let m = reg.get(this); if (!m) reg.set(this, (m = new Set())); const id = type + '|' + cap; const k = [fn, id]; if (![...m].some((x) => x[0] === fn && x[1] === id)) { m.add(k); live.set(key(this, type), (live.get(key(this, type)) || 0) + 1); } }
    return add.call(this, type, fn, opt);
  };
  EventTarget.prototype.removeEventListener = function (type, fn, opt) {
    if (this === window || this === document) { const cap = !!(opt && (opt === true || opt.capture)); const m = reg.get(this); const id = type + '|' + cap; if (m) for (const x of m) if (x[0] === fn && x[1] === id) { m.delete(x); live.set(key(this, type), live.get(key(this, type)) - 1); } }
    return rem.call(this, type, fn, opt);
  };
  const iv = new Set(); window.__iv = iv;
  const si = window.setInterval, ci = window.clearInterval;
  window.setInterval = function (...a) { const id = si.apply(this, a); iv.add(id); return id; };
  window.clearInterval = function (id) { iv.delete(id); return ci.call(this, id); };
})();"""
SNAP = "() => ({ listeners: [...window.__live.values()].reduce((a, b) => a + b, 0), byType: Object.fromEntries([...window.__live].filter(([k, v]) => v > 0)), intervals: window.__iv.size, media: document.querySelectorAll('video, audio').length })"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1280, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script(COUNT)
        seed = json.loads(json.dumps(SEED)); seed['settings']['lang'] = 'en'
        seed['obs'] = {'seed': 5000, 'settings': {'level': 3, 'tables': ['orderbook', 'fx'], 'tableModes': ['recall'], 'distract': 'off', 'cont': 'manual', 'adaptive': False}}
        await pg.goto(URL); await pg.evaluate("(d) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('bell-method-v1', JSON.stringify(d)); }", seed)
        await pg.reload(); await pg.wait_for_timeout(600)
        await pg.evaluate("() => { location.hash = '#/obs'; }"); await pg.wait_for_timeout(400)
        await pg.locator('.obs-go').first.click(); await pg.wait_for_timeout(400)
        snaps = []
        for i in range(21):
            await pg.wait_for_selector('.obs-panel'); await pg.wait_for_timeout(150)
            ready = pg.locator('button:has-text("questions")')
            if await ready.count(): await ready.first.click(); await pg.wait_for_timeout(150)
            for _ in range(12):
                if await pg.locator('.obs-sol').count(): break
                if await pg.locator('.obs-num input').count(): await pg.fill('.obs-num input', '1'); await pg.keyboard.press('Enter')
                elif await pg.locator('.obs-choice').count(): await pg.keyboard.press('1'); await pg.keyboard.press('Enter')
                else: await pg.locator('.obs-panel .btn.primary').first.click()
                await pg.wait_for_timeout(330)
            if i in (1, 20): snaps.append(await pg.evaluate(SNAP))
            await pg.locator('.obs-next .btn.primary').click(); await pg.wait_for_timeout(250)
        a, z = snaps
        n = len((await pg.evaluate("() => JSON.parse(localStorage.getItem('bell-method-v1')).obs.history")))
        check(n >= 20, f'{n} exercises recorded in a row')
        check(z['listeners'] <= a['listeners'], f'window/document listeners after exercise 2: {a["listeners"]}, after 21: {z["listeners"]}')
        check(z['intervals'] <= a['intervals'], f'running intervals after exercise 2: {a["intervals"]}, after 21: {z["intervals"]}')
        check(z['media'] <= a['media'], f'media elements after exercise 2: {a["media"]}, after 21: {z["media"]}')
        if z['listeners'] > a['listeners']: print('  grew:', {k: v for k, v in z['byType'].items() if v != a['byType'].get(k)})
        check(not errs, f'no page errors {errs[:2]}')
        await b.close()
    print('FAILS:', len(fails)); sys.exit(1 if fails else 0)
asyncio.run(main())
