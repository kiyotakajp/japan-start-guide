# React + TypeScript migration

Status: **in progress, not a whole-site rewrite yet** (2026-10-01).

## Invariants

- The production site stays `owner-only` until the owner's explicit reopening instruction.
- Existing `.html` URLs, query parameters, anchor links, translations, theme keys,
  saved-route formats and database records remain compatible.
- No database migrations, account resets, new authentication provider or hosting change.
- React must own its DOM; do not mount old imperative UI scripts inside React.
- TypeScript is strict, including unchecked-index and optional-property checks.
  No `@ts-nocheck`, blanket `any`, or HTML-string wrapper counts as a migrated page.

## Completed in this slice

| Area | Implementation |
| --- | --- |
| Homepage | Real TSX; existing content, images, links and visual system preserved |
| Services | React state for detail panels and form; safe mailto generation; local draft key retained |
| Shared navigation | Accessible mobile menu, Escape/focus, pointer guard, language and theme controls |
| Localization | Typed RU/EN/JP message keys; local preference compatibility; no DOM translation mutation |
| HTML delivery | Build-time React prerender + hydration, no empty initial document |
| Build | Vite + TypeScript; private bundles and no public source maps |
| Server settings | Typed config and site-access policy; stable JS import bridges for remaining Express code |
| Currency service | Typed untrusted-provider validation, cache and retry; fixed synchronous-failure retry |
| Database/mail infrastructure | Typed pool, generic transactions and mailer; unchanged schema and email flows |
| Dependency security | Updated Nodemailer and rate limiter, refreshed vulnerable transitive IP parser; production audit clean at verification |
| Regression coverage | Existing feature tests plus actual React interactions and hydration tests |

The existing CSS is deliberately reused: this is a behavior-preserving migration,
not a redesign. `frontend/react.css` only handles the root layout and React hidden states.
Legacy `index.html` and `services.html` remain migration references for parity tests
and a source-only development fallback. Production requires built React documents;
it never silently falls back to an unbuilt page.

## Still to migrate

1. Study/opportunity map: typed catalog contracts, filter model, Leaflet lifecycle and React panels.
2. Personal route: questionnaire, recommendations, study/work/travel state, budgets,
   continuation/career, comparisons and saving. Preserve incomplete estimates and unknown dates.
3. Account: auth/recovery, API client with runtime validation, CSRF/session handling,
   saved notes/conflict recovery, tasks, savings and housing.
4. Study/work catalogue and travel: detail panels, multilanguage data, English programmes,
   itinerary map, trip calculator, source/price disclaimers and inline currency tools.
5. Video hub: filtering, chapters, consent-based player, saved items and owner editorial tools.
6. Remaining Express routes, DB migration runner, video data and shared data/calculators to strict TS.
7. Remove old UI scripts and duplicate reference documents only after each replacement passes
   its behavior tests. Run a final browser/mobile pass before considering the migration complete.

Do not mark a React wrapper around an old page as completion. The JS compatibility
files for migrated server modules contain **only re-exports**, not duplicate business logic.

## Commands

```sh
pnpm install --frozen-lockfile
pnpm build       # strict frontend/server checks, compiled server modules, client build, prerender
pnpm verify      # build + JS syntax + existing tests + React tests
pnpm dev         # build once, then watch the existing Express server
pnpm dev:client  # optional second terminal: rebuild on frontend changes, refresh browser
```

Run the build before `db:migrate`, `start`, preview scripts, or direct legacy test runs:
server compatibility entries import compiled files from `dist/server`.
Docker has a separate builder stage; the runtime stays non-root and contains built
assets, compiled server modules and the existing legacy pages. No secrets are part of the build.

`dist/pages` is served only through explicit Express page routes. Only
`dist/client/assets` is mounted at `/react-assets/assets`, **after** the maintenance
gate. The Vite manifest, TypeScript sources and generated server code are not public routes.

`scripts/migrations/react-content.mjs` was used once for mechanical content conversion.
It is not part of the build. Edit `frontend/pages` and `frontend/content/messages.ts`
directly; do not regenerate over reviewed React changes.
