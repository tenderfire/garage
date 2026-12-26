# Garage — independent Cloudflare deployments

This `cloudflare` branch of tenderfire/garage keeps the public game/save Worker and approved public Static Assets, without credentials or private GLB files. GitHub Pages remains on `main` and is a static-only fallback. Main is not switched to new API until both Cloudflare Workers and live browser flows pass.

## Cloudflare Workers Builds (owner-authorized native Git connection)

Connect repository `tenderfire/garage` to the public game/save Worker; select production branch **cloudflare**, no previews. Encrypted runtime secret `TURNSTILE_SECRET` must exist before deployment. Its value is never in this branch, build variables or static assets. The optional personal-model gateway is maintained and deployed separately from private source, with its own restricted runtime configuration. This branch neither contains nor accesses that source. Wrangler 4.177.0 pinned in the package; Cloudflare install with Node 24 (build setting `NODE_VERSION=24`). `npm test` performs only local SQLite/JS checks; no network or production D1 writes during build. Native Workers Builds is available on Free (3,000 build minutes/mo per official current docs); no paid activation/subscription.

| Worker | Root directory | Build command | Deploy command | Include watch paths |
|---|---|---|---|---|
| `garage` | `garage-cf-cloud` | `npm test` | `npx wrangler deploy` | `garage-cf-cloud/**` |

Before first build, apply D1 migrations once in the existing authorized account using `npx wrangler@4.177.0 d1 migrations apply garage-saves --remote` from `garage-cf-cloud` (or same SQL migrations in D1 dashboard in order; record applied migration metadata if using subsequent CLI migrations). Existing UUID is pinned; no auto-resource creation. Later schema changes require manual approval/apply before code requiring them. Do not grant the build pipeline general D1 admin permissions just to deploy assets. Existing Worker runtime secret values are retained by Wrangler deployment, while tracked non-secret vars remain source of truth. No persistent user API token required for native integration. If manually using REST code update, explicitly preserve `secret_text` bindings using Cloudflare documented metadata rather than reading or re-creating secret values.

Live URLs: https://garage.tfirepp.workers.dev/ , https://garage-models.tfirepp.workers.dev/health and reserve https://tenderfire.github.io/garage/ . Frontend endpoints are public and static. User cloud save data and private model bytes are never in Git source. Docs and local source manifests supplied separately. On subsequent changes, update the Cloudflare branch static `garage-cf-cloud/public/` and reserve `main` static build from the same approved `dist` after checking actual deployment. Do not change secrets/identity/model pins as part of normal game releases.

Primary references: https://developers.cloudflare.com/workers/ci-cd/builds/configuration/ ; https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/ ; https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/ ; https://developers.cloudflare.com/workers/configuration/secrets/ ; https://developers.cloudflare.com/d1/reference/migrations/ .

## Active production automation

The production game Worker uses GitHub Actions `.github/workflows/cloudflare.yml` rather than the native Cloudflare GitHub App. The `cloudflare-production` GitHub environment allows only the `cloudflare` branch and holds a Cloudflare Individual Workers Editor token scoped to `garage` only. Runtime Turnstile secret remains in Cloudflare. No GitHub App installation with repository write/admin permissions is needed. The workflow tests source before deploying. Database schema changes are applied separately.
