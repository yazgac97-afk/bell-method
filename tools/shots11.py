"""Screenshot every documented route in several modes (11.0 visual QA).

usage: python3 tools/shots11.py OUTDIR [mode ...] [--routes r1,r2] [--lang tr|en]
modes: desk-dark desk-light mobile unfolded (default: all four)
Also records horizontal overflow and page errors per route into OUTDIR/report.json.
"""
import asyncio, json, re, sys, os
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'www', 'index.html')
MODES = {
    'desk-dark': dict(w=1440, h=900, tone='obsidian'),
    'desk-light': dict(w=1440, h=900, tone='ivory'),
    'mobile': dict(w=360, h=800, tone='obsidian'),
    'unfolded': dict(w=820, h=1000, tone='obsidian'),
}
SEED = {"version": 1, "settings": {"startDate": "2026-11-07", "theme": "dark", "themeV113": True, "lang": "tr", "onboarded": True, "gamify": {"confetti": False, "toasts": False}},
        "days": {"w1d1": {"core": {"painting": True, "people": True}, "special": {}}},
        "paintings": [{"id": "p1"}], "people": [{"id": "x", "hypotheses": [{"p": 70, "result": True}, {"p": 30, "result": False}]}],
        "predictions": [{"id": "a", "made": "2026-11-10", "text": "Müşteri salıya kadar yanıt verir", "p": 80, "resolveBy": "2026-11-12", "outcome": 1},
                        {"id": "b", "made": "2026-11-15", "text": "Toplantı zamanında başlar", "p": 40, "resolveBy": "2026-11-18", "outcome": None}],
        "reviews": {"2026-11-09": "Çok hızlı varsayım yaptığımı fark ettim."}, "tests": [], "baselines": [], "spaces": [],
        "gym": {"schulte": [{"t": "2026-11-1%dT10:00:00" % i, "score": 40 - i} for i in range(8)]},
        "gaze": {"log": [{"t": "2026-11-20T10:00:00", "ex": "ilgi", "ok": True}]}, "okuma": {"srs": {"pease-001": {"due": 1}}}}

def pages():
    src = open(os.path.join(ROOT, 'src', 'nav10.js')).read()
    out = []
    for i, (did, _q, dl, subs) in enumerate(re.findall(r"\{ id: '(\w+)', icon: '\w+', label: (['\"])(.*?)\2, path: '[^']*', subs: \[(.*?)\] \}", src), 1):
        for k, _q2, lab in re.findall(r"\['([^']*)', (['\"])(.*?)\2\]", subs):
            out.append((i, dl, k, lab))
    return out

def slug(s): return re.sub(r'[^A-Za-z0-9]+', '_', s).strip('_')

async def main():
    args = sys.argv[1:]
    outdir = args[0]; modes = [a for a in args[1:] if a in MODES] or list(MODES)
    lang = 'tr'
    if '--lang' in args: lang = args[args.index('--lang') + 1]
    only = None
    if '--routes' in args: only = args[args.index('--routes') + 1].split(',')
    report = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for m in modes:
            cfg = MODES[m]; os.makedirs(os.path.join(outdir, m), exist_ok=True)
            pg = await b.new_page(viewport={'width': cfg['w'], 'height': cfg['h']})
            errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            seed = json.loads(json.dumps(SEED)); seed['settings']['tone'] = cfg['tone']; seed['settings']['lang'] = lang
            await pg.goto(URL)
            await pg.evaluate("(d) => { localStorage.clear(); localStorage.setItem('bell-method-v1', JSON.stringify(d)); }", seed)
            await pg.reload(); await pg.wait_for_timeout(900)
            for n, (i, dl, k, lab) in enumerate(pages(), 1):
                if only and k not in only: continue
                errs.clear()
                await pg.goto(URL + '#/' + k); await pg.wait_for_timeout(650)
                ov = await pg.evaluate("() => { const w = document.documentElement.clientWidth; const bad = []; document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && r.right > w + 2 && getComputedStyle(e).position !== 'fixed' && !e.closest('[data-hscroll], .sg-sub, .sg-ctx, .chip-row, .tabs, .hscroll, .scroller')) bad.push((e.className && e.className.baseVal === undefined ? String(e.className) : e.tagName).slice(0, 40) + ':' + Math.round(r.right - w)); }); return { docW: document.documentElement.scrollWidth, vw: w, bad: bad.slice(0, 6) }; }")
                fn = os.path.join(outdir, m, f"{n:02d}_{i:02d}-{slug(dl)}__{slug(lab)}.png")
                await pg.screenshot(path=fn, full_page=True)
                report.setdefault(m, {})[k or 'home'] = {'overflow': ov['docW'] > ov['vw'] + 1, 'bad': ov['bad'], 'errors': errs[:3]}
            await pg.close()
        await b.close()
    json.dump(report, open(os.path.join(outdir, 'report.json'), 'w'), indent=1, ensure_ascii=False)
    for m, r in report.items():
        ovs = [k for k, v in r.items() if v['overflow']]; er = [k for k, v in r.items() if v['errors']]
        print(m, 'routes', len(r), 'overflow', ovs, 'errors', er)

if __name__ == "__main__":
    asyncio.run(main())
