# Garage cloud save — standalone Cloudflare Worker + Static Assets

Source candidate, not deployed. The Worker serves the same v15 cloud-save API
alongside the game's public static build. Static model and image files use
Cloudflare's asset-first path, not a dynamic request. Only `/v1`, `/v1/*` and
`/health` run the Worker first. No paid services, account changes, provider
ingress rules or CAPTCHA handling outside the game are configured.

## API contract

For the configured final exact Worker origin, endpoint `/v1/garage`.
`GET /health` returns the worker's health, not saved data.

* `POST /v1/garage` (no Authorization), body the **raw** v15 snapshot JSON,
  with the one-time token from the Turnstile widget in header
  `X-Garage-Turnstile`. 201 `{token,revision:1,snapshot}`. The secret returned
  once is the garage key, distinct from the Turnstile challenge.
* `GET /v1/garage` with `Authorization: Bearer <garage-token>` returns 200
  `{revision,snapshot}`.
* `PUT /v1/garage` with the same Authorization and JSON
  `{revision,snapshot}` returns 200, or 409
  `{error:"conflict",revision,snapshot}` when current revision differs. The
  client merges and retries with the returned revision; no stale overwrite.
* `DELETE /v1/garage` authenticated returns 204. Unknown/deleted keys 401.
* Other errors: invalid/missing Turnstile 400
  (`challenge_invalid` / `challenge_required`), unable to contact verification
  service or invalid secret 503 (`challenge_unavailable`), invalid shape 400,
  too large 413, non-JSON writes 415, rate limit 429 with `Retry-After` in
  seconds, service unavailable or capacity 503.

Authenticated operations **never** require Turnstile. Only POST creates are
challenged. Preflight allows X-Garage-Turnstile only for POST. A challenge is
consumed before reading the JSON request; if a create fails afterward,
reset the widget and generate another fresh challenge rather than reusing it.
Network errors must preserve local state, not silently generate duplicate
backups, and not erase or trim the saved collection.

