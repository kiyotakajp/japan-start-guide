# Private maintenance access

Enabled at the owner's explicit request on 2026-09-27. **Current default:
owner-only. Do not reopen until the owner explicitly says to open the site.**
Adding the opportunity map to normal navigation does NOT authorize reopening.
Do not disable accounts or delete data as part of maintenance.

## How the switch works

- `server/site-access-policy.js`: `defaultSiteAccessMode` is `public` or `owner-only`.
- `server/index.js` loads `loadConfig()`, which passes this policy to `createApp`.
- An optional Render environment variable `SITE_ACCESS_MODE` overrides the code
  default. Leave it **unset** for the normal one-file commit/deploy workflow.
- `SITE_OWNER_EMAIL` identifies one existing verified account, defaulting to the
  owner's previously approved `khek.khek123@gmail.com`. It is separate from
  `VIDEO_EDITOR_EMAILS`. Do not add subscribers/editors to private access.
- Invalid or empty mode/owner settings stop startup rather than silently opening
  access. In-memory test/preview apps pass their mode explicitly; legacy factory
  callers without runtime settings retain public behaviour.

This is not a secret link, client-side flag, shared password or unprotected toggle
API. Login uses the existing password hash, live expiring session and verified
email. Existing subscriber sessions cannot enter the private site.

## When the owner says «закрываем»

1. Read this runbook, check the git diff and preserve unrelated work. Confirm that
   the configured owner is still the intended existing verified account. If the
   user reports a different account, resolve it before switching; do not invent one.
2. Check for a `SITE_ACCESS_MODE` hosting override. Do not print `.env` or unrelated
   hosting secrets. An unexpected override must be reconciled explicitly.
3. Change **only** `defaultSiteAccessMode` to `owner-only`. Run syntax checks and the
   full suite. Tests cover both modes and should not need their assertions changed.
4. Commit and push to the configured production branch `codex/initial-deploy`.
   Wait for Render to deploy. Closing is not instantaneous and a sleeping instance
   can still show Render's own startup screen before this application responds.
5. Verify **without a session**: `/`, `/move.html`, `/personal-route.html`,
   `/account.html`, `/api/videos`, `/api/budget-plans`,
   `/assets/js/guide-catalog.js` must return 503 with no protected content.
   Verify an old non-owner session also cannot read/write. Do not create production
   accounts or modify subscriber records just for this check.
6. `/api/health` must stay 200 with the minimal status, so Render does not roll back
   or mark the intentionally closed instance unhealthy. Confirm `private, no-store`
   on gate pages/assets and no redirect loop at `/account.html?reset=1`.
7. Have the owner use **Вход владельца** on the closed page (or reuse an existing
   authenticated owner session). Verify the main site and cabinet open. If a real
   password/reset is needed, let the user enter/change it, never request it in chat.
8. Report closure only after checking the public response. Do not enable this mode
   on production merely to test the prepared feature before the owner's command.

## Reopen

On an explicit reopening request, change `defaultSiteAccessMode` back to `public`
(or reconcile the hosting override), test, commit, deploy, and verify guest HTML
and `/api/videos` return 200. Never delete the maintenance feature to reopen.
The normal map `/map.html` and `/map-assets/*` are already integrated behind this
same gate and should become available without login when reopening is explicitly
authorized. Update the release-specific `maintenance release stays closed...`
test only as part of that explicit reopening; keep the tests for both modes.
No migration, deletion, session purge or data import is part of either operation.

## Access boundary and recovery

The middleware runs before all content/API/static routes. Anonymous visitors and
non-owners receive a small maintenance screen; API/file requests receive a 503
`SITE_PRIVATE`. No application catalogue bundles are in the public exception list.
Only exact method/path pairs for health, the gate's own CSS/JS, login and owner
password recovery are exempt. Login rejects other accounts even with a valid
password; recovery requests and both reset-token endpoints restrict to the owner.
Registration remains unavailable to visitors. Origin, CSRF, rate limits and
password-reset revocation remain enforced.

Owner responses and the closed screen use `no-store` and `Vary: Cookie`; private
responses are not immutable. Session lookup failure never falls through to content.
Do not configure a proxy/CDN to serve cached HTML or private responses outside
this gate. The former public assets and already open/offline tabs, downloads,
screenshots, public GitHub source and third-party YouTube pages **cannot be
revoked** by this switch. It closes new server access; it does not erase content
that was public or prevent entirely local calculations in an already loaded tab.

## Local verification

`node scripts/browser-preview.js --account-fixture --private-access` runs only on
127.0.0.1:4173 with the existing **fake local** fixture account. This script is not
included in the Docker image. Do not change the production mode for visual QA.
`node --test test/site-access.test.js` covers ownership, direct URLs, API writes,
old sessions, cache separation, path bypasses, login, recovery and public mode.
Browser QA confirmed the local owner login, cabinet access, logout and renewed
gate, plus a 390px mobile layout. No real user passwords or production accounts
were changed during preparation.

Design references: [Express middleware ordering](https://expressjs.com/en/guide/using-middleware/)
and [OWASP authorization checks on every request](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).
