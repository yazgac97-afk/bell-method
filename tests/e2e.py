# End-to-end smoke test of the 9.0 slice on the built www/index.html (Playwright, Chromium).
import asyncio, json, sys
from playwright.async_api import async_playwright
import pathlib
URL = (pathlib.Path(__file__).resolve().parent.parent / 'www' / 'index.html').as_uri()
V1 = {"version": 1, "settings": {"startDate": "2026-11-07", "theme": "dark", "lang": "en"},
      "days": {"w1d1": {"core": {"painting": True, "people": True}, "special": {}}},
      "paintings": [{"id": "p1"}], "people": [{"id": "x", "hypotheses": [{"p": 70, "result": True}, {"p": 30, "result": False}]}],
      "predictions": [{"id": "a", "made": "2026-11-10", "text": "Client replies by Tue", "p": 80, "resolveBy": "2026-11-12", "outcome": 1},
                      {"id": "b", "made": "2026-11-15", "text": "Meeting starts on time", "p": 40, "resolveBy": "2026-11-18", "outcome": None}],
      "reviews": {"2026-11-09": "Noticed I assume too fast."}, "tests": [], "baselines": [], "spaces": [],
      "gym": {"schulte": [{"t": "2026-11-1%dT10:00:00" % i, "score": 40 - i} for i in range(8)]},
      "gaze": {"log": [{"t": "2026-11-20T10:00:00", "ex": "ilgi", "ok": True}]}, "okuma": {"srs": {"pease-001": {"due": 1}}}}
ROUTES = ['studio', 'studio/w1d2', 'today', 'train', 'bayes', 'bayes/practice', 'bayes/sequence', 'bayes/correlated', 'calib', 'calib/new', 'calib/stats',
          'field', 'field/new', 'journal', 'settings', 'settings/keys', 'bakis', 'bakis/sinav', 'bakis/ilgi', 'gym', 'okuma', 'stats', 'lab/cases', 'week']
