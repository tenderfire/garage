# Real browser fleet animation audit

This QA-only runner serves the actual checkout through a synthetic HTTPS origin in Playwright. It aborts every other origin and never uses real cloud saves or authorization. Observation code is appended to browser responses; the production files and action implementations remain unchanged. All actions are routed through visible UI buttons or actual pointer hit tests. The private variants are deliberately excluded. This is not a physical-device test.

For one vehicle:
```sh
npm install --no-save --no-package-lock playwright
npx playwright install chromium
QA_IDS=atlas-planet-lab QA_SMOKE=1 node qa/fleet-motion-browser.mjs
```

Omit QA_SMOKE for every advertised accessory; QA_SHARDS=11 QA_SHARD=0..10 splits the 55 public IDs into fixed groups of five. QA_PORTRAIT=1 uses 390×844 and real touch taps; QA_REDUCED=1 requests reduced motion. QA_MISSIONS=1 starts the nine actual story missions in separate profiles and explores reachable mission targets via pointer events. Ordinary browser animation durations are not accelerated. QA_MOTION_SCALE=3 is an explicitly test-only longer interpolation duration for representative visual capture, not performance evidence. QA_IDLE_MS can extend the idle wait for slow software renderers.

Each operation has a separate end screenshot, up to the configured number of rendered intermediate JPEGs plus important stable operation phase screenshots (raised support, removed tyre, open panel, mounted part), JSON frame poses and a report. Support diagnostics raycast from actual visible chassis lift pads (including four-pad and two-post rigs) toward the vehicle, distinguish wheel geometry, and note unsupported airborne frames. Candidate path-direction discontinuities are diagnostic hints, not definitive visual collision failures. Occluded or missing controls remain failures or explicit coverage gaps. Stable phase images are not mid-motion samples. Slow software-rendered frames can skip animation intervals; these gaps remain unverified. A frame with no image is not visually reviewed; screenshots require human review. Tests use generated state and test decorations, then real local save/reload. Missions report stage progress and completion without directly invoking target callbacks.

Aggregate extracted artifact directories with:
```sh
node qa/fleet-motion-aggregate.mjs <dir> [<dir>...]
```

QA branches used separate smoke, fleet and targeted workflows; temporary workflows are deliberately not installed on the production branch. Do not treat a successful diagnostic job as release approval. Inspect individual report.json findings and contact-sheet evidence and explicitly record unchecked cases.

For follow-up of timed-out or failed shards, do not restart completed models:
```sh
node qa/fleet-rerun-plan.mjs <extracted fleet artifact directories...>
QA_IDS=atlas-planet-lab QA_ONLY=jack-wheel-suspension,lift-wheel-suspension QA_STRICT=1 node qa/fleet-motion-browser.mjs
QA_MISSIONS=1 QA_MISSION_IDS=expedition QA_STRICT=1 node qa/fleet-motion-browser.mjs
```
The planner distinguishes missing coverage from numerical support failures and is intended for same-commit artifacts. Recheck changed mechanisms on a newer candidate; do not combine unrelated commit evidence into a false all-vehicle pass. Mission target discovery checks opaque scene geometry, and screenshot capture failures are recorded independently from action progress.
