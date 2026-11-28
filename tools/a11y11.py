"""Accessibility audit (11.0): runs axe-core (dev dependency, never shipped) on every documented
route in dark and light themes and writes tools/a11y-report.json.
usage: python3 tools/a11y11.py [--tone obsidian|ivory|...] [--w 1440] [--routes a,b]
"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shots11 import SEED, pages, URL, ROOT
AXE = open(os.path.join(ROOT, 'node_modules', 'axe-core', 'axe.min.js')).read()
async def main():
    a = sys.argv[1:]
    tones = a[a.index('--tone') + 1].split(',') if '--tone' in a else ['obsidian', 'ivory']
    w = int(a[a.index('--w') + 1]) if '--w' in a else 1440
    only = a[a.index('--routes') + 1].split(',') if '--routes' in a else None
    out = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for tone in tones:
            pg = await b.new_page(viewport={'width': w, 'height': 900})
            seed = json.loads(json.dumps(SEED)); seed['settings']['tone'] = tone
            await pg.goto(URL); await pg.evaluate("(d) => { localStorage.clear(); localStorage.setItem('bell-method-v1', JSON.stringify(d)); }", seed); await pg.reload(); await pg.wait_for_timeout(600)
            routes = [k for _, _, k, _ in pages()] + ['help']
            for r in routes:
                if only and r not in only: continue
                await pg.goto(URL + '#/' + r); await pg.wait_for_timeout(450)
                await pg.evaluate("document.querySelectorAll('.toast').forEach(t => t.remove())")
                if not await pg.evaluate("() => !!window.axe"): await pg.add_script_tag(content=AXE)
                res = await pg.evaluate("""async () => { const r = await axe.run(document, { runOnly: ["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa"], resultTypes: ['violations'] });
                  return r.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, n: v.nodes.length, sample: v.nodes.slice(0, 60).map(n => n.target.join(' ') + ' :: ' + (n.failureSummary || '').split('\\n').slice(1, 2).join('')) })); }""")
                out[f'{tone}:{r or "home"}'] = res
            await pg.close()
        await b.close()
    json.dump(out, open(os.path.join(ROOT, 'tools', 'a11y-report.json'), 'w'), indent=1, ensure_ascii=False)
    agg = {}
    for k, vs in out.items():
        for v in vs: agg.setdefault((v['id'], v['impact']), []).append((k, v['n']))
    for (i, imp), l in sorted(agg.items(), key=lambda x: -len(x[1])):
        print(f'{imp:9} {i:28} pages={len(l):3} nodes={sum(n for _, n in l)}  e.g. {l[0][0]}')
    print('routes checked:', len(out), 'violations:', sum(len(v) for v in out.values()))
asyncio.run(main())
