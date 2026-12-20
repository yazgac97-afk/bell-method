# 11.6 acceptance: every Gym game on Easy, Medium and Hard — open, start, restart, play to the result
# screen with a random-input bot (time is fast-forwarded with the page clock), then play again.
# A game counts as "finished" only when its real result screen (score, stars, XP) appears.
# Usage: python3 tests/games116.py [game,game...]
import asyncio, json, sys, os, re, random
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'www', 'index.html')
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from shots11 import SEED
GAMES = re.findall(r"\{ id: '([a-z]+)', cat:", open(os.path.join(ROOT, 'src', 'screens', 'Gym.jsx'), encoding='utf-8').read())
only = sys.argv[1].split(',') if len(sys.argv) > 1 and sys.argv[1] != 'all' else GAMES
STEPS = int(sys.argv[2]) if len(sys.argv) > 2 else 700
fails, rows = [], []
def check(c, m): print(('PASS ' if c else 'FAIL ') + m, flush=True); (None if c else fails.append(m))

BOT = """() => {
  const root = document.querySelector('.xs');
  if (!root) return null;
  const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.pointerEvents !== 'none'; };
  const inp = [...root.querySelectorAll('input:not([type=range]):not([type=checkbox]), textarea')].filter((e) => vis(e) && !e.disabled);
  // fill every empty box; number pairs (low / high) get increasing values
  inp.forEach((e, k) => { if (e.value) return; const set = Object.getOwnPropertyDescriptor(e.constructor.prototype, 'value').set; const num = e.inputMode === 'numeric' || e.type === 'number' || /number|sayı|low|high/i.test(e.placeholder || ''); set.call(e, num ? String(20 + k * 200 + Math.floor(Math.random() * 30)) : 'a'); e.dispatchEvent(new Event('input', { bubbles: true })); });
  // Schulte-style "Find N": click N when it is on screen (the game is about order, not chance)
  const want = root.querySelector('.gym-hud b.pct'); const hud = want && /Find|Bul/.test(want.parentElement.textContent) ? want.textContent.trim() : null;
  if (hud) { const t = [...root.querySelectorAll('button')].find((b) => b.textContent.trim() === hud && vis(b)); if (t && Math.random() < 0.9) { const r = t.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; } }
  const cands = [...root.querySelectorAll('button, [role=button], .tappable, [data-k], .cell, .tile, svg [tabindex], circle, rect[class]')]
    .filter((e) => vis(e) && !e.disabled && !e.closest('.xs-bar') && !/quit|restart|çık|yeniden|hint|ipucu|pause|duraklat/i.test(e.textContent || ''));
  const pri = cands.filter((e) => /submit|check|done|next|gönder|kontrol|bitti|sonraki|devam|confirm|onayla|ready|hazır|go\\b|başla/i.test(e.textContent || ''));
  const pick = (pri.length && Math.random() < 0.5) ? pri[Math.floor(Math.random() * pri.length)] : cands[Math.floor(Math.random() * cands.length)];
  if (pick) { pick.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const r = pick.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  return null;
}"""

async def play(pg, gid, lvl):
    await pg.goto(URL + '#/gym'); await pg.clock.run_for(200)
    await pg.goto(URL + f'#/gym/{gid}'); await pg.wait_for_timeout(50)
    await pg.clock.run_for(600)
    segs = pg.locator('.seg-group.wide').first.locator('button')
    if await segs.count() >= 3: await segs.nth(lvl).click()
    await pg.locator('.sticky-cta .btn.primary').click(timeout=5000); await pg.clock.run_for(400)
    start = pg.locator('.xs-bar .btn.primary:has-text("Start"), .xs-bar .btn.primary:has-text("Başla")')
    if await start.count(): await start.first.click()
    await pg.clock.run_for(300)
    for step in range(STEPS):
        if await pg.locator('.gym-result').count(): return step
        xy = await pg.evaluate(BOT)
        if xy: await pg.mouse.click(xy[0], xy[1])
        if step % 7 == 3: await pg.keyboard.press(random.choice(['Enter', 'm', ' ', '1', '2', 'ArrowRight']))
        await pg.clock.run_for(350 if step % 5 else 1500)
    if os.environ.get('SHOT'): await pg.screenshot(path=f'/tmp/g-{gid}-{lvl}.png')
    return None

async def main():
    random.seed(7)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for gid in only:
            ctx = await b.new_context(viewport={'width': 1280, 'height': 900})
            pg = await ctx.new_page()
            errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.clock.install()
            seed = json.loads(json.dumps(SEED)); seed['settings']['lang'] = 'en'
            await pg.goto(URL); await pg.evaluate("(d) => { localStorage.clear(); localStorage.setItem('bell-method-v1', JSON.stringify(d)); }", seed)
            await pg.reload(); await pg.clock.run_for(800)
            for lvl, name in enumerate(['Easy', 'Medium', 'Hard']):
                n0 = len(errs)
                # the bot answers at random, so a run can stall in a long game: up to 3 tries, each one reported
                steps, tries = None, 0
                while steps is None and tries < 3:
                    tries += 1
                    try: steps = await play(pg, gid, lvl)
                    except Exception as e: errs.append('test: ' + str(e).splitlines()[0]); break
                ok = steps is not None
                score = (await pg.locator('.gym-result .big').inner_text()).strip() if ok else None
                restart = False
                if ok:
                    again = pg.locator('.gym-result button:has-text("Play again")')
                    if await again.count():
                        await again.first.click(); await pg.clock.run_for(500)
                        restart = await pg.locator('.xs').count() > 0 and await pg.locator('.gym-result').count() == 0
                rows.append((gid, name, ok, score, steps))
                check(ok and restart and len(errs) == n0, f'{gid} · {name}: {"Play again restarts · " if restart else "no restart · " if ok else ""}result screen reached{f" in {steps} steps (try {tries}), score {score}" if ok else ""}{"" if len(errs) == n0 else f" — page error {errs[n0:][:1]}"}')
            await ctx.close()
        await b.close()
    done = sum(1 for r in rows if r[2])
    print(f'finished {done}/{len(rows)}')
    print('FAILS:', len(fails))
    json.dump(rows, open('/tmp/games116.json', 'w'))
asyncio.run(main())
