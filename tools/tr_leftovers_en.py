"""Find Turkish interface text left on screen in English mode (11.0 QA). Visits every documented
route in EN and lists visible strings / attributes containing Turkish letters, grouped by count.
Book content (cards, case briefs) is Turkish by design, so the output needs a human pass."""
import asyncio, json, os, re, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shots11 import SEED, pages, URL, ROOT
async def main():
    found = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1440, 'height': 900})
        seed = json.loads(json.dumps(SEED)); seed['settings']['lang'] = 'en'
        await pg.goto(URL); await pg.evaluate("(d) => { localStorage.clear(); localStorage.setItem('bell-method-v1', JSON.stringify(d)); }", seed); await pg.reload(); await pg.wait_for_timeout(600)
        for r in [k for _, _, k, _ in pages()] + ['help', 'lab/case/c01', 'calib/new']:
            await pg.goto(URL + '#/' + r); await pg.wait_for_timeout(400)
            items = await pg.evaluate("""() => { const out = new Set(); const w = document.createTreeWalker(document.querySelector('main') || document.body, NodeFilter.SHOW_TEXT);
              while (w.nextNode()) { const n = w.currentNode; const t = n.textContent.trim(); if (t.length < 2) continue; const el = n.parentElement; if (!el || el.closest('script,style,.katex,textarea')) continue; out.add(t); }
              document.querySelectorAll('main [placeholder], main [aria-label], main [title]').forEach((e) => ['placeholder','aria-label','title'].forEach((a) => { const v = e.getAttribute(a); if (v) out.add('@' + a + ': ' + v); }));
              return [...out]; }""")
            for t in items:
                if re.search('[çğıöşüÇĞİÖŞÜ]', t): found.setdefault(t, []).append(r or 'home')
        await b.close()
    json.dump(found, open(os.path.join(ROOT, 'tools', 'tr_leftovers_en.json'), 'w'), indent=1, ensure_ascii=False)
    for t, rs in sorted(found.items(), key=lambda x: (x[1][0], -len(x[1]))): print(f'{rs[0]:22} {len(rs):2} {t[:110]!r}')
    print('total', len(found))
asyncio.run(main())
