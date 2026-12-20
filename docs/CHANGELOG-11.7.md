# Sherlock Gym 11.7 — offline media, AI coach sheet, flexible plan

Package `com.erayyazgac.sherlockgym`, version code 53. Storage, signing and backup import are unchanged.

## Offline media (Settings → Downloads & offline)
- Two packs: the 35 paintings and the 757 behaviour clips. Each pack shows:
  - files on the device and their size, with a progress bar
  - used and free storage
  - Download / Pause / Resume download / Remove from device
- Every file is checked after download, and a file that fails the check is not kept. Paintings must decode as an image; clips must be MP4 files. Failed files are listed with the reason.
- Resume fetches only what is missing.
- Paintings in the Art Studio, the daily drills, the viewer and the annotator use the stored copy when there is one, so they show without a connection. Clips already did this.

## AI coach
- A coach button on:
  - every reviewed Observation Lab question
  - the Sherlock case report
  - Bayes practice answers
  - the calibration page
  - Observation Gym results
- It opens as a bottom sheet on phones and a side panel on wide screens. Esc closes it and focus returns to the button.
- Actions: What did I miss? · Find counter-evidence · Simplify this step · A new example of the same idea · Assess my level.
- What the coach receives:
  - the screen's data, the verified answer key and the attempt records
  - instructions that it has not seen the picture, must never contradict the answer key, and must say when the data does not contain something
- Without an API key, actions that can be answered from the data are answered on the device and labelled "Local explanation". The others are disabled, with a link to add a key.

## Today: a plan for the time you have
- "How much time do you have today?" offers 5, 10, 20, 30, 45 or 60 minutes.
- The plan puts what is due first: due predictions, then the skill your mistakes point to, then due card and clip reviews. Short sessions, a case, a Gym workout and a painting follow.
- The plan never goes over the minutes chosen.
- Started items are ticked.
- The plan is extra practice: it does not change the Bell programme day.

## Tests added
- `tests/media117.py`: download, verification, pause/resume, removal and offline display, with a simulated network.
- `tests/coach117.py`: the coach without a key and with a simulated API, on a phone and a window.
- `tests/plan117.py`: all six plan lengths, priorities, launching and the separate Bell day.
