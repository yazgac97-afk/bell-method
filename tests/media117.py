# 11.7 acceptance: offline media packs. The network is simulated (Playwright routes) because the media
# hosts cannot be reached from the build machine: Wikimedia returns a small PNG (one painting returns an
# HTML error page instead), the clip host returns a tiny MP4 header. Checks: counts and size, verification
# rejects the bad file, pause and resume, removal, and that a stored painting is shown with no network.
import asyncio, json, sys, os, io, re
from playwright.async_api import async_playwright
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'www', 'index.html')
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from shots11 import SEED
fails = []
def check(c, m): print(('PASS ' if c else 'FAIL ') + m, flush=True); (None if c else fails.append(m))
buf = io.BytesIO(); Image.new('RGB', (64, 48), (120, 90, 60)).save(buf, 'PNG'); PNG = buf.getvalue()
MP4 = b'\x00\x00\x00\x18ftypmp42\x00\x00\x00\x00mp42isom' + b'\x00' * 200
state = {'net': True, 'bad': None, 'slow': 0}
async def commons(route):
    if not state['net']: return await route.abort()
    u = route.request.url
    if state['bad'] and state['bad'] in u: return await route.fulfill(status=200, body=b'<html>error</html>', headers={'content-type': 'text/html', 'access-control-allow-origin': '*'})
    await route.fulfill(status=200, body=PNG, headers={'content-type': 'image/png', 'access-control-allow-origin': '*'})
async def clips(route):
    if not state['net']: return await route.abort()
    if state['slow']: await asyncio.sleep(state['slow'])
    await route.fulfill(status=200, body=MP4, headers={'content-type': 'video/mp4', 'access-control-allow-origin': '*'})
