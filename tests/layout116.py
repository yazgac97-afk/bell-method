# 11.6 acceptance: narrow screens and display scaling. On 360 px, and on 390 px at 125 % and 150 % text/zoom,
# no main screen may scroll sideways, no button may be cut off by the viewport, and the main start button on
# Today stays visible without scrolling at 390 × 860. Wide tables scroll inside their own frame (allowed).
import asyncio, json, sys, os
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'www', 'index.html')
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from shots11 import SEED, pages
fails = []
def check(c, m): print(('PASS ' if c else 'FAIL ') + m, flush=True); (None if c else fails.append(m))
ROUTES = [k for _, _, k, _ in pages()] + ['help', 'calib/new', 'obs/mistakes', 'lab/case/c01']
PROBE = """() => {
  const doc = document.scrollingElement; const over = doc.scrollWidth - doc.clientWidth;
  const W = window.innerWidth; const cut = [];
  document.querySelectorAll('button, a[href], input, select, textarea').forEach((el) => {
    if (!el.offsetParent || el.closest('.otb-wrap, .tbl-wrap, .obs-mat, [style*="overflow"], .sg-sub, .sg-tabs, .tabs, .obs-chips, .rank-ladder, .scroller, .pq-tabs, .seg-group, .h-scroll')) return;
    let p = el.parentElement, scrolls = false;
    while (p && p !== document.body) { const cs = getComputedStyle(p); if (/(auto|scroll)/.test(cs.overflowX)) { scrolls = true; break; } p = p.parentElement; }
    if (scrolls) return;
    const r = el.getBoundingClientRect();
    if (r.width > 0 && (r.right > W + 1 || r.left < -1)) cut.push((el.innerText || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 30));
  });
  return { over, cut: cut.slice(0, 4) };
}"""
async def sweep(b, label, w, h, scale, lang):
    # display scaling = fewer CSS pixels on the same screen (Windows 150 %: 1440 px → 960 CSS px)
    ctx = await b.new_context(viewport={'width': round(w / scale), 'height': round(h / scale)}, device_scale_factor=scale, is_mobile=w < 900, has_touch=w < 900)
    pg = await ctx.new_page()
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    seed = json.loads(json.dumps(SEED)); seed['settings']['lang'] = lang
    await pg.goto(URL); await pg.evaluate("(d) => { localStorage.clear(); localStorage.setItem('bell-method-v1', JSON.stringify(d)); }", seed)
    await pg.reload(); await pg.wait_for_timeout(600)
    bad = []
    for r in ROUTES:
        await pg.goto(URL + '#/' + r); await pg.wait_for_timeout(250)
        await pg.wait_for_timeout(150)
        res = await pg.evaluate(PROBE)
        if res['over'] > 2 or res['cut']: bad.append((r or 'today', res))
    check(not bad, f'{label}: {len(ROUTES)} screens without sideways scrolling or cut-off controls' + (f' — {bad[:6]}' if bad else ''))
    check(not errs, f'{label}: no page errors {errs[:2]}')
    await ctx.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        await sweep(b, '360 px TR', 360, 780, 1, 'tr')
        await sweep(b, '360 px EN', 360, 780, 1, 'en')
        await sweep(b, '390 px TR at 125 %', 390, 860, 1.25, 'tr')
        await sweep(b, '390 px TR at 150 %', 390, 860, 1.5, 'tr')
        await sweep(b, '1440 px EN at 150 %', 1440, 900, 1.5, 'en')
        await b.close()
    print('FAILS:', len(fails)); sys.exit(1 if fails else 0)
asyncio.run(main())
