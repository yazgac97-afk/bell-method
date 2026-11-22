# The Bell Method — Android app

Dark-theme training app: daily painting drill, people log, predictions, evening review,
week modules, Brier-score stats. Data stays on the phone (WebView localStorage).

## Weekly update
1. Add `src/modules/weekN.js` (copy week1.js) and register it in `src/modules/index.js`.
2. Bump `android/version.json` (`code` +1, `name`).
3. `npm install && npm run build:apk` → `dist/BellMethod-<name>.apk`.
4. Install over the old app: logs are kept.

`android/signing_seed.txt` derives the signing key. Keep it: without the same key,
Android refuses to update and the old app must be uninstalled (losing data).
No Android SDK needed: dex, manifest, resources and v2 signature are generated in `android/`.

## Downloading updates on the phone
Every new build is committed to the [`apk/`](apk/) folder of this repository:
`BellMethod-<version>.apk` (Android) and `SherlockGym-<version>-Windows.zip` (Windows).
On the phone, open the file in the GitHub app or in the browser while signed in, tap
**Download raw file**, then install it over the old app (same signing key, data is kept).

The signing seed (`android/signing_seed.txt`) is deliberately not in this repository.
