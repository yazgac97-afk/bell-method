# 11.7 acceptance: the AI coach sheet. Without a key it shows local, data-derived text (labelled) and
# disables actions it cannot answer locally; with a key the request carries the screen's data and the
# rules (no picture seen, never contradict the answer key). The Anthropic API is simulated.
# Phone: bottom sheet; window: side panel. Esc closes and focus returns to the button.
import asyncio, json, sys, os, re
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'www', 'index.html')
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from shots11 import SEED
fails = []
def check(c, m): print(('PASS ' if c else 'FAIL ') + m, flush=True); (None if c else fails.append(m))
sent = []
async def api(route):
    if route.request.method == 'OPTIONS':
        return await route.fulfill(status=204, headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST'})
    sent.append(json.loads(route.request.post_data))
    await route.fulfill(status=200, body=json.dumps({'content': [{'type': 'text', 'text': 'Mock coach reply'}]}), headers={'content-type': 'application/json', 'access-control-allow-origin': '*'})

async def bayes_round(pg):
    await pg.goto(URL + '#/bayes/practice'); await pg.wait_for_timeout(700)
    start = pg.locator('.xs-bar .btn.primary:has-text("Başla"), .xs-bar .btn.primary:has-text("Start")')
    if await start.count(): await start.first.click(); await pg.wait_for_timeout(200)
    await pg.fill('.est-in', '40'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(500)

async def run(b, label, w, h, key):
    ctx = await b.new_context(viewport={'width': w, 'height': h}, is_mobile=w < 900, has_touch=w < 900)
    await ctx.route(re.compile(r'https://api\.anthropic\.com/.*'), api)
    pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    seed = json.loads(json.dumps(SEED)); seed['settings']['lang'] = 'tr'
    await pg.goto(URL); await pg.evaluate("([d, k]) => { localStorage.clear(); localStorage.setItem('bell-method-v1', JSON.stringify(d)); if (k) localStorage.setItem('bell-lexicon-key', JSON.stringify(k)); else localStorage.removeItem('bell-lexicon-key'); }", [seed, 'sk-ant-test' if key else None])
    await pg.reload(); await pg.wait_for_timeout(500)
    await bayes_round(pg)
    btn = pg.locator('.coach-btn')
    check(await btn.count() == 1, f'{label}: the Bayes answer has an AI coach button')
    await btn.focus(); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
    sheet = pg.locator('.coach-sheet[role="dialog"]')
    check(await sheet.count() == 1, f'{label}: the coach opens as a dialog')
    r = await sheet.bounding_box()
    if w < 900: check(abs((r['y'] + r['height']) - h) < 3 and r['width'] >= w - 2, f'{label}: bottom sheet on the phone ({r})')
    else: check(abs(r['x'] + r['width'] - w) < 3 and r['width'] <= 420 and r['height'] >= h - 2, f'{label}: side panel on the window ({r})')
    check(await pg.locator('.dr-q').count() >= 1, f'{label}: the task stays underneath')
    if not key:
        dis = await pg.evaluate("() => [...document.querySelectorAll('.coach-acts button')].map((b) => [b.textContent, b.disabled])")
        check(dict(dis).get('Karşı kanıt bul') is True and dict(dis).get('Bu adımı sadeleştir') is False, f'{label}: without a key, only actions with local data are enabled {dis}')
        await pg.locator('.coach-acts button:has-text("Bu adımı sadeleştir")').click(); await pg.wait_for_timeout(200)
        out = (await pg.locator('.coach-out').inner_text()).strip()
        check(out.startswith('Yerel açıklama') and '1000 kişide' in out, f'{label}: local explanation from the round\'s numbers: “{out[:90]}…”')
        check(await pg.locator('.coach-sheet button:has-text("Claude API anahtarı ekle")').count() == 1, f'{label}: a link to add an API key')
    else:
        await pg.locator('.coach-acts button:has-text("Neyi kaçırdım?")').click(); await pg.wait_for_timeout(700)
        out = (await pg.locator('.coach-out').inner_text()).strip()
        check(out == 'Mock coach reply', f'{label}: the reply is shown “{out}”')
        req = sent[-1] if sent else {}
        payload = json.loads(req.get('messages', [{}])[0].get('content', 'x\n{}').split('\n', 1)[1]) if sent else {}
        check('NOT seen' in req.get('system', '') and 'Never contradict the answer key' in req.get('system', '') and 'Turkish' in req.get('system', ''), f'{label}: the rules travel with the request')
        check(payload.get('module') == 'bayes-practice' and 'prior' in payload.get('data', {}) and 'posterior' in (payload.get('answer_key') or {}) and payload.get('data', {}).get('user_estimate_percent') == 40, f'{label}: the request carries the round\'s data and answer key')
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
    check(await sheet.count() == 0, f'{label}: Esc closes the coach')
    check(await pg.evaluate("() => document.activeElement && document.activeElement.classList.contains('coach-btn')"), f'{label}: focus returns to the coach button')
    check(not errs, f'{label}: no page errors {errs[:2]}')
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        await run(b, 'phone, no key', 390, 860, False)
        await run(b, 'phone, with key', 390, 860, True)
        await run(b, 'window, with key', 1440, 900, True)
        await b.close()
    print('FAILS:', len(fails)); sys.exit(1 if fails else 0)
asyncio.run(main())
