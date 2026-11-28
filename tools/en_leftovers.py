"""Find English left on screen in Turkish mode (11.0 QA). Visits every documented route in TR,
collects visible text nodes and placeholder / aria-label / title attributes, and flags strings whose
words are mostly English by word frequency (wordfreq). Writes tools/en_leftovers.json."""
import asyncio, json, os, re, sys
from playwright.async_api import async_playwright
from wordfreq import zipf_frequency as z
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shots11 import SEED, pages, URL, ROOT
SKIP = re.compile(r'Joseph Wright|Hogarth|Arnolfini|Caravaggio|La Tour|Railway Station|Guthrie|Leighton|Yale Center|Ekman|Pandora|DiCarlo|Pease|Wiseman|PLoS|Sherlock Gym|claude-|Brier|Ctrl|Schulte|Stroop|Corsi|N-back|Kim|Flanker|Navon|Go/No-go|Bayes|Duchenne|Holmes|Watson|KaTeX|Lucide|Inter|IBM Plex|Source Serif|Anthropic|API|JSON|CSV|Observe\. Reason\. Verify\.')
def english(s):
    if re.search('[çğıöşüÇĞİÖŞÜ]', s) or SKIP.search(s): return False
    ws = [w.lower() for w in re.findall(r"[A-Za-z']{2,}", s)]
    if not ws: return False
    en = sum(z(w, 'en') > z(w, 'tr') + 0.5 for w in ws)
    return en / len(ws) >= 0.6 and en >= 1
async def main():
    found = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1440, 'height': 900})
        await pg.goto(URL); await pg.evaluate("(d) => { localStorage.clear(); localStorage.setItem('bell-method-v1', JSON.stringify(d)); }", SEED); await pg.reload(); await pg.wait_for_timeout(600)
        for r in [k for _, _, k, _ in pages()] + ['help', 'okuma/browse/all', 'lab/cases', 'calib/new']:
            await pg.goto(URL + '#/' + r); await pg.wait_for_timeout(450)
            items = await pg.evaluate("""() => { const out = new Set(); const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
              while (w.nextNode()) { const n = w.currentNode; const t = n.textContent.trim(); if (!t || t.length < 2) continue; const el = n.parentElement; if (!el || el.closest('[data-notr],script,style,.katex,.toast')) continue; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') continue; out.add(t); }
              document.querySelectorAll('[placeholder],[aria-label],[title]').forEach((e) => { if (e.closest('[data-notr]')) return; ['placeholder','aria-label','title'].forEach((a) => { const v = e.getAttribute(a); if (v) out.add('@' + a + ': ' + v); }); });
              return [...out]; }""")
            for t in items:
                core = t.split(': ', 1)[1] if t.startswith('@') else t
                if english(core): found.setdefault(t, []).append(r or 'home')
        await b.close()
    json.dump(found, open(os.path.join(ROOT, 'tools', 'en_leftovers.json'), 'w'), indent=1, ensure_ascii=False)
    for t, rs in sorted(found.items(), key=lambda x: -len(x[1])): print(f'{len(rs):3} {t[:120]!r}  e.g. {rs[0]}')
    print('total', len(found))
asyncio.run(main())
