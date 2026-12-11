# Sherlock Gym 11.3 — Spreader theme + Weeks 4–5

## Spreader theme (TT Autospreader look)
- New default theme **Spreader (TT Autospreader)**: black canvas, #212121 panels, teal accent #51DADC, petrol selection #183D50, light grey text. The palette comes from the Trading Technologies site CSS (the same palette used in the VERAY "Spreader" theme).
- Light partner **Spreader Light**: white panels, dark teal #1A8284 accent (#136466 for accent text, so it passes 4.5:1).
- Both are in Settings → Appearance; the header sun/moon button flips between the two.
- Roboto for the interface and Roboto Condensed for headings, tables and kicker labels (bundled offline via @fontsource; nothing loads from the network). Tabular numbers everywhere.
- Tighter corners (2–6 px), uppercase table headers, and bid/ask tinting in Observation Lab order-book and FX tables.
- Existing installs switch to Spreader once (`settings.themeV113`); after that any theme you choose stays.
- Contrast: tools/tokens.py reports 0 failures; axe-core found 0 violations on all 48 routes (Spreader 1440 px and 820 px, Spreader Light 390 px).

## 14 new paintings — Weeks 4 and 5
The programme grows from 21 to 35 days. Each day has its own painting, a focus rule, a field assignment and museum notes paraphrased from the linked sources (EN + TR).

**Week 4 — Reading a room**
1. Vermeer, *Woman Holding a Balance* (NGA Washington) — Objects
2. de Hooch, *The Courtyard of a House in Delft* (National Gallery) — place: 15 facts, 3 inferences
3. Vermeer, *The Art of Painting* (KHM Vienna) — Clothes
4. Steen, *The Merry Family* (Rijksmuseum) — Hands
5. Metsu, *Woman Reading a Letter* (National Gallery of Ireland) — Posture
6. Vermeer, *The Love Letter* (Rijksmuseum) — Face
7. Bruegel, *Peasant Wedding* (KHM Vienna) — Week 4 test

**Week 5 — Deceit and persuasion**
1. Caravaggio, *The Cardsharps* (Kimbell) — Hands
2. Caravaggio, *The Fortune Teller* (Louvre) — Face
3. Dou, *The Quack* (Boijmans) — Speech
4. Follower of Bosch, *The Conjurer* (Saint-Germain-en-Laye) — Posture
5. Hogarth, *Marriage A-la-Mode 1: The Marriage Settlement* (National Gallery) — Clothes
6. Fedotov, *The Major Makes a Proposal* (Russian Museum, author's version) — baseline
7. Repin, *They Did Not Expect Him* (Tretyakov) — Week 5 test

The Art Observation Studio picks up all 35 paintings automatically. Stats reads the newest weekly test (post5 → post).

## Tests
- New `tests/modules.test.mjs`: 5 weeks × 7 days, 35 distinct Commons files, notes and sources on every day, weekly tests post…post5.
- npm test 54/54; e2e, fold11, e2e11, routes11 (35 artworks, 118 routes), obs11: 0 failures each.
- Note: the build sandbox cannot reach Wikimedia Commons, so the paintings were not loaded during testing. The file names were checked against Commons file pages via web search.

## Android install (important)
- The signing seed used for 11.0–11.2 was lost when the build machine was replaced, and a signing key cannot be recovered from a published APK.
- 11.3 therefore ships under a new package id, `com.erayyazgac.sherlockgym`, with a new key (cert SHA-256 `7c4139dd…0681`). It installs **next to** the old app; nothing is overwritten or deleted.
- To move your progress: open the old app → Settings → Data & backup → copy the backup; open the new app → Settings → Data & backup → paste/restore. When everything is there, you can uninstall the old app yourself.
- Windows is unaffected: the installer still uses %LOCALAPPDATA%\BellMethod, so progress carries over.