Snapshot contract unchanged (all seven recipe keys required):
```json
{
  "schema": 1,
  "records": [
    {
      "id": "09f8ce32-51f0-4779-bb55-359fb944eaab",
      "recipe": {
        "name": "boxy-off-roader",
        "color": null,
        "wheels": {"front":"original","rear":"mud"},
        "extra": [],
        "door": "original",
        "stickers": [],
        "spray": []
      },
      "created": 1800000000000
    }
  ],
  "completed": [0],
  "storyDone": ["quarry"],
  "current": {
    "name": "boxy-off-roader",
    "color": "#aabbcc",
    "wheels": {"front":"original","rear":"mud"},
    "extra": ["rack"],
    "door": "original",
    "stickers": [],
    "spray": []
  }
}
```
`current` is optional. Sticker entries `{kind,mesh,pos,normal,size}`; spray
dabs `{n,p,i,m,c}` follow the existing browser renderer's 3D surface-coordinate
contract. Names/selection IDs are short safe identifiers. Duplicate IDs in a
collection are rejected. Maximum 120 records, 1600 dabs and 24 stickers per
recipe, 1,572,864 UTF-8 bytes serialized snapshot (1.5 MiB), and request
envelope up to 512 extra bytes. The cap remains below Cloudflare's documented
2,000,000-byte per-string or per-row limit
(https://developers.cloudflare.com/d1/platform/limits/).

## Deployment prerequisites (owner action, no credentials committed)

1. Remain on **Workers Free** and **Turnstile Free**. Use one Worker with
   Static Assets and one D1 database. Create or choose the final workers.dev
   name (for example `garage.<account-subdomain>.workers.dev`, exact result to
   be confirmed). Supply it as `FRONT_ORIGIN` in `wrangler.toml`, exact HTTPS
   origin with no slash. Disable preview URLs or leave API rejecting them.
2. Select/create D1 `garage-saves` and put the real database UUID in the
   placeholder in `wrangler.toml`. No OAuth and no GitHub credentials here.
3. Create a **Managed** Turnstile widget, Free plan, allowed hostnames exactly
   the final Worker hostname and `tenderfire.github.io` only if GitHub Pages
   fallback is required. Add `my-garage-workshop.tfirepp.chatgpt.site` only if
   intentionally keeping old Sites as a creation front against the new API,
   and set `ALLOW_OLD_SITES_ORIGIN="true"` in the Worker. Keep false by
   default. Do not select "Any hostname." Configure front end with the
   public sitekey and render action `garage-create` (not a different action).
   For the secret, use the protected Cloudflare dashboard input or interactive
   `npx wrangler secret put TURNSTILE_SECRET`; never print or commit it.
4. Copy agreed public game build output from its `dist/` into `public/` of
   this project; do not copy private GLBs, development screenshots, cloud
   backups, Git metadata or secrets into static assets. `public/index.html`
   must exist, built config uses same-origin /v1/garage when hosted here.
   The public frontend sitekey is not sensitive. GHP fallback uses the exact
   deployed Worker origin. Do not deploy the intentionally empty placeholder.
5. Apply D1 migrations in numeric order using Wrangler. The first two are the
   same v15 schema; 0002 adds consumed Turnstile digest table/index. Local
   test (separate local DB): `npx wrangler d1 migrations apply garage-saves --local`.
   Remote only with owner approval, then deploy:
   `npx wrangler d1 migrations apply garage-saves --remote`;
   `npx wrangler deploy`. The real credential and exact account stay with owner.
6. Verify published home loads from the new URL and actual game model assets
   return correctly, then do an actual one-time challenge from the adult UI,
   create synthetic backup, GET it, wait 1200 ms and PUT, reproduce stale PUT
   409, verify GHP origin only if intentionally retained, and finally DELETE
   the synthetic backup. Test same-origin GET with no Origin header. Ensure
   test secrets and tokens are never printed or placed in URLs.

See primary docs:
* Asset routing/binding: https://developers.cloudflare.com/workers/static-assets/binding/
* Wrangler migration setup: https://developers.cloudflare.com/d1/reference/migrations/
* Turnstile validation: https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
* Free plan and hostname limits: https://developers.cloudflare.com/turnstile/plans/
* Free CPU: https://developers.cloudflare.com/workers/platform/limits/
* Static asset billing: https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/
* D1 pricing: https://developers.cloudflare.com/d1/platform/pricing/

## Security & free-tier constraints

Token is exact opaque `g1_` + 43 URL-safe base64 characters (server-generated
256-bit secret). Store it safely; anyone who obtains it may own that backup.
No password recovery and this is not end-to-end encryption. The database
stores only a SHA-256 digest of the random key, snapshot and revision/timestamps.
No models, thumbnails, cookies, user identity, GitHub credentials, IP or device
IDs are collected. A recipe may identify a separately installed private
model, not contain the GLB. Neither key nor snapshot is sent to another
service. HTTPS and Authorization, not URL query strings/cookies. Responses
are never cached. No application request, token or DB exception logging.

Turnstile Siteverify receives **only** secret and challenge, not the snapshot
or garage key, nor a remote-IP parameter. The browser's official Turnstile
widget/service processes traffic according to the provider's privacy terms;
the app itself does not collect extra tracking data. Verification must succeed
for the exact requesting front hostname and action `garage-create`; the
provider imposes five-minute freshness/single-use, and the Worker checks
timestamp/action/hostname and atomically claims each challenge hash in D1.
It retains a digest for five minutes and prunes expired digests on subsequent
verified creates. No original challenge token is stored. Failures are closed.

CORS permits exact configured Worker origin and `https://tenderfire.github.io`,
and old Sites only when explicitly enabled. The API destination host must be
the exact configured Worker origin; same-origin requests may omit Origin.
CORS is not an authentication boundary and nonbrowser traffic can forge Origin.
No user identification or third-party tracking is added. No provider ingress
rate-limiter is configured by this source. Anonymous public service still has
potential distributed request-volume DoS/quota exhaustion; Turnstile and quota
add practical abuse resistance, not a complete network firewall.

Limits: 20 verified creation attempts per fixed UTC hour, 250 active
garages, 1200ms between successful updates to one garage, with atomic revision
CAS. A verified challenge may consume a creation slot even if malformed JSON
or a later DB/capacity error prevents the backup. Deleting a backup doesn't
reset the quota. Capacity is less than 400 MB snapshot bytes. Deletion removes
the active record but provider Time Travel/history may persist temporarily.

Cloudflare documents 100,000 dynamic Worker requests/day and 10 ms **CPU**
per invocation on Workers Free. Matched asset requests are free and unlimited;
because only API routes are Worker-first, game downloads do not consume dynamic
invocations. D1 has separate daily read/write/storage limits on Free; exhausting
them causes errors rather than an automatic Paid upgrade on a Free account.
Large snapshots can hit the 10ms CPU cap even when under the 1.5 MiB schema limit;
this is not proven on real Workers hardware. To reduce server work, header-based
Turnstile and indexed bearer validation precede large JSON reads; serialization
is reused for GET/write/409, where possible. Measure real deployed normal
and worst-case spray snapshots and retain all device-local data on failure.
Do not enable Paid features or claim a guaranteed maximum-sized sync without
that measurement.

## Migrating v15 D1 backups

The existing `garages` and `creation_quota` table schemas and token digest
algorithm are unchanged. If same account/database binding can be reused, apply
0002 and preserve rows directly. If existing Sites-managed D1 is a different
database/account and owner has authorized both source extraction and target
import, stop old writes during cutover; privately export **data only** of
`garages` and `creation_quota`, not auth or unrelated data, from source D1,
apply migrations to new D1, import rows (maintain key_hash/snapshot/revision and
timestamps exactly), reconcile counts and a synthetic/test key, then switch
frontend endpoint. Follow the D1 import/export guide
https://developers.cloudflare.com/d1/best-practices/import-export-data/.
For large rows use supported D1 bulk-import/bound-parameter flow rather than
assuming an inline SQL INSERT >100 KB works. Export files are sensitive
recipes/digests and must not enter frontend, repository or logs; remove
temporary transfer after verifying. Source exportability is not established by
this candidate; if provider will not give access, owner can restore their
local recipe snapshot to a new backup with new key, but old keys cannot
magically carry over. Do not silently drop existing backups or switch stores
without checking. The existing browser collections remain local and should
remain intact until successful confirmed migration.

## Local checks

`npm test` (Node 24) executes actual migrations and API SQL through local
SQLite as a minimal D1 adapter, with fake Siteverify; checks CRUD, CAS under
concurrent requests, strict shape/size, CORS, digest-at-rest, quota, challenge
failures/hostname/action/timestamp, local replay, pruning, no challenge for
authenticated operations, and asset fallback. `npm run check` checks Worker
syntax. This is not a real Cloudflare deployment or proof of CPU runtime cost.

Deployment config now pins account, actual Worker name/origin and Wrangler 4.177.0. Runtime secret name is declared via `secrets.required` (value is not in repository). Create the existing Worker shell and set its encrypted secret first, then connect Git integration. Subsequent Wrangler deploys preserve secret values. Never run deploy with secrets printed or in arguments.

## v17 public exhibition (independent from personal backup)

Apply only `migrations/0003_gallery.sql` as an additive migration **before** deploying
the new Worker. It creates `gallery_authors`, `gallery_entries`, indexes, and
`gallery_publish_quota`; no change to the personal cloud-save tables or existing
keys. Deploy the changed Worker and assets together to Cloudflare; then copy the
same changed public files to GitHub Pages static main. Existing model gateway
and production secrets are unchanged. The existing managed Turnstile widget
supports both exact configured hostnames and distinct action `garage-publish`.
Real Siteverify is needed only for a new intentional publication, not reading,
copying, personal play, or existing author edits/deletes.

Public API: `GET /v1/gallery?limit=12&cursor=…` returns compact card summaries
(max 12); `GET /v1/gallery/<uuid>` returns a full public recipe. `POST
/v1/gallery` body `{recipe}` with one valid `X-Garage-Turnstile` proof,
optional existing `Authorization: Bearer ga1_…`, returns the published entry
and, only for the first publication, a random 256-bit author key.
`GET /v1/gallery/mine` authenticates by that key, lists own cards.
`PUT /v1/gallery/<uuid>` {revision,recipe} and `DELETE` require ownership;
PUT compares revision atomically. No author name/secret in public reads.
The author key is stored locally, separately from any personal backup code;
clearing browser data or changing origin loses this authority, so public
collections can still be browsed and copied but their original entries are
not editable from that new browser/origin. Administrator moderation is via
owner-authorized D1 dashboard on the specific entry ID, with no public admin
credential or endpoint.

Public recipe validation shares the fixed catalog of 45 public vehicles and
allowed compatible wheel/door/equipment IDs, fixed whole-body palette, and
up to 24 fixed sticker designs. Mesh names are generated from the actual
public GLTFLoader model surfaces and actual supported door variants; finite
bounded vectors, normalized unit normals and bounded decal sizes are checked,
then coordinates are quantized. No arbitrary names, strings, images, files,
private models, cloud contents, or free-form paint are accepted. Free spray
remains in the original personal recipe, and the adult UI explicitly identifies
this limitation. The public list uses compact base thumbnails + color chips
and a fetched detail; the copy in the workshop reconstructs the 3D published
configuration, and is saved as a new independent personal record. Source
thumbnails are browser-local only, never sent to the public API.

Limits: 16KiB per public recipe, 250 active entries overall, up to 20 per
author, 1000 lifetime author digests (manual moderation if reached),
30 verified publication attempts/hour globally, per-entry update interval
1.2s. CORS is exact origin-based but not itself auth. Queries parameterized,
Turnstile verification/replay protection reused, and no new private fields in
public responses. The free request quota remains finite; distributed public
read/verification traffic can still exhaust it, and there is no promise of
availability under deliberate distributed abuse. No paid services enabled.

Local verification: `npm test` (18 cases) and `npm run check`.
