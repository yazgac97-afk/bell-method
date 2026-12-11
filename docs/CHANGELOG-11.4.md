# Sherlock Gym 11.4 — Autospreader workstation themes

The two Spreader themes now follow the "Autospreader Trading Workstation" spec.

## Autospreader (dark): the spec's exact colours
- Surfaces: workspace #101215, panel #16191D, inset #121418, panel header #1C2025, toolbar #1B1E23, table header #20242A,
  zebra row #191C21, hover #242A31, pressed #2B333D, selected row #182C37 (hover #1E3745), floating #252A31, dialog #1E2228,
  scrim rgba(0,0,0,0.60).
- Borders and grid: divider #23272D, control border #353C46, strong divider #4A5563, scrollbars #14171B / #3D4652 / #556171.
- Text: #E8EDF2 / #BEC7D2 / #99A4B2, placeholder #858F9D, disabled #697380, text on fills #101215.
- Semantic sets (foreground / tint / border): focus #73CDEB, bid #73B8F0, ask #F2AC77, positive #76D7A0, warning #F1C56A,
  error #FF939B, working #B9AAFA.
- One deviation: control outlines use #697380 (also from the spec) instead of #4A5563, because #4A5563 does not reach the
  3:1 non-text contrast the spec also asks for.

## Autospreader Light (white)
- The spec has no light palette, so this one is derived: the same hues, darkened so text and controls pass WCAG AA on white.

## Typography, geometry, density
- Inter for interface text, with tabular and lining numerals in grids. IBM Plex Mono for symbols (FX pairs, train numbers) and row numbers.
- Pointer desktops: 12/16 text, 11/14 semibold column headings, 13/18 semibold panel titles, 28 px buttons and inputs,
  24 px table rows, 28 px header rows, 8 px cell padding.
- Phones keep 14 px body text and 44 px touch targets; the spec allows rows to grow for accessibility.
- Corners: 4 px panels and inputs, 6 px dialogs, 3 px status labels.
- No shadows except the overlay shadow (0 8px 24px), no gradients, a 2 px cyan focus ring with 2 px offset, and a 2 px cyan left edge on the selected item.
- The text-size and font choices in Settings → Typography still win.

## Observation Lab tables
- Bid columns are blue and ask columns orange, headers included. Signed change is green or red and keeps the + or − sign.
- Best bid and best ask are marked on level 1 of the order book.
- An em dash replaces missing values. FX and order-book tables carry a SIM label, because they are generated quotes.

## Math
- Glossary formulas are now typeset with KaTeX instead of plain text: the Brier score, the posterior odds, and the likelihood ratio.
  Every symbol is defined.

## Checks
- tokens.py: 0 contrast failures. npm test 54/54. e2e, fold11, e2e11, routes11 and obs11: 0 failures each.
- axe-core: 0 violations on 48 routes for Autospreader at 1440 and 390 px, and Autospreader Light at 1440 and 820 px.
- Android: same package and key as 11.3, so it installs over 11.3 and keeps your data.
