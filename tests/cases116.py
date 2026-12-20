# 11.6 case files: 100 points before the first evidence and after each one; the user's split is never
# changed silently; the verdict starts from the last split; the report shows which evidence moved what.
import asyncio, json, sys, os
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'www', 'index.html')
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from shots11 import SEED
fails = []
def check(c, m): print(('PASS ' if c else 'FAIL ') + m); (None if c else fails.append(m))
st = lambda pg: pg.evaluate("() => JSON.parse(localStorage.getItem('bell-method-v1'))")
async def split(pg, vals):
    nums = pg.locator('.hyp-board input[type=number]')
    for k, v in enumerate(vals):
        await nums.nth(k).fill(str(v))
    await pg.wait_for_timeout(100)
async def run(pg, label, lang):
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    seed = json.loads(json.dumps(SEED)); seed['settings']['lang'] = lang
    seed.setdefault('lab', {})['cases'] = {}
    await pg.goto(URL); await pg.evaluate("(d) => { localStorage.clear(); localStorage.setItem('bell-method-v1', JSON.stringify(d)); }", seed)
    await pg.goto(URL + '#/lab/case/c01'); await pg.reload(); await pg.wait_for_timeout(700)
    check(await pg.locator('.hyp-board').count() == 1, f'{label}: the brief asks for a starting split')
    await split(pg, [40, 30, 20, 20])
    btn = pg.locator('.btn.primary[data-primary]').last
    check(await btn.is_disabled(), f'{label}: 110 points cannot be committed')
    txt = await pg.locator('.hyp-board .warn').inner_text()
    check(('10' in txt), f'{label}: the board says how many points are too many ({txt.strip()})')
    vals = [int(await pg.locator('.hyp-board input[type=number]').nth(k).input_value()) for k in range(4)]
    check(vals == [40, 30, 20, 20], f'{label}: the split was not changed silently {vals}')
    await split(pg, [40, 30, 20, 10]); await btn.click(); await pg.wait_for_timeout(400)
    plan = [[50, 25, 15, 10], [50, 25, 15, 10], [70, 10, 10, 10], [80, 10, 5, 5]]
    for i, v in enumerate(plan):
        await pg.locator('.case-opts .case-opt').first.click(); await pg.wait_for_timeout(250)
        check(await pg.locator('.hyp-board').count() == 1, f'{label}: evidence {i + 1} is followed by a split update')
        await split(pg, v)
        await pg.locator('.reveal .btn.primary').click(); await pg.wait_for_timeout(400)
    vals = [int(await pg.locator('.hyp-board input[type=number]').nth(k).input_value()) for k in range(4)]
    check(vals == [80, 10, 5, 5], f'{label}: the verdict starts from the last split {vals}')
    rows = await pg.locator('.hyp-tbl tbody tr').count()
    check(rows == 4 and await pg.locator('.hyp-tbl thead th').count() == 6, f'{label}: shift table has 4 explanations × start + 4 evidence')
    moves = await pg.locator('.hyp-moves li').all_inner_texts()
    check(len(moves) == 4 and ('+10' in moves[0]) and ('+20' in moves[2]), f'{label}: each evidence states what it moved {moves}')
    check(any(('did not change' in m) or ('değiştirmedi' in m) for m in moves), f'{label}: an evidence that changed nothing says so')
    await pg.locator('button:has-text("Save verdict"), button:has-text("Hükmü kaydet")').first.click(); await pg.wait_for_timeout(600)
    rec = (await st(pg))['lab']['cases']['c01']
    check(rec.get('dists') == [[40, 30, 20, 10], [50, 25, 15, 10], [50, 25, 15, 10], [70, 10, 10, 10], [80, 10, 5, 5], [80, 10, 5, 5]], f'{label}: all splits are saved with the case')
    check(abs(sum(rec['probs']) - 1) < 1e-9, f'{label}: probabilities saved sum to 1')
    check(await pg.locator('.hyp-tbl').count() == 1, f'{label}: the case report shows the shift table')
    check(await pg.locator('.coach-btn').count() == 1, f'{label}: the case report has an AI coach button')
    check(not errs, f'{label}: no page errors {errs[:2]}')
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        await run(await b.new_page(viewport={'width': 390, 'height': 860}, is_mobile=True, has_touch=True), 'phone TR', 'tr')
        await run(await b.new_page(viewport={'width': 1440, 'height': 900}), 'windows EN', 'en')
        await b.close()
    print('FAILS:', len(fails)); sys.exit(1 if fails else 0)
asyncio.run(main())
