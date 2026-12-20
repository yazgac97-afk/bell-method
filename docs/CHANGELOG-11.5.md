# Sherlock Gym 11.5 — answer-aware review, quick sessions, keyboard flow

Package `com.erayyazgac.sherlockgym`, version code 51. Storage, the signing process and import of old backups are unchanged.
The full table of screens and test results is in `docs/TAKIP-11.5.md`.

## Observation Lab: the review explains your answer, from the table itself
- A wrong number is traced to the cell where it actually was. Example: "Doğru cevap 600 lot. 1.200 lot bir üst satırdaki 98,25 fiyatına aitti."
  - The answer cells are marked as before.
  - The cells you confused get a thin dashed outline, which screen readers announce as "your answer was here".
  - If the number is nowhere in the table, the explanation says exactly that. Causes are never invented.
- A wrong choice shows the value of the row you picked next to the value of the correct row.
- Two new buttons for each missed question:
  - "Practise the same skill": three new tables at the same level with only that kind of question.
  - "Review the first question": the exact same table again.
- A summary closes the side session and leads back to the original review.
- First attempts, exact replays and transfer questions are stored separately (`att`). Only first attempts move the adaptive level.
- Each answer is stored as one of: answered, blank, invalid, skipped, "I don't know" (new button), or time ran out.
- Ties in "highest / lowest" choice questions accept every tied choice.
- Numbers are written the way the training language writes them: 1.200 and 98,30 in Turkish; 1,200 and 98.30 in English.
  - This covers tables, questions, explanations and percentages (%75 in Turkish).
  - Typed answers are read in either format.
  - Fixes "[object Object]" in statement-rebuild questions.
- On a phone, the review scrolls the table to the first missed answer.

## Keyboard
- 1–4 choose an option; Enter submits; Enter ends the observation.
- Typing "600" never submits on the "6".
- A second Enter within 300 ms, or a held-down Enter, is ignored.
- The app's digit shortcuts no longer switch screens during an exercise.
- The auto-continue countdown pauses when focus moves into the review.

## Today and the command palette
- One dominant start button at the top: continue the open lab session, otherwise today's painting, otherwise the next daily drill.
  - On a 390×860 phone it ends at 337 px.
  - The other big buttons on the page are now secondary.
- Quick sessions: Order book · 5 min, FX quotes · 5 min, Scene · 5 min.
- The command palette offers these sessions and "My mistakes". Searching without Turkish letters ("yanlislarim") works.

## Fixes
- The floating Aa→ button no longer sits on a control. It moves to the other side, or steps aside (still on L and in the palette). Fixes "Kaydı kaydet" on the journal.
- Help page in Turkish: navigation labels and descriptions were English.
- Prediction dates follow the app language, with the year ("Cmt 26 Ara 2026"). The date field shows a readout, because the native picker follows the phone's locale.
- Lab analytics: the "Smart review" action text wraps instead of being cut off. The legend uses %75+ in Turkish.
- "Back" and "Language" button labels, and the AI mentor title, are now in Turkish when the app is in Turkish.

## Tests
- `tests/reference115.test.mjs`:
  - Bayes 10 % with LR 4 → 30,77 %; the same evidence relayed three times → 30,77 %; three independent observations → 87,67 %.
  - Brier 0,04 / 0,64.
  - Number parsing, answer states, and the order-book explanation.
- `tests/accept115.py`: the reference flow and the palette, keyboard only, on a phone (folding 390↔820) and a 1440×900 window.
- `tools/inventory.mjs` counts every collection from the real data and checks the links between them.
