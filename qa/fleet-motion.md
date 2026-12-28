# Real browser fleet animation audit

This QA-only runner serves the actual checkout through a synthetic HTTPS origin in Playwright. It aborts every other origin and never uses real cloud saves or authorization. Observation code is appended to browser responses; the production files and action implementations remain unchanged. All actions are routed through visible UI buttons or actual pointer hit tests. The private variants are deliberately excluded. This is not a physical-device test.

For one vehicle:
```sh
npm install --no-save --no-package-lock playwright
npx playwright install chromium
QA_IDS=atlas-planet-lab QA_SMOKE=1 node qa/fleet-motion-browser.mjs
```

Omit QA_SMOKE for every advertised accessory; QA_SHARDS=11 QA_SHARD=0..10 splits the 55 public IDs into fixed groups of five. QA_PORTRAIT=1 uses 390×844 and real touch taps; QA_REDUCED=1 requests reduced motion. QA_MISSIONS=1 starts the nine actual story missions in separate profiles and explores reachable mission targets via pointer events. Ordinary browser animation durations are not accelerated.

Each operation has a separate end screenshot, up to six rendered intermediate JPEGs plus up to six important stable operation phase screenshots (raised support, removed tyre, open panel, mounted part), JSON frame poses and a report. Support diagnostics raycast from actual visible chassis lift pads (including four-pad and two-post rigs) toward the vehicle, distinguish wheel geometry, and note unsupported airborne frames. Candidate path-direction discontinuities are diagnostic hints, not definitive visual collision failures. Occluded or missing controls remain failures or explicit coverage gaps. Stable phase images are not mid-motion samples. Slow software-rendered frames can skip animation intervals; these gaps remain unverified. A frame with no image is not visually reviewed; screenshots require human review. Tests use generated state and test decorations, then real local save/reload. Missions report stage progress and completion without directly invoking target callbacks.

Aggregate extracted artifact directories with:
```sh
node qa/fleet-motion-aggregate.mjs <dir> [<dir>...]
```

The GitHub workflow uses five smoke jobs on qa/fleet-motion-audit*, eleven fleet shards on qa/garage-service-polish*, with separate portrait and landscape mission jobs. Do not treat a successful diagnostic job as release approval. Inspect individual report.json findings and contact-sheet evidence and explicitly record unchecked cases.

For follow-up of timed-out or failed shards, do not restart completed models:
```sh
node qa/fleet-rerun-plan.mjs <extracted fleet artifact directories...>
QA_IDS=atlas-planet-lab QA_ONLY=jack-wheel-suspension,lift-wheel-suspension QA_STRICT=1 node qa/fleet-motion-browser.mjs
QA_MISSIONS=1 QA_MISSION_IDS=expedition QA_STRICT=1 node qa/fleet-motion-browser.mjs
```
The planner distinguishes missing coverage from numerical support failures and is intended for same-commit artifacts. Recheck changed mechanisms on a newer candidate; do not combine unrelated commit evidence into a false all-vehicle pass. Mission target discovery checks opaque scene geometry, and screenshot capture failures are recorded independently from action progress.

For a visually unobserved intermediate motion only, repeat that operation with QA_MOTION_SCALE=2. This slows the unchanged real animation callback to provide more software-rendered frames, and reports timingScale explicitly. It is not normal-duration performance evidence. Default normal motion remains 1. The planner lists missing true mid images and geometric review candidates separately from completed user actions.