fails = []
def check(c, msg):
    print(('PASS ' if c else 'FAIL ') + msg)
    if not c: fails.append(msg)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for vw, tag in ((420, 'm'), (1400, 'd')):
            pg = await b.new_page(viewport={'width': vw, 'height': 900})
            errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(URL)
            await pg.evaluate("(d) => { localStorage.clear(); localStorage.setItem('bell-method-v1', JSON.stringify(d)); }", V1)
            await pg.reload(); await pg.wait_for_timeout(1200)
            st = await pg.evaluate("JSON.parse(localStorage.getItem('bell-method-v1'))")
            bk = await pg.evaluate("localStorage.getItem('bell-method-backup-v1')")
            if tag == 'm':
                check(st.get('schema') == 2, 'migrated to schema 2')
                check(bk is not None and json.loads(bk)['data'] == V1, 'v1 snapshot saved byte-identical')
                check(len(st['predictions']) == 2 and st['predictions'][0]['p'] == 80, 'predictions preserved')
                check(len(st['gym']['schulte']) == 8 and st['reviews'] == V1['reviews'] and st['okuma'] == V1['okuma'], 'gym, reviews, okuma preserved')
            for r in ROUTES:
                await pg.goto(URL + '#/' + r); await pg.wait_for_timeout(500)
                if tag == 'd' or r in ('', 'bayes/practice', 'calib/stats', 'bakis', 'train', 'settings'):
                    await pg.screenshot(path=f"/home/claude/noir/v9_{tag}_{(r or 'home').replace('/', '_')}.png", full_page=(tag == 'm'))
            check(not errs, f'[{tag}] no page errors on {len(ROUTES)} routes' + (f': {errs[:3]}' if errs else ''))
            if tag == 'd':
                # Bayes practice: start, answer, next
                await pg.goto(URL + '#/bayes/practice'); await pg.wait_for_timeout(400)
                await pg.fill('.est-in', '50'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
                n = await pg.evaluate("JSON.parse(localStorage.getItem('bell-method-v1')).bayes.log.length")
                check(n == 1, 'bayes answer logged')
                await pg.keyboard.press('n'); await pg.wait_for_timeout(300)
                check(await pg.input_value('.est-in') == '', 'N gives a new round (shell captured the key)')
                await pg.keyboard.press('h'); await pg.wait_for_timeout(200)
                check(await pg.locator('.xs-hint').count() == 1, 'H shows hint')
                await pg.keyboard.press(' '); await pg.wait_for_timeout(200)
                check(await pg.locator('.xs-paused').count() == 1, 'Space pauses')
                await pg.keyboard.press(' ')
                # new prediction via Ctrl+P then save
                await pg.goto(URL + '#/'); await pg.wait_for_timeout(400)
                await pg.keyboard.press('Control+p'); await pg.wait_for_timeout(400)
                check('#/calib/new' in pg.url, 'Ctrl+P opens new prediction')
                tas = pg.locator('textarea')
                await tas.nth(0).fill('Will the courier arrive before noon tomorrow?')
                await tas.nth(1).fill('Doorbell rings with the parcel before 12:00 by my phone clock')
                await pg.click('button:has-text("Save prediction")'); await pg.wait_for_timeout(400)
                preds = await pg.evaluate("JSON.parse(localStorage.getItem('bell-method-v1')).predictions")
                check(len(preds) == 3 and preds[-1]['outcomeDef'].startswith('Doorbell'), 'prediction saved with outcome definition')
                # resolve the due old prediction
                await pg.goto(URL + '#/calib'); await pg.wait_for_timeout(400)
                await pg.click('button:has-text("Did not (NO)") >> nth=0'); await pg.wait_for_timeout(300)
                preds = await pg.evaluate("JSON.parse(localStorage.getItem('bell-method-v1')).predictions")
                check(preds[1]['outcome'] == 0 and 'resolvedAt' in preds[1], 'due prediction resolved')
                # quick observation
                await pg.keyboard.press('Control+n'); await pg.wait_for_timeout(300)
                check(await pg.locator('.qe').count() == 1, 'Ctrl+N opens quick observation')
                await pg.keyboard.type('Blue umbrella left by the door, still wet.')
                await pg.keyboard.press('Control+Enter'); await pg.wait_for_timeout(300)
                f = await pg.evaluate("JSON.parse(localStorage.getItem('bell-method-v1')).field")
                check(len(f) == 1 and f[0]['text'].startswith('Blue umbrella'), 'field note saved from quick sheet')
                # theme cycle
                await pg.goto(URL + '#/'); await pg.wait_for_timeout(300)
                await pg.keyboard.press('d'); await pg.wait_for_timeout(200)
                check(await pg.evaluate("document.documentElement.getAttribute('data-theme')") == 'light', 'D switches to the high-contrast light theme')
                await pg.screenshot(path='/home/claude/noir/v10_d_home_light.png')
                await pg.keyboard.press('d'); await pg.wait_for_timeout(200)
                check(await pg.evaluate("document.documentElement.getAttribute('data-theme')") == 'dark', 'D switches back to dark')
                # remap: next -> 'x' conflict check off; map journal to ctrl+e
                await pg.goto(URL + '#/settings/keys'); await pg.wait_for_timeout(300)
                await pg.click('.keymap-row:has-text("Quick journal") button:has-text("Change")'); await pg.wait_for_timeout(300)
                await pg.keyboard.press('Control+e'); await pg.wait_for_timeout(200)
                km = await pg.evaluate("JSON.parse(localStorage.getItem('bell-method-v1')).settings.keymap")
                check(km.get('journal') == 'ctrl+e', 'shortcut remapped')
                await pg.keyboard.press('Control+e'); await pg.wait_for_timeout(300)
                check(await pg.locator('.qe h3:has-text("Quick journal")').count() == 1, 'remapped shortcut works')
                await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
                # art studio: full 7-phase session
                await pg.goto(URL + '#/studio/w1d2'); await pg.wait_for_timeout(400)
                await pg.evaluate("localStorage.removeItem('sg-studio-draft-v1')"); await pg.reload(); await pg.wait_for_timeout(400)
                await pg.click('button:has-text("Start viewing")'); await pg.wait_for_timeout(200)
                await pg.click('button:has-text("done looking")'); await pg.wait_for_timeout(300)
                await pg.fill('#st-add', 'One candle behind a glass bowl lights the room'); await pg.click('.st-add-row .btn')
                await pg.click('.st-seg button:nth-child(2)')
                await pg.fill('#st-add', 'The girl is frightened'); await pg.keyboard.press('Enter')
                check(await pg.locator('.st-ob').count() == 2, 'studio: observations added as Fact / Interpretation')
                await pg.locator('.st-ob').nth(1).locator('[aria-label="Delete"]').click()
                check(await pg.locator('.st-ob').count() == 1, 'studio: delete observation')
                await pg.click('.st-obs-h button:has-text("Undo")')
                check(await pg.locator('.st-ob').count() == 2, 'studio: undo restores it')
                await pg.click('button:has-text("Hide picture")'); await pg.wait_for_timeout(200)
                await pg.fill('.st-body textarea', 'candle\nglass bowl with skull\nbird in glass'); await pg.click('button:has-text("Next: interpret")')
                await pg.locator('.st-steps button').nth(1).click(); await pg.wait_for_timeout(150)
                check(await pg.locator('.st-ob').count() == 2, 'studio: revisiting a phase keeps its data')
                await pg.locator('.st-steps button').nth(3).click(); await pg.wait_for_timeout(150)
                ins = pg.locator('.st-hyp input')
                await ins.nth(0).fill('A science demonstration for a family'); await ins.nth(1).fill('60')
                await ins.nth(2).fill('A staged moral scene'); await ins.nth(3).fill('30')
                await pg.click('button:has-text("Reveal the museum notes")'); await pg.wait_for_timeout(200)
                check(await pg.locator('.st-notes li').count() >= 5, 'studio reveals sourced museum notes')
                await pg.click('button.btn:has-text("Compare with")')
                await pg.locator('.st-check input').nth(0).check()
                await pg.click('button.btn:has-text("Next: reflect")')
                await pg.fill('.st-body textarea', 'I missed the boy at the window and the moon.')
                await pg.click('button:has-text("Save session")'); await pg.wait_for_timeout(300)
                st9 = await pg.evaluate("JSON.parse(localStorage.getItem('bell-method-v1')).studio")
                check(st9 and len(st9) == 1 and len(st9[0]['caught']) == 1 and st9[0]['recalled'] == 3 and len(st9[0]['hyp']) == 2 and len(st9[0]['facts']) == 2 and st9[0]['peeked'] is True, 'studio session saved with recall, hypotheses, caught points and the peek flag')
                # analytics terminal renders from real records
                await pg.goto(URL + '#/analytics'); await pg.wait_for_timeout(400)
                txt = (await pg.text_content('body')).lower()
                check(('practice volume' in txt or 'pratik hacmi' in txt) and await pg.locator('svg rect').count() >= 84, 'analytics heatmap renders 12 weeks')
                check(('art studio' in txt or 'sanat stüdyosu' in txt), 'analytics shows studio widget')
                # case file: evidence → probability distribution → verdict with Brier
                await pg.goto(URL + '#/lab/case/c01'); await pg.wait_for_timeout(400)
                await pg.click('button:has-text("Dosyayı aç"), button:has-text("Open the file")'); await pg.wait_for_timeout(300)
                for _ in range(6):
                    if await pg.locator('.hyp-row').count(): break
                    await pg.click('button:has-text("Emin değilim"), button:has-text("Not sure")'); await pg.wait_for_timeout(150)
                    await pg.locator('.reveal button.btn.primary').click(); await pg.wait_for_timeout(250)
                rows = pg.locator('.hyp-row input[type=number]')
                check(await rows.count() == 4, 'case file offers 4 competing explanations')
                check(await pg.locator('button:has-text("Hükmü kaydet"), button:has-text("Save verdict")').is_enabled(), 'equal 25% split is valid')
                await rows.nth(0).fill('70')
                check(not await pg.locator('button:has-text("Hükmü kaydet"), button:has-text("Save verdict")').is_enabled(), 'sum != 100 blocks the verdict')
                for j, v in enumerate(['70', '10', '10', '10']): await rows.nth(j).fill(v)
                tx = pg.locator('textarea')
                await tx.nth(0).fill('Konu açılınca eli boynuna gitti.')
                await tx.nth(1).fill('Gerginlik var, çünkü konu açılınca boynuna dokundu.')
                await tx.nth(4).fill('Yorgun olabilir, vardiya sonu.')
                await tx.nth(6).fill('Gerginlik olası; yalan kanıtlanmış sayılmaz, soruyla doğrulamak gerek.')
                await pg.click('button:has-text("Hükmü kaydet"), button:has-text("Save verdict")'); await pg.wait_for_timeout(400)
                cr = await pg.evaluate("JSON.parse(localStorage.getItem('bell-method-v1')).lab.cases.c01")
                check(cr and abs(sum(cr['probs']) - 1) < 1e-9 and 0 <= cr['brier'] <= 2 and cr['alt'].startswith('Yorgun') and len(cr.get('rubric', [])) == 8 and sum(1 for x in cr['rubric'] if x['ok']) >= 5, 'case saves distribution, Brier, alternative explanation and the 8-point rubric')
                txt = (await pg.text_content('body'))
                check('Brier' in txt and ('kanıtı sayılmaz' in txt or 'not proof' in txt), 'case report shows Brier and the not-proof note')
                # book test: 5 difficulty levels; picking one filters the set
                await pg.goto(URL + '#/okuma/test/all'); await pg.wait_for_timeout(500)
                check(await pg.locator('.qr-lvls .chip').count() == 6, 'book test shows the 5 difficulty levels plus "all"')
                lv = pg.locator('.qr-lvls .chip:not([disabled]) .num'); want = await lv.last.text_content()
                await lv.last.click(); await pg.wait_for_timeout(300)
                dots = await pg.locator('.qr-diff').text_content()
                check(dots.count('●') == int(want), f'choosing level {want} serves a level-{want} question')
                await pg.locator('.qr-opt').first.click(); await pg.wait_for_timeout(300)
                check(await pg.locator('.qr-opt.is-right').count() == 1, 'answering marks exactly one best-supported option')
                check(await pg.locator('.rv-all li').count() == 4 and await pg.locator('.rv-all li.is-ok').count() == 1, 'answer shows a reason for every option at once')
                check(await pg.locator('.rv-remember').count() == 1, 'answer ends with a line to remember')
                # a card without a clip gets the code-drawn explainer, which steps forward
                await pg.goto(URL + '#/okuma/browse/all'); await pg.wait_for_timeout(500)
                await pg.locator('.ok-item .ag-row').first.click(); await pg.wait_for_timeout(200)
                ex = pg.locator('.ok-item.open .ex')
                check(await ex.count() == 1, 'card without a clip shows the animated explainer')
                await ex.locator('button[aria-label="Next step"], button[aria-label="Sonraki adım"]').click(); await pg.wait_for_timeout(150)
                check(await ex.locator('.ex-dots i.on').count() == 2, 'explainer steps forward on Next')
                # open-ended practice: write, check against the rubric, override a tick, finish one item
                await pg.goto(URL + '#/okuma/explain/all/all'); await pg.wait_for_timeout(500)
                await pg.fill('#op-text', 'Kitaba göre bu bir olasılıktır; bağlama ve temel çizgiye bakmak, başka bir açıklama olabilir mi diye sormak gerekir.')
                await pg.locator('.op .btn.primary').click(); await pg.wait_for_timeout(200)
                boxes = pg.locator('.op-rub input[type=checkbox]')
                check(await boxes.count() == 4, 'open answer is scored on a 4-point rubric')
                check(await pg.locator('.op-rub input:checked').count() >= 3, 'a calibrated answer with context and a check earns the matching ticks')
                await boxes.nth(0).click(); await pg.locator('.op-res .btn.primary').click(); await pg.wait_for_timeout(200)
                st = await pg.evaluate("JSON.parse(localStorage.getItem('bell-method-v1')).qa.open")
                check(len(st) == 1 and 0 <= st[0]['score'] <= 4, 'rubric score is saved')
                # skill tree shows explicit mastery criteria
                await pg.goto(URL + '#/lab/tree'); await pg.wait_for_timeout(400)
                check(await pg.locator('details.crit').count() >= 5 and await pg.locator('details.crit li').count() >= 10, 'skill tree lists checkable mastery criteria per skill')
                # A/B player: pick two clips from the archive
                await pg.goto(URL + '#/videos'); await pg.wait_for_timeout(500)
                await pg.click('.vl-actions button:has-text("A/B")')
                await pg.locator('.vt-main').nth(0).click(); await pg.locator('.vt-main').nth(1).click(); await pg.wait_for_timeout(500)
                check('/videos/ab/' in pg.url and await pg.locator('.ab-cell').count() == 2, 'A/B compare opens two clips side by side')
                # AI mentor: no key → explains; with a dummy key the request is intercepted (mocked, no real API call)
                await pg.goto(URL + '#/mentor'); await pg.wait_for_timeout(400)
                body = (await pg.text_content('body')).lower()
                check('api' in body and ('key' in body or 'anahtar' in body), 'mentor explains that it needs an on-device key')
                sent = []
                async def fake(route):
                    sent.append(route.request.post_data)
                    await route.fulfill(status=200, content_type='application/json', body='{"content":[{"type":"text","text":"MOCK: üç alternatif açıklama. Kaynak: test"}]}')
                await pg.route('https://api.anthropic.com/**', fake)
                await pg.evaluate("localStorage.setItem('bell-lexicon-key','dummy-test-key')")
                await pg.reload(); await pg.wait_for_timeout(400)
                await pg.locator('.mentor-modes button').nth(2).click()
                await pg.fill('.mentor-in textarea', 'Kollarını kavuşturdu, sanırım savunmada.')
                await pg.click('.mentor-in button'); await pg.wait_for_timeout(600)
                import json as _j
                req = _j.loads(sent[0]) if sent else {}
                check(bool(sent) and 'DEVIL' in req.get('system', '') and 'CARDS:' in req.get('system', '') and 'not a lie detector' in req.get('system', ''), "devil's-advocate request carries mode, cards and the no-proof rule")
                check('MOCK: üç alternatif' in (await pg.text_content('body')), 'mentor shows the (mocked) reply')
                await pg.unroute('https://api.anthropic.com/**')
                await pg.evaluate("localStorage.removeItem('bell-lexicon-key')")
                # Observation Gym runs inside the shared exercise shell
                await pg.goto(URL + '#/gym/schulte'); await pg.wait_for_timeout(400)
                await pg.locator('.sticky-cta button').click(); await pg.wait_for_timeout(300)
                bar = pg.locator('.xs-bar')
                check(await bar.count() == 1 and await bar.locator('button:has-text("Restart"), button:has-text("Yeniden")').count() >= 1 and await bar.locator('button:has-text("Pause"), button:has-text("Duraklat")').count() == 0, 'gym game uses the shell: restart, no pause for timed games')
                await pg.keyboard.press('h'); await pg.wait_for_timeout(150)
                check(await pg.locator('.xs-hint').count() == 1, 'H shows the how-to hint inside a gym game')
                await bar.locator('button').last.click(); await pg.wait_for_timeout(200)
                check(await pg.locator('.sticky-cta').count() == 1, 'Quit returns to the game intro')
                # rollback: restore snapshot
                await pg.keyboard.press('Escape')
                await pg.goto(URL + '#/settings'); await pg.wait_for_timeout(300)
                await pg.click('button[title="Restore this snapshot"]'); await pg.wait_for_timeout(100)
                await pg.click('button[title="Restore this snapshot"]'); await pg.wait_for_timeout(300)
                st = await pg.evaluate("JSON.parse(localStorage.getItem('bell-method-v1'))")
                check(len(st['predictions']) == 2 and st['predictions'][1]['outcome'] is None and st.get('schema') == 2, 'rollback restores the v1 data (re-upgraded in place)')
                check(not errs, f'[d] no page errors during interactions' + (f': {errs[:3]}' if errs else ''))
            await pg.close()
        await b.close()
    print('FAILS:', len(fails))
    sys.exit(1 if fails else 0)
asyncio.run(main())
