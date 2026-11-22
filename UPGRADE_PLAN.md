# Sherlock Gym / Bell Method 2 — Ultimate Edition upgrade

## Audit (21 Nov 2026, version 8.16)

Stack: Preact 11 + Vite 8, single inlined `www/index.html`; Android via Capacitor (`android/build_apk.py`), Windows via `desk/SherlockGym` wrapper. ~11.7k lines in `src/`.

### Storage (localStorage key `bell-method-v1`, never renamed)

| key | type | written by |
|---|---|---|
| version, settings{startDate, theme, lang, sound, …} | object | store.js, More.jsx |
| days{wNdM:{core, special, lessons}} | object | Day, drills |
| paintings, people, predictions, tests, baselines, spaces | arrays | Painting, People, Predict, Logs |
| reviews{date:text} | object | Review |
| gym{drillId:[{t, score…}]} | object | Gym, GymMore, GymPlus |
| lab, okuma, quests, badges, extras, annos, ogrenci, scene, kume, gaze | objects | Lab, Okuma, game.js, extras.js, Gaze… |

Images live in IndexedDB (`idb.js`): board photos, AI-read frames, video thumbnails.

### Features found in code
Daily program (Day/Week/Home), painting/people/prediction/evening review drills, Brier + calibration (Stats), Observation Gym (Gym/GymMore/GymPlus drills), case files + skill tree + smart review (Lab), book modules (Pease, Etkili, 6MX, Ekman, Pandora, NLP), cards + tests (Okuma), Higgsfield clip archive (Videos, 538 clips), gaze lab (Gaze), 3D scene (Scene), AI reading (AiRead, Claude API key on device), photo board, lexicon (5 languages), palette + shortcuts, trophies, TR/EN, dark/light/system.

## Data safety (done in 9.0)
- `src/migrate.js`: schema 1 → 2. Snapshot of the raw v1 store into `bell-method-backup-v1` before migrating; census check (no record count may drop); validation; refuses and keeps the old data on any error.
- Rollback: Settings → Data safety lists snapshots and restores one.
- Tests: `node --test tests/*.test.mjs`.

## Roadmap status
| Phase | 9.0 vertical slice |
|---|---|
| 1 Audit + data protection | done |
| 2 Design system | 4 tones (Midnight, Graphite, Light, Sepia) |
| 3 Navigation + shortcuts | new 18-section sidebar, Command Center, remappable keys, quick entries |
| 4 Exercise engine | shared ExerciseShell (start/pause/resume/restart/skip/hint/next/review/quit) used by the new labs and, since 9.1, by all 23 Observation Gym games (timed games have no pause so times stay honest) |
| 7 Bayes + prediction lab | Bayesian Reasoning Lab, Prediction & Calibration lab (Brier, Murphy decomposition, reliability diagram, multiclass) |
| 8 Gaze reframing | observation → source claim → research status → context → next question |
| 5 Art Observation Studio (9.1) | 7 phases: observe (timer) → record fact/interpretation + zoom pins → reconstruct from memory → hypotheses with probabilities → museum notes + sources → compare → reflect |
| 6 Media player (9.1) | ¼×/½×/1× speed, ±1 frame step, scrubber |
| 17 Analytics terminal (9.1) | 12-week heatmap, rolling accuracy (gaze, live reading), Bayes error, Brier, studio catch rate, response time, Bayes error taxonomy, per-game volume; empty data shown as empty |
| 9 Case files (9.1) | evidence → 100 points spread over 4 competing explanations → multiclass Brier, alternative explanation, "what would change my mind"; report states that behaviour is not proof of hidden intent |
| 10 Skill tree (9.1) | explicit mastery criteria per skill: 80% of book cards, ≥10 clip answers, ≥80% on the last 10, practised in the last 14 days |
| 6b A/B player (9.1) | two clips side by side on one clock: shared speed, frame step and scrub (/videos/ab/A/B) |
| 13 AI mentor (9.1) | 5 modes: Explain, Socratic, Devil's advocate, Debrief (own records), Training coach (own mastery data); answers grounded in book cards with sources; key stays on device. Tested with an intercepted (mocked) API response only, not against the live API |
| 12 Builds | APK + Windows zip |

Next slices: verify on device (Android APK, Windows), then feedback-driven polish.
