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
New versions are published under **Releases** in this repository
(https://github.com/yazgac97-afk/bell-method/releases).
Open the latest release while signed in to GitHub, download `BellMethod-<version>.apk`
and install it over the old app. The Windows build is attached as
`SherlockGym-<version>-Windows.zip`.

The signing seed (`android/signing_seed.txt`) is deliberately not in this repository.
