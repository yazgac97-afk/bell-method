# Sherlock Gym 11.6 — case hypotheses, a suggestion from your records, games and layout checks

Package `com.erayyazgac.sherlockgym`, version code 52. Storage, signing and backup import are unchanged.

## Sherlock cases: 100 points before and after every piece of evidence
- Before the first clip you spread 100 points over the four explanations.
- After each clip you update the split. The board shows the change from your previous split (+10, −5, ±0).
- The split is never adjusted for you. A total other than 100 is shown ("10 points too many") and blocks going on.
- The verdict starts from your last split.
- The verdict screen and the saved case report show a table of how each piece of evidence moved each explanation, plus one sentence per piece of evidence. Example: "Evidence 3 moved “Under stress — hiding something” by +20 points."
- All splits are saved with the case (`dists`).

## Mistake notebook and analytics: one suggestion, only when the records support it
- Example: "Son 20 yeni soruda 5 hata yaptın (1 tanesi cevapsız). 3 tanesinde komşu satırdaki değeri yazdın."
  - The button starts 3 minutes of the same skill.
- Only first attempts on new exercises count. Replays and same-skill drills do not.
- Tapping a number lists the attempts it rests on.
- With fewer than 8 new questions, or no dominant kind of mistake, the panel says so and offers a short session instead.
- Analytics now shows first attempts, exact replays and "new tables, same skill" separately.

## Calibration
- Every dot of the reliability diagram shows its n. A dot or a table row opens the predictions in that bin.
- Below 20 resolved reads a note says the diagram is too thin for a trend.
- The 10 %-bin grouping of the Murphy decomposition is explained.

## Keyboard during games
- While a game or an Observation Lab exercise is on screen, plain keys belong to it.
  - Digits no longer switch screens in the middle of a game (before, pressing 1 or 2 left the game).
  - Ctrl/Alt shortcuts and ? still work.

## Layout
- No sideways scrolling and no cut-off controls on 360 px phones, or at 125 % and 150 % display scaling (phone and 1440 px window).
- Fixed: the bottom bar's last item, settings selects, the shortcut list, Today's extra tiles, topic rows, game cards and studio cards.
- On very narrow screens the pin and context-panel buttons step out of the top bar.

## Other
- Observation Lab without an API key: explanations are labelled "Local explanation", with a link to add a key.
- The level line shows the observation time too.
- The Art Studio description said "seven paintings"; it now gives the real count (35).
  - A test checks every number in the page descriptions against the content.
- The shortcut list button reads "Change key" / "Değiştir" (it showed the noun "Değişim").

## Tests added
- `tests/cases116.py`: the case flow on a phone in Turkish and a window in English.
- `tests/advice116.test.mjs` and `tests/advice116.py`: the suggestion logic and panel.
- `tests/pageinfo116.test.mjs`: numbers in the page descriptions match the content.
- `tests/games116.py`: all 23 games × Easy/Medium/Hard. Each game is played to its result screen by a random-input bot on a fast-forwarded clock, then restarted with "Play again".
- `tests/layout116.py`: 51 screens at 360 px, 125 % and 150 %.
- `tests/leak116.py`: 21 exercises in a row with no growth in listeners, timers or media.
