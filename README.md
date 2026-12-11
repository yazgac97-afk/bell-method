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

**11.3 note:** the 11.2 seed was lost with the old build machine. From 11.3 the app uses a new
package id (`com.erayyazgac.sherlockgym`) and a new key, so it installs next to the old
`com.erayyazgac.bellmethod` app instead of failing as an update. Move your data with
Settings → Data & backup (copy the backup in the old app, paste it in the new one).
A private copy of the new seed was handed to the owner; later 11.x builds must use it.
No Android SDK needed: dex, manifest, resources and v2 signature are generated in `android/`.

## Downloading updates on the phone
Every new build is committed to the [`apk/`](apk/) folder of this repository:
`BellMethod-<version>.apk` (Android) and `SherlockGym-<version>-Windows.zip` (Windows).
Each version is also published automatically as a **GitHub Release** (workflow `.github/workflows/release.yml`,
run on every push to main when `android/version.json` has a new version). In the GitHub app: repository →
**Releases** → newest version → tap `BellMethod-<version>.apk`, then install it over the old app
(same signing key, data is kept). In a browser you can also open the file in `apk/` and tap **Download raw file**.

The signing seed (`android/signing_seed.txt`) is deliberately not in this repository.