async def pack(pg, id):
    return (await pg.locator(f'.dl-pack[data-pack="{id}"] p').inner_text()).strip()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(viewport={'width': 390, 'height': 860}, is_mobile=True, has_touch=True)
        await ctx.route(re.compile(r'https://(commons|upload)\.wikimedia\.org/.*'), commons)
        await ctx.route(re.compile(r'https://d8j0ntlcm91z4\.cloudfront\.net/.*'), clips)
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        seed = json.loads(json.dumps(SEED)); seed['settings']['lang'] = 'tr'
        await pg.goto(URL); await pg.evaluate("(d) => { localStorage.clear(); localStorage.setItem('bell-method-v1', JSON.stringify(d)); indexedDB.deleteDatabase('bell-photos'); }", seed)
        await pg.reload(); await pg.wait_for_timeout(500)
        await pg.goto(URL + '#/settings'); await pg.wait_for_timeout(1200)
        t0 = await pack(pg, 'paintings')
        check(t0.startswith('0 / 35 dosya cihazda'), f'paintings pack starts empty: “{t0}”')
        # make exactly one painting fail verification: the first one requested
        seen = []
        async def commons_once(route):
            u = route.request.url
            if not seen: seen.append(u); return await route.fulfill(status=200, body=b'<html>error</html>', headers={'content-type': 'text/html', 'access-control-allow-origin': '*'})
            await commons(route)
        await ctx.unroute(re.compile(r'https://(commons|upload)\.wikimedia\.org/.*'))
        await ctx.route(re.compile(r'https://(commons|upload)\.wikimedia\.org/.*'), commons_once)
        await pg.locator('.dl-pack[data-pack="paintings"] .btn.primary').click()
        for _ in range(60):
            await pg.wait_for_timeout(250)
            txt = await pack(pg, 'paintings')
            if 'başarısız' in txt and await pg.locator('.dl-pack[data-pack="paintings"] .btn.primary').count(): break
        txt = await pack(pg, 'paintings')
        check(txt.startswith('34 / 35') and '1 başarısız' in txt and ('KB' in txt or ' B' in txt), f'34 stored, 1 rejected, size shown: “{txt}”')
        err = await pg.locator('.dl-pack[data-pack="paintings"] .dl-err li').all_inner_texts()
        check(len(err) == 1 and 'resim değil' in err[0], f'the rejected file says why: {err}')
        stored = await pg.evaluate("() => new Promise((res) => { const r = indexedDB.open('bell-photos'); r.onsuccess = () => { const q = r.result.transaction('img').objectStore('img').getAllKeys(); q.onsuccess = () => res(q.result.filter((k) => String(k).startsWith('pnt:')).length); }; })")
        check(stored == 34, f'only verified files are in the store ({stored})')
        free = await pg.locator('.dl-pack').first.locator('xpath=..').locator('p.small').nth(1).inner_text()
        check('boş alan' in free, f'free space is shown: “{free.strip()}”')
        # resume fetches only the missing file
        await ctx.unroute(re.compile(r'https://(commons|upload)\.wikimedia\.org/.*'))
        await ctx.route(re.compile(r'https://(commons|upload)\.wikimedia\.org/.*'), commons)
        await pg.locator('.dl-pack[data-pack="paintings"] .btn.primary').click()
        for _ in range(40):
            await pg.wait_for_timeout(200)
            if (await pack(pg, 'paintings')).startswith('35 / 35'): break
        check((await pack(pg, 'paintings')).startswith('35 / 35'), 'resume downloads only what is missing → 35 / 35')
        # clips: pause in the middle, then resume
        state['slow'] = 0.02
        await pg.locator('.dl-pack[data-pack="clips"] .btn.primary').click(); await pg.wait_for_timeout(1200)
        await pg.locator('.dl-pack[data-pack="clips"] button:has-text("Duraklat")').click(); await pg.wait_for_timeout(600)
        mid = await pack(pg, 'clips'); n_mid = int(mid.split('/')[0])
        check(0 < n_mid < 757, f'pause stops the clip download part-way: “{mid}”')
        await pg.wait_for_timeout(800)
        check(int((await pack(pg, 'clips')).split('/')[0]) == n_mid, 'nothing more is downloaded while paused')
        state['slow'] = 0
        await pg.locator('.dl-pack[data-pack="clips"] .btn.primary').click()
        for _ in range(120):
            await pg.wait_for_timeout(250)
            if (await pack(pg, 'clips')).startswith('757 / 757'): break
        check((await pack(pg, 'clips')).startswith('757 / 757'), f'resume completes the clips: “{await pack(pg, "clips")}”')
        # offline use: no network, the stored painting is shown
        state['net'] = False
        await pg.goto(URL + '#/studio'); await pg.wait_for_timeout(1200)
        thumbs = await pg.evaluate("() => [...document.querySelectorAll('.st-thumb img')].slice(0, 5).map((i) => [i.src.slice(0, 5), i.complete && i.naturalWidth])")
        check(thumbs and all(t[0] == 'blob:' and t[1] > 0 for t in thumbs), f'with no network the gallery shows stored paintings {thumbs}')
        await pg.goto(URL + '#/studio/w1d1'); await pg.wait_for_timeout(1200)
        await pg.locator('.st-ws .btn.primary').last.click(); await pg.wait_for_timeout(800)
        big = await pg.evaluate("() => { const i = document.querySelector('.st-img img'); return i && [i.src.slice(0, 5), i.naturalWidth]; }")
        check(big and big[0] == 'blob:' and big[1] > 0, f'with no network the studio session shows the stored painting {big}')
        # removal
        state['net'] = True
        await pg.goto(URL + '#/settings'); await pg.wait_for_timeout(3000)
        await pg.locator('.dl-pack[data-pack="paintings"] button:has-text("Cihazdan kaldır")').click(timeout=8000); await pg.wait_for_timeout(800)
        check((await pack(pg, 'paintings')).startswith('0 / 35'), f'remove clears the pack: “{await pack(pg, "paintings")}”')
        check(not errs, f'no page errors {errs[:2]}')
        await b.close()
    print('FAILS:', len(fails)); sys.exit(1 if fails else 0)
asyncio.run(main())
