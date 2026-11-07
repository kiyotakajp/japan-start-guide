# React + TypeScript migration

Status: **in progress, not a whole-site rewrite yet** (reviewed 2026-11-05).

## Invariants

- The production site stays `owner-only` until the owner's explicit reopening instruction.
- Existing `.html` URLs, query parameters, anchor links, translations, theme keys,
  saved-route formats and database records remain compatible.
- No database migrations, account resets, new authentication provider or hosting change.
- React must own its DOM; do not mount old imperative UI scripts inside React.
- TypeScript is strict, including unchecked-index and optional-property checks.
  No `@ts-nocheck`, blanket `any`, or HTML-string wrapper counts as a migrated page.

## Journey integration UI and controller (2026-11-05, verified checkpoint)

`JourneyIntegration.tsx` owns the actual itinerary, education/work explanation
and the retained non-automatic housing fields inside the existing `ResultShell`
React root. The former imperative builders/listeners in `journey-plan.js` are
removed. Modern automatic-housing routes do not build twelve unused old fields
just to delete them again. Legacy controls remain available with the same names,
values, null/zero handling, native events, validation, focus and disclosures.
The strict controller keeps only transient presentation and forwards explicit
edits to the existing canonical session; no additional storage or calculation
owner, copied catalogue, network request or account write is introduced.

The stable script URL is generated from `journey-plan-entry.ts`; it retains the
frozen public API, live model-port identity, exact date/city callbacks and mutable
nested copy used by the automatic housing integration. The original native cap
is 28,206 raw / 10,641 gzip bytes. No previous bundle ceiling has been raised.

The independently captured 2407bbb native proof freezes 30 complete model output
triples and 105 DOM/field/answer/focus frames across ten cases and three languages.
Only exact owner metadata is ignored. The existing independently captured native
college-restore policy selects its saved-answer hash only when all six retained
input hashes match; unknown input sets fail. Both whole journey integration test
files remain byte-for-byte unchanged. Synchronous continuation-rent callbacks
still execute before rereading settings, matching the native callback order.

Both complete suites passed with a 1 GiB worker heap and no manual collection:
clean export 1,058 application / 2,304 React tests; retained-user worktree 1,064
application / 2,304 React tests. There were no failures, skips or cancellations.
Strict client/server builds, the sparse build from all 21 Docker builder inputs,
97 JS syntax checks, all previous bundle ceilings, the production dependency
audit and clean-source secret scan passed. Browser QA under production CSP used
synthetic GET/HEAD-only responses with database access disabled: all six pages
and six further locale cycles kept one itinerary, profession panel, housing
editor and study form, no unused legacy fields, duplicate IDs, horizontal
overflow or console warnings/errors. Light/dark presentation was checked and
the temporary browser tab/server were closed; production records were not read
or modified.

This checkpoint is not a whole-site completion claim. The imperative overview
(`route-overview.js`), affordability alternatives (`route-affordability.js`),
remaining untyped compatibility controllers and a whole-site ownership audit
still require work. The study form itself already delegates to typed React
shell/runtime owners; a legacy filename alone is not evidence of a DOM owner.

## Private saved materials and annotations (2026-11-04)

`SavedPanel.tsx`, `RecentSaved` and `SavedNotes.tsx` now author the complete
saved-materials panel: its search/filter controls, count, display switches, cards,
native disclosures, discovery links, pagination and private annotation editor.
The recent three-item projection uses the same model. The old list/recent/note
DOM builders and their click/input/pagination controllers have been removed.
The existing `saved-notes.js` URL installs the strict typed owner; account startup
adopts the original panel before caching controls. It preserves the HTML file,
URLs, outer host classes and IDs rather than injecting legacy HTML inside React.

The account fixture now matches actual script order: the shared account runtime
precedes planner/saved/core initialization. All 78 existing account integration
test bodies remain unchanged. Forty-two original native panel/recent snapshots
were captured from clean `672682c` before replacement, across all three languages.
Their semantic normalizer ignores only template indentation, localization/owner
markers and browser default value reflection; it compares the actual native form
values separately and never strips content, controls or cost values. The captures
precede optional visitor enhancement; real text/currency ports are tested apart.
Only the snapshot test process pins Tokyo time, matching the original capture's
local HSP clock on Linux too. Production still uses the browser's local timezone.
Two older guide/HSP destination tests now import the real typed destination
function rather than extracting/evaluating the removed JavaScript implementation;
all their allowlist/restore/classification assertions are retained.

The typed controller owns account-scoped transient drafts, pending intentions,
explicit versioned saves, 409 choices, deleted-record/offline recovery, pagination
and task/delete actions through the original authenticated/CSRF request boundary.
It writes the same authoritative account state, not a second storage/cache owner.
Opening/filtering/translating does not fetch or write. A failed request keeps the
raw draft; a conflict never retries or overwrites without an explicit decision.
No local/session storage or copied saved-record catalogue/filter model is added.
The retained `JSGSavedNotes` guard API forwards to that single typed owner.

Known retained integrations dispatch non-bubbling native input/change/submit
events and can operate on the folded Saved page. Component-owned effect listeners
preserve that compatibility alongside real React events. Pending intent prevents
double submits. Disabled/readonly/inert or explicitly hidden controls, detached
nodes and expired account generations are refused. Reset also invalidates a late
response when the same account signs back in. Bfcache preserves controls; full
pagehide/host removal clears both roots and the leave guard. Async notes restore
focus only if the user has not moved to another control or page.

Public titles reuse the shared reading/optional currency presentation. Private
note fields, imported descriptions and conflict text remain safe plain text.
The saved root reuses actual existing React modules through the lazy forwarder,
never another renderer/dictionary or a nested native annotation builder. A generic
price shortcut is shared with the already migrated saved-route panel.

Verification: both strict production builds passed. The clean export passed all
1,012 application and 1,490 React tests; the preserved owner worktree passed 1,018
application and the same 1,490 React cases, with a 1 GiB heap/concurrency two.
All 42 native fingerprints, 78 unchanged account integrations and 21 new behavior
cases passed. Snapshot cases also passed with a UTC parent process. The sparse
21-input Docker-context build, 97 JS syntax checks, existing bundle ceilings,
dependency audit and redacted secret scan passed. Only the new saved island has
an additional 26,000 raw / 10,000 gzip ceiling; earlier budgets are unchanged.

Browser QA used real compiled scripts and the application's restrictive CSP with
synthetic data and no database access: filters, list/cards, RU/EN/JP, an intentional
503, a 409 conflict, explicit keep-mine and keyboard save, reload, note search,
recent links and sign-out cleanup passed. No console warnings/errors, duplicate
IDs or horizontal overflow were observed at the tested desktop viewport. The
temporary QA tab/server were closed. All 16 unrelated original edits remain
byte-exact. This does not count the remaining account shell, ledger, tasks,
documents, housing or route/planner assembly as done.

## Private saved-route panel (2026-11-04)

`account/RoutePanel.tsx` now authors the complete saved-route block in JSX,
including destination/stage previews, estimates, study facts, trip/work summaries,
itinerary, source links and scoped preparation checkboxes. Its strict typed model
borrows the live study/continuation/trip/work calculators and reads saved inputs,
never serialized totals. Selection, preview and locale updates make no requests.
The savings action only prefills the existing outside-root plan dialog; saving
still belongs to the original authenticated ledger owner. Tasks keep the same
account state and CSRF-protected writer, with transient pending intent only.

The retained HTML loads `account-route.js` before the account renderer and global
formatting/account functions. The generated entry therefore forwards standard
React imports lazily to the actual existing module instances. It does not bundle
a second renderer or dictionary, move script tags, rewrite HTML, or start a second
store. The authored view/controller are real React; no native summary builder or
DOM node is mounted inside their root. `visuals-model.ts` supplies the existing
local photo allowlist and step states once; legacy siblings retain typed generated
DOM adapters until their separate migration. React reads their pure DTO methods.

The original 78 account integration test bodies remain unchanged; their fixture
and route seed now live in one shared helper. Seventy-two pre-replacement DOM
variants were captured at `d87812b` across all three languages. These captures
precede optional visitor enhancement, so only fingerprint tests use an identity
display-text port; real React modules, models, control values and DOM structure
remain under comparison. Separate tests use the real shared dictionary for saved
titles and Japanese source names. No fingerprint is regenerated to match React.

Native `loading`/`decoding` image properties use a component-owned layout effect,
matching old DOM-property behavior in browsers and in hosts that lack attribute
reflection. A task's focus intent is captured before awaiting its write: completing
the current step focuses the new next step instead of the now-completed control.
Reset, account replacement, full pagehide and host removal clear/retire private
scope, while bfcache keeps controls. The original account task writer rejects late
effects for a different owner; it remains the only checklist writer.

Live browser QA exposed a real-click ordering case that manual `change` tests
missed: React extracts checkbox changes from `click` and restores a controlled
value before a later native `change` callback. The checkbox now handles real
pointer/keyboard input through React `onChange`; its direct effect subscription
only retains compatibility with non-bubbling integrations. Both paths use the
same pending-intent deduplication. A real `.click()` regression reproduced the
failure before the fix and passes after it; the confirmed intent advances the
same account task, not a second cache.

Price shortcuts are genuine JSX too: the optional visitor owner exposes its
existing localized price label as a read-only port. Readiness/rate events refresh
the panel; validated explicit-yen text goes through the original converter event,
dialog, parser and sole rate cache. No dictionary, financial formula or rate
request owner is duplicated. Pre-enhancement fingerprints still compare the
unmodified core DOM, while separate tests mount the actual visitor owner and
verify currency buttons, canonical amount handoff, locale changes and refused
stale controls. Browser QA also checks both boundaries of real work/trip ranges.

Verification: both strict production builds passed. The clean export passed all
1,009 application and 1,427 React tests with a 1 GiB heap and concurrency two;
the owner's worktree passed 1,015 application and the same 1,427 React tests.
All 72 original fingerprints and all 78 unchanged account integration cases
passed. A sparse build using only the 21 actual Docker builder inputs passed,
as did 97 JavaScript syntax checks, unchanged prior bundle ceilings, dependency
advisories and a redacted secret scan. The new route/visual ceilings are 34,000 /
13,000 and 1,400 / 800 raw/gzip bytes. All 16 unrelated edits remain byte-exact.

Browser checks used synthetic routes/tasks, the real compiled scripts and the
application's restrictive CSP, with database access disabled. Study/work/trip,
RU/EN/JP, stage previews, goal prefill without save, a deliberately failed task
write followed by keyboard retry/reload, and one shared currency dialog/rate
cache passed. No console warnings/errors, duplicate route IDs or horizontal
overflow were observed at the tested desktop viewport. Native browser focus is
not claimed by that driver; compiled-runtime integration cases cover it instead.
Other private account UI, the shared shell and remaining relocation/planner
assembly are not counted as migrated by this panel.

## Private admissions panel (2026-11-04)

`account/AdmissionsPanel.tsx` and its strict typed controller now own the complete
“My admissions” interface: source suggestions, catalogue/campus filters, ten-field
editor, stage/search filters, cards, deadlines and explicit save/retry/conflict
actions. No imperative UI builder or HTML-string wrapper remains in this panel.
The retained account shell still owns authentication, navigation and the CSRF
request boundary. Opening/filtering/translating the panel never writes records.
School selection copies only school name, city and safe official URL; private
saved-route notes, dates, programme and admission stage are not inferred/imported.

Existing strings and pure rules live once in `admissions-copy.ts` and
`admissions-model.ts`; generated mirrors keep the original two script URLs.
The small admissions entry borrows actual React/JSX/client/flushSync functions
from the existing account bootstrap, not a second renderer or reading dictionary.
The shared `NativeSelect` component retains non-bubbling native change support.
The date-only validator is shared with arrival without bundling arrival's copy.
All earlier ceilings remain unchanged; admissions UI/model have independent
22,000/7,600 and 24,000/9,200 raw/gzip byte ceilings respectively.

Runtime response decoders validate whole bounded lists atomically and require a
matching, confirmed save acknowledgement before clearing a draft. PATCH versions
must advance; stale/malformed/failed replies preserve text and cannot report a
false save. The existing server's whitespace/control normalization is used only
to compare acknowledgements, never to rewrite live input. Account/epoch guards
prevent late replies after logout, reset or retirement from changing private UI.
Hidden/inert/disabled/readonly, detached and foreign controls cannot submit;
native submitter identity is checked as well as the form. Full pagehide and host
removal retire the root; bfcache retains the same editing controls. Native values,
caret and selection survive language/filter/required-field refreshes. Conflicting
drafts are discarded only after explicit confirmation. No account HTML, CSS,
backend, schema, database data or production access setting was changed.

Thirty-six original RU/EN/JP DOM variants were fingerprinted at `66710ff` before
replacement; the immutable manifest is compared against the compiled runtime.
The twelve original admissions test bodies remain unchanged. New compiled-runtime
tests cover transport validation, duplicate submissions, failed-save retry,
draft/selection preservation, catalogue imports and lifetime/security boundaries.
The related account, admissions, arrival and neighbourhood suites passed all
188 checks. The clean source export passed 1,006 application and 1,329 React tests
with a 1 GiB worker heap, no failures or skips, strict builds, 97 JavaScript syntax
checks, all bundle ceilings, dependency audit and secret scanning. The owner's
working tree also passed its 1,012 application and 1,329 React tests; all sixteen
unrelated original edits remained byte-identical. A sparse build using only the
21 actual Docker builder inputs passed without adding undeclared build inputs.

Browser QA used actual compiled scripts and the application's restrictive CSP
with a synthetic localhost account and an ephemeral, in-memory admissions API.
Catalogue selection, required deadline provenance, RU/EN/JP updates, an intentional
503 failure followed by explicit successful retry, one resulting card, stage
filters, refresh, preserved notes and the existing dark/light themes were checked.
There were no console warnings/errors or horizontal overflow at the default
viewport. No real account, database write or production authentication change was
involved; the temporary tab/server were closed. This is a panel checkpoint, not
a claim of a completed whole-site migration: other account sections, the native
shared shell and remaining relocation/planner assembly still need work.

The first Linux React run found five fingerprint mismatches in Russian catalogue
editors: unspecified `localeCompare` used ru-RU on the capture workstation but
en-US on CI, changing the position of untranslated Latin city names. Replaying
the immutable pre-migration native sources with en-US reproduced all five exact
CI hashes. The fingerprint fixture now explicitly supplies the captured default
collation inside its isolated VM, without sorting/normalizing the actual DOM or
changing production code. All 36 original fingerprints remain byte-identical;
five additional native en-US captures verify the other ordering independently.
Explicit application locales still use the real Intl implementation.
The follow-up clean and owner-worktree React runs both passed all 1,334 cases,
including the original captures and the five additional collation cases.

## Private school neighbourhood panel (2026-11-04)

`account/NeighborhoodPanel.tsx` owns the complete campus, station, nearby-place
and commute interface. Its typed controller keeps address drafts only in memory,
scoped to account, saved route and exact school/city stage. No request client,
storage, geolocation or second saved-route store is introduced. Catalogue IDs,
original school names and cities still must agree before verified campus data
can be used; unknown/multiple campuses retain the existing explicit/manual choice.

The private panels borrow one renderer from the existing account bootstrap
URL. `account/runtime.ts` exposes a frozen typed factory, not another React bundle;
the neighbourhood script is a small generated entry. Original strings and pure
validation/map/stage rules live once in `neighborhood-copy.ts` and
`neighborhood-model.ts`, behind a separately generated model URL. Build parity
checks cover both mirrors. All prior bundle ceilings, account HTML, CSS, database
records and production access settings remain unchanged.

Map URLs contain only explicit locations, use fixed Google Maps endpoints, and
are absent from the DOM until a per-action confirmation. The temporary navigation
anchor exists outside React ownership and is removed immediately. Detached,
hidden/inert/disabled controls, expired owner/route/stage scopes and changes made
during confirmation cannot send an earlier address. Imports are explicit and use
current confirmed saved data; clearing drafts never edits those saved values.

Native input identity, caret and selections survive locale/validity updates.
The root excludes native visitor decoration and renders existing Japanese
readings declaratively. Reset, full pagehide and host removal retire private
scope; bfcache preserves the same controls. Twenty-four original DOM variants
were fingerprinted before replacement at `fd8e3d8`. Existing behavioural test
bodies remain unchanged; their isolated fixture now loads the same shared React
bootstrap prerequisites as the actual account page. `NativeSelect` uses a
component-owned effect subscription for retained non-bubbling change events;
React still owns the element, selected value and subscription cleanup. The old
full-account campus/stage integration test caught this requirement and passes
without changing its assertions.

The clean export passed 1,003 application and 1,278 React tests with a 1 GiB
worker heap, strict builds, syntax/bundle checks, dependency audit and secret
scanning. The build with only the 21 actual Docker builder inputs passed too.
Browser QA used the real production scripts, actual restrictive CSP and a
synthetic GET-only account: campus gating, typed origin, Japanese locale,
confirmation details, one root per panel and no pre-consent map links were
observed. The in-app browser automation could not dismiss its native confirmation;
browser end-to-end map navigation was therefore not performed. Compiled-runtime
tests separately verify cancellation, exact confirmed links and session/stage
changes during confirmation. No real account or database write was involved.
Other account sections and the remaining relocation/planner UI still require
migration.

## Private account arrival dashboard (2026-11-04)

`account/ArrivalPanel.tsx` now owns the complete “I'm in Japan” panel: manual
arrival-mode choice, route/school bar, task groups/progress, private address form,
help/guide links, conflict feedback and the explicit offline-download controls.
`arrival-controller.ts` owns its ordered effects and session/route-scoped drafts.
There is no native UI builder or HTML-string wrapper inside its React root.
The root is excluded from native visitor decoration. Japanese school/route/task
text retains the same readings through declarative spans and plain native-option
labels; `visitor/readings.ts` shares the original longest-term/word-boundary and
already-annotated rules with the retained native enhancement. User-authored text
and saved values are never rewritten to store those display-only readings.
The legacy account/planner remains the one account state, authenticated request
and checklist owner. Shared planner heading and overview visibility are explicit
outside-root compatibility ports, not parallel writers in React-owned children.

The unchanged copy, task keys/rules, normalization and inert offline-document
serializer are authored once in `arrival-copy.ts` / `arrival-model.ts`. Two
generated mirrors retain the existing script URLs/order without modifying the
owner's dirty account HTML. Build-time parity checks reject stale mirrors; Docker
copies the helper explicitly. The view borrows the separately installed model API
and does not bundle another copy of its data. This is the account page's first
production React renderer; its new raw/gzip ceilings are 260/83 kB. The separate
model is capped below its old 23837 raw / 9876 gzip bytes at 23500/9800 bytes.
All earlier page/island ceilings are unchanged.

The original 18 RU/EN/JP DOM variants and six fixed-date offline files are
fingerprinted at `84814a3`; tests compare the actual compiled React/mirror path
against them. Native input identity, focus/selection and even non-bubbling input
are preserved through locale/task updates. Explicit confirmation alone discards
a conflicting draft. Existing optimistic-version, additive-task, CSRF and
saved-record formats are unchanged. Incomplete/malformed success replies fail
without clearing text or reporting a false save; older replies cannot overwrite
a newer confirmed version. The valid empty initial-state GET remains supported.

Full pagehide/host removal retires the root, requests' effects and local object
URLs; bfcache keeps the same controls. Reset/account replacement clears private
drafts and pending scope before late responses can act. Offline export still
uses confirmed data only, is private-by-default and resets per-export opt-in.
No account, route, money or task is changed on mount or locale refresh.

Checkpoint verification: the clean staged-source export passed 1,000 application
and 1,266 React tests, strict frontend/server builds, 97 JavaScript syntax checks,
all bundle ceilings, dependency audit and secret scanning. A sparse build using
only the 21 actual Docker builder inputs passed too. Browser QA loaded the actual
production scripts under the application's restrictive CSP against a synthetic
GET-only localhost account: RU/EN/JP updates and rejected form/task writes kept
the typed draft, confirmed task state and one React root, with no console errors
or horizontal overflow. No real account data or authentication settings were used.

Other account sections, the native shared account shell, relocation catalogue
and remaining planner assembly are not counted as migrated by this checkpoint.

## Production travel SSR/adoption (2026-11-04)

The production module's final landing/currency/account/readiness effects now call
the existing TypeScript factories directly, in their original order after visitor
setup. It no longer imports the six old JavaScript compatibility boot entries.
No React root, model, request/cache or financial/save implementation was added.
Source compatibility scripts remain available to the unchanged diagnostic pages.
Finalization is document-local and idempotent; full pagehide retires readiness
listeners and bfcache restores the saved language through the existing preference
API. Detached/retired/foreign pages cannot replay the startup effects.
The unchanged actual production ESM suite still checks the complete map, menu,
currency, calculator, account and navigation lifecycle. Six additional boundary
cases cover ordered/idempotent effects, optional APIs, denied storage, bfcache,
foreign/detached pages and interrupted startup. Browser checks confirmed route
query selection, city-mode switching, real native `1e-` buffers across JP/EN,
valid calculations and draft restoration with no console warnings/errors.

The production build now renders the actual main/form/landing/budget JSX before
shipping HTML. A bounded, escaped, inert versioned JSON snapshot is produced from
the authoritative catalogue, rates and copy. `calculator-state.ts` is the single
live/build-time validation and calculation projection; there is no parallel SSR
formula. Classic source HTML remains the unchanged diagnostic fallback.

The existing document tree defers its first SSR root until the shell supplies the
complete matching keyed frame. It calls real `hydrateRoot` once inside the first
synchronous paint, never an empty render followed by an early root update. Initial
component factories borrow the same renderer and authored view helpers. Live
calculator adoption precedes sibling paints; mounted bindings skip seed clearing
and removal for SSR-owned fields. Manual visibility, locale and saved drafts are
then handled by their existing owners. Native disclosure state and disabled/
read-only flags are captured without copying numeric editing buffers.

Malformed or ambiguous snapshots are rejected before root adoption, mutation,
storage or requests. An SSR owner retired before its first paint preserves the
untouched server markup. Compiled-controller tests cover early input identity,
selects/dates/focus, older-draft precedence, denied malformed bootstrap, inert
strings and shared calculation. The retained native fallback still has its own
preboot manual `badInput` regression; it is not used for the production SSR path.

Read-only browser verification delayed the actual built ESM response while the
production-CSP page was already interactive. Native typing produced real `1e-`
editing buffers in both people and manual-rate inputs (`value === ''`,
`validity.badInput === true`). Releasing the entry retained those buffers,
country/arrival selections, open disclosures and focus, with one root and no
console warnings/errors. JP translation retained both buffers. Correcting the
inputs restored the real ten-day/three-person calculation and manual conversion;
EN translation and a full reload retained the saved dates, people and selections.
No API writes, account changes or test-only browser state injection were used.

This is the enabled production path, not whole-site migration completion.

## Direct page composition (2026-11-04)

The complete calculated summary is now inline too: yen ranges, validation,
route text, per-person/day tips, converted amounts/icons and the localized draft
notice render under `TravelShell`. The calculator publishes an authored content
factory over its already-computed presentation, not another model or state store.
Currency publishes only formatted values/copy and SVG children from its existing
model. Parent paints combine these values without recalculating a trip or
recreating native form controls. The normal composed currency path no longer
clears targets, creates converted/icon holders, or toggles native visibility.
Legacy standalone adapters remain available for the safe startup fallback.

Tests compare the entire budget DOM against those retained adapters for seven
actual-model scenarios in every language. Both source ESM and compiled classic
paths exercise direct ownership, exact calculations, invalid/valid row cycles,
draft-write counts, native identity/focus, lifecycle and no manual post-mount
clearing/visibility toggling. Existing direct/portal SSR fingerprints still pass.
The original SVG shapes/attributes are unchanged; shared symbol/path construction
removes repetition so this fuller composition stays below every original cap.

Currency controls now join that same composition: selector, retry button, rate
status/source, date badge and manual-rate labels are direct React children.
Manual visibility and `aria-invalid` are props on the actual shell elements,
not parallel DOM writers. Converted amounts, row icons and copy now use the same
direct composition; only standalone fallback presentation needs their portals.

`currency-controller.ts` remains the single owner of native edits, preference
precedence, exchange requests/rejections and lifecycle. Its typed presentation
port is shared by inline and compatibility placement. `CurrencyView.tsx` is the
single authored JSX implementation; the source facade and the classic adapter
borrow it, never a second exchange cache or React runtime. The classic core
borrows the adapter from the already-loaded calculator extension, retaining its
exact export surface and original size ceilings. Missing/mutable factories are
rejected before any scaffold mutation. Tests exercise both actual compiled
classic bundles and source ESM: inline ownership, control identity/focus, locale,
manual/JPY/offline/retry states, early edits, disabled controls, bfcache, retirement
and late requests. The original presentation fingerprints still pass unchanged.

The production page controller now creates one document-scoped presentation
composition. Calculator form, all five landing sections and the account save
panel feed their authored React children directly to `TravelShell`. Their model,
commands, validation and persistence owners stay unchanged. Modal/Leaflet views
still use legitimate portals into the same root. The composition creates no root
or React runtime of its own.

`composition.ts` is compiled in the existing page-controller extension, not the
almost-full core renderer. Separately compiled clients borrow its frozen, checked
document/root namespace. Each channel has one existing tree owner; snapshots are
presentation-only and immutable. Duplicate/foreign/detached scopes and reentrant
publishing are rejected. A failed paint restores the prior snapshot; retirement
cannot revive it, and one throwing cleanup does not prevent remaining cleanup.

Tests compare the full main DOM with the retained portal adapters, prove that the
three primary placements no longer create their old portals, and exercise actual
calculation, draft writes, async save/review, focus, locale and mode updates.
Detaching either the main or its host now retires the entire page cohort, including
currency, rather than leaving a root/listeners behind. Bfcache retains the same
owners and controls. Later namespace replacements are preserved on cleanup.

This is an actual runtime composition change, **not an enabled SSR handoff yet**.
Source fallback controls are still handed over once; the manual `badInput` guard
remains necessary. Initial SSR/hydration and remaining empty integration targets
must be adopted before claiming that the whole travel page has migrated completely.

## Direct calculator form / hydration foundation (2026-11-04)

The remaining calculator summary, currency controls, five landing sections and
account save/review now also expose target-free authored content. Their live
portal adapters call these same renderers: `renderTripCalculatorSummary`,
`currencyContent`, `renderTravelLandingContent`, and `renderTripAccountContent`.
State/commands are typed separately from mounting targets. No request, account
confirmation, storage, exchange cache, mode or calculation owner is duplicated.
Currency slots keep their original portal keys; its selector reuses the canonical
currency order rather than a second list of codes.

Tests fingerprint all 23 variants per language against the actual pre-extraction
live UI at `b829085`: range/single/invalid/incomplete summaries; current/stale/
loading/offline/manual/invalid/JPY/disabled currency states; mode/poster/control
flags; and initial/busy/retry/login/saved/review/replace account presentation.
Both direct SSR and live adapters match those original fingerprints. A combined
tree hydrates all four authored content sets without recovery errors, preserving
early currency choice, control identity and focus through locale updates. Direct
commands/refs remain wired, and prior account titles remain escaped text.

These are the authored view parts required for initial page composition, not an
enabled production SSR path. The existing native-startup fallback and controller
handoff still need replacement before the whole travel page can be counted done.

`renderTripCalculatorForm` is now the single authored form implementation. The
existing portal adapter calls it; a direct React tree or server renderer can use
the same JSX without a document, mounting targets, another root or a second
calculation model. `CalculatorFormState` separates data/commands from the DOM
targets used by compatibility presentation. `TravelShell` accepts typed React
children for the actual form and manual-rate labels/events; omitted children
preserve the existing empty integration ports exactly.

The pre-extraction live form DOM is fingerprinted in all three languages for
default, disabled/read-only and invalid-input states. Tests compare the same
server-rendered form against those original fingerprints, exercise the real
portal adapter, and hydrate the actual main/form in one root. Early numeric/date
edits, node identity and focus survive hydration and subsequent locale updates.
Server rendering does not invoke browser refs or commands, and catalogue/copy
strings remain escaped text. No previous behavior test was removed or weakened.

This is a composition foundation, **not production SSR or whole-page completion**.
Production still uses the existing portal binder; the native `badInput` fallback
must remain until initial markup, all child views and the actual controller can
be adopted together. Copying a number input's empty `.value` cannot preserve its
unrepresentable native editing buffer (for example `1e-`). Browser verification,
not a fabricated jsdom validity flag, is required for that case.

## Shared language/theme ownership (2026-11-04)

`frontend/lib/preferences.ts` now owns one document-scoped language/theme service.
The React provider subscribes with `useSyncExternalStore`; classic compatibility
pages borrow the same service through a checked window namespace, including when
the two entries were compiled separately. There is no parallel React preference
store, duplicate storage listener or stale render closure for rapid theme actions.
Only `siteLanguage` and `siteTheme` are written. Denied storage leaves in-memory
choices usable; relevant storage/pageshow events restore real local preferences.
Full navigation retires writers/listeners; bfcache keeps the owner. SSR retains
the original Russian/light hydration snapshot, restores before readiness and
continues to use the existing localized first-paint gate for saved EN/JP choices.

`frontend/preferences/legacy-copy.ts` preserves all 894 original keys per language,
including the final overrides that previously appeared after startup. Identical
React-page strings reference `content/messages.ts`; differing page formulations
remain explicit variants. Legacy pages receive mutable per-document clones for
their existing feature-specific extensions, never the authored base. Plain text
and attribute translation exclude React roots and React-owned travel chrome.

The old `/assets/js/script.js` is now a generated mirror of the typed preference
entry, with build-time byte-parity verification and an explicit Docker input.
The compatibility artifact is capped at 210 kB raw / 60 kB gzip, below the old
script's 234944 raw / 61189 gzip. No previous page/renderer/engine cap increases.
Regenerate with `node --import tsx scripts/preferences-compat.ts`, then update
the mirror from its artifact and exported header before running the full build.

Legacy navigation/project-card/startup-translation adapters still serve unowned
fallback markup on not-yet-migrated pages. They are not counted as React UI or as
whole-site completion. Travel's unrepresentable native-number fallback likewise
remains explicit; replacing source names alone is not a completion criterion.

## Shared visitor tools and React currency dialog (2026-11-04)

`frontend/visitor/` is the single authored owner of the existing RU/EN/JP copy,
Japanese reading dictionary, explicit-yen parser, currency presentation and
document-scoped exchange-rate cache. `VisitorCurrency.tsx` renders the real
dialog through the travel page's existing shared React tree; it borrows the
renderer and creates no second React runtime. `travel-main.ts` imports only the
typed React entry, never the native compatibility presentation.

The cache retains the original six-hour expiry, twelve-second abort, validation,
stale fallback and explicit retry policy. Amounts and manual rates stay local.
Only the existing `jsg-currency-v1` preference is written on explicit selection.
Controls retain their DOM identity and raw edits through locale/rate updates.
Close/Escape restores an available opener. Full navigation or detached main
retires the view, cancels timers/requests and ignores late results; bfcache keeps
the same instance. Duplicate mounting does not reset the choice or rate cache.
Retained planner price clients can still request a quote from a folded ancestor;
the actual trigger must remain connected, enabled, non-inert and in its declared
price-owner root. This preserves the original catalogue/work-region contract.

Legacy pages still use a small explicit typed native view adapter against this
same controller/model/cache. Their unchanged `/assets/js/visitor-tools.js` URL
is now a generated compatibility mirror, not a second authored implementation.
`scripts/visitor-compat.ts` emits `dist/client/assets/visitor-tools-compat.js`;
the normal build fails unless the committed mirror is byte-identical after
CRLF normalization to the generated header plus artifact (one final newline).
After editing visitor TypeScript, run `node --import tsx scripts/visitor-compat.ts`,
update the mirror from that artifact with the header exported by the script,
then rerun the complete build and tests. Docker copies this helper explicitly.
The compatibility artifact has its own 26 kB raw / 11 kB gzip ceiling; all
previous page/framework/engine ceilings remain unchanged.

Native price/reading enhancement is restricted to unowned legacy content and
never traverses a travel React root. Existing private/editable/planner exclusions
remain; cleanup reverses only unchanged annotations it created. Legacy pages
using that adapter, the remaining native preference/dictionary owner and the
safe raw-number fallback are not claimed as fully migrated React pages.

## Travel main JSX and visible shared root (2026-11-03)

`TravelShell.tsx` now creates the actual main layout, summary parents, map ports,
source links, symbols and section visibility as JSX in the existing shared tree.
The page root is visible (`data-travel-page`), not a hidden presentation span;
all existing clients join that same root. Build/routes/map/custom-list/toolbar/
active-route parent classes are real props derived from the existing canonical
mode/route ports. Typed fallback coordinators skip those React-owned attributes.

The old unowned HTML remains the no-JS/compatibility fallback. At the one-time
handoff, original form/mode/currency control nodes seed explicit **empty** JSX
ports. Existing React clients synchronously replace those unowned seeds with
their real components. No React-owned children are cleared or moved. Edited
values, native bad-input validity, disabled/read-only flags and focus survive;
fresh preboot edits now win over an older v1 draft, without writing on mount.
Budget and manual-rate details remain uncontrolled native disclosures. A native
manual input with an unrepresentable `badInput` edit keeps the existing fallback
instead of discarding the user's raw input; this safe path is still hybrid.

The page lifetime owns Leaflet removal after destroying its typed effects, once
on full navigation, never for bfcache or after external removal. Foreign maps
are not adopted. The borrowed native map alias is invalidated on page disposal,
so older compatibility callbacks cannot reuse a removed map. Existing account UI
uses a JSX-declared empty integration host.
The symbol paths, URLs, text providers, storage formats, financial models and
owner-only gates are unchanged. The new compatibility shell borrows the core
factories (no second renderer/root), with a 16 kB raw / 6 kB gzip ceiling; all
existing ceilings remain unchanged.

This is actual main-layout ownership, not a claim of completed whole-site
migration: native packet projection/bootstrap/language/preference coordination
and the rare safe fallback above still need retirement, followed by the remaining
move/account/planner/server ownership audit.

## Typed travel catalogue and inert document data (2026-11-03)

The six static literal tables formerly occupying most of `travel.js` now live in
`frontend/travel/catalogue-data.ts`, checked with `satisfies TravelCatalogue`.
The build-only module is not imported into the executable browser graph. Its
complete JSON value fingerprint is
`c26668e83868a695368194f7e3602d04f371f3b97e6048a997dd51d9341be3ae`:
10 cities, 71 places, all RU/EN/JP copy, photos, coordinates, order, route tips,
covers and city labels are unchanged. Ready routes and flight/rate catalogues
remain references to the original shared providers, not additional models.

Production HTML carries one inert `application/json` script data block. Raw-text
delimiters and Unicode line separators are escaped, preserving decoded strings.
The shared strict decoder validates bounded complete shapes, coordinates, local
image paths, route identities and city/place dictionaries. One WeakMap entry per
document preserves catalogue identity on repeated reads and bfcache restoration.
Invalid data fails before map boot, never resets storage or requests a fallback.
The source HTML is still a compatibility fixture; its helper inserts the exact
generated JSON and real compiled decoder, not a second model or fixture copy.
The decoder-only compatibility artifact has a separate 6 kB raw / 2.5 kB gzip
bound. All previous JS ceilings remain unchanged. Production folds its code into
the existing ESM graph and does not fetch another catalogue or install React.

This removes native executable data and creates space for the actual React main
shell. It does **not** by itself migrate the remaining native projections,
bootstrap, preferences or section-parent ownership; travel remains hybrid.

## Trip account save, review and task-only retry (2026-11-03)

`TripAccount.tsx` owns the save panel, plain-text old/new comparison, modal actions,
feedback and fixed return links. `trip-account-binding.ts` owns its typed explicit
save lifecycle. The old `travel-account.js` is only an API/locale/snapshot adapter;
its element builders, text mutations, modal construction and native handlers are
removed. The copy is unchanged in all three languages (legacy SHA-256 checked).

The code-split view borrows the existing React factories and joins the same tree,
independently of map/calculator clients. The compatibility extension has no React
runtime and is not loaded in production. Existing graph/core/panel/calculator
ceilings are unchanged; this compatibility view has a 25 kB raw/10 kB gzip guard.

Mount/translation starts no saved-route lookup or write; existing session
bootstrap remains unchanged. An explicit click captures the
valid canonical calculation, waits for the existing account facade, reads the
current saved route and opens a real native modal. Only an enabled live confirm
action can approve it, and a changed calculation invalidates approval before any
write. The exact detached prior id/title/metadata is passed to the existing
compare-and-save API. Funding, prior answer fields and the five canonical task
identities remain sourced from the existing models; no auth/session/server/DB
contract or financial formula is changed.

Every await checks its live client/generation. Full navigation/retirement cancels
review and prevents late follow-up writes or success UI; an already dispatched
request is not claimed to be undone. Bfcache retains the open modal. Locale changes
keep modal/button identity and focus. Cancel, Escape and native close never save;
missing/throwing modal APIs fail safely. Busy guards prevent double submissions.
Read/guest/conflict/limit failures stay retryable without reporting success.
Success restores keyboard focus to the visible account link, rather than trying
to focus the now-disabled save button; retry/cancel returns to the enabled action.

After a confirmed route write, pending preparation is retained before invoking
the task provider. Thus task generation/import failure is a task-only retry, never
another overwrite; a changed pending snapshot requires a fresh explicit review.
An older in-flight saved estimate is labelled as older, not the current input.
No browser storage, new account store, renderer or catalogue is introduced.

Thirty-nine new typed unit/component cases cover payload/model parity, exact copy,
review/CAS preservation, failure/partial/changed-state paths, five async retirement
stages, bfcache, native modal behavior and unavailable/forged controls. Original
Node interaction assertions remain unchanged. The actual production ESM test now
also checks the guest path without permitting any account POST and retains the
one root and live calculator inputs through locale changes.

The remaining travel shell/summary outer labels, landing/mode orchestration and
Leaflet engine still need migration; the travel page and whole site are not done.

## Trip calculator form, validation, draft and yen output (2026-11-03)

`TripCalculator.tsx` owns the four grouped form sections, eleven original fields,
reset/build/open-route actions, yen amount spans, status, route summary and tips.
`calculator.ts` is the strict typed controller for validation, dependent choices,
native date/number drafts, submit focus and the unchanged bounded v1 local draft.
Its financial/date authority is still the existing captured `JSGTripBudget` model;
no rates, seasonal formulas, route catalogue, saved format or account writer is
copied. The legacy travel host now projects localized catalogue labels and adapts
the existing map/mode ports. Its 564-line calculator block, HTML builders, separate
native form listeners, validation table and unused duplicate calculations are gone.

The view joins the shared document tree independently of Leaflet/custom places.
Its compatibility extension borrows the installed React factories and shared
budget copy; it includes no React runtime. Production statically imports the same
module and consumes the source compatibility script. Existing graph/core/panel
ceilings are unchanged; the new compatibility view has its own 25 kB raw/9 kB gzip
guard. Repeated currency symbols/lifecycle event lists and ownership preparation
were simplified to keep the core under its existing cap, not raise that cap.

Keyed uncontrolled date/number fields keep their native nodes and partial editing
through translation and recalculation; React refs identify the actual fields and
reject forged/stale controls. Scoped native capture also preserves existing
non-bubbling change/input integrations, deduplicating the same event when React
receives it. Controlled select updates precede serialization of dependent cities.
Reset clears only the trip draft and resets the existing date/number nodes, so
currency references remain valid. Malformed refreshes are atomic, raw bad drafts
are not deleted on load, blocked storage does not disable calculations, and
full navigation retires callbacks while bfcache keeps the live form.

The route-summary host relinquishes its old `data-i18n` attribute: the global
translator cannot replace a React-owned text node. Explicit empty private-copy,
tip icon and converted-amount hosts are owned by the separate currency client;
the calculator does not render children into those ports. Native summary-shell
labels and the account-save panel remain outside the React-owned subtree.

Twenty-four new controller/component cases exercise all real choices, 108 complete
canonical-model snapshot combinations across three languages, storage/validation,
identity/focus/currency state, explicit actions and lifecycle/security guards.
Existing Node interaction assertions remain intact; the actual production ESM
test also edits people/rate and checks locale changes without rewriting its draft.
This migrates the interactive calculator, not the entire outer travel shell,
Leaflet engine or native account-save controller. Whole-site migration is ongoing.

## One shared travel presentation tree (2026-11-03)

`view-tree.tsx` is now the only React root creator in the travel presentation
boundary. Ready routes, cities/places, custom-place editor/map panels/popups and
currency conversion join that document-scoped tree using independent keyed
portals. They no longer create four separate roots or duplicate retirement
flags. Empty hidden per-feature roots have also been removed; the existing
diagnostic markers now identify the retained portal hosts, not extra renderers.

Each client caches its React element until its own model changes. Updating a
sibling does not rerender/remount the cached subtree or reset its native draft,
selection, focus or disclosure state. Independent retirement removes only that
client's portals/listeners; the last client tears down the root. Full navigation
rejects late mounts and callbacks, whereas bfcache retains the live tree. Detached
scopes/renderer hosts cannot accept updates or create a competing root. Separate
documents never share a renderer or retirement state. A weakly-held retired
currency handle rejects late calls before inspecting already-unmounted controls.

All existing behavioural tests are retained. Only obsolete structural assertions
requiring `createRoot`/unmount in each feature now require delegation to the shared
owner; a new structural test requires exactly one typed root creator. Thirteen
new component/integration cases cover these lifecycle guarantees, and the actual
production ESM test asserts root identity/count throughout maps, translation and
calculator use. The same source is used by the compatibility build and production
ESM graph. Existing bundle ceilings remain fixed; no second runtime, catalogue,
state store, saved format, calculation, access setting or visual design is added.

This is infrastructure for migrating the remaining trip calculator and page
shell, not a claim that those native owners or the whole-site migration are done.

## Map editing controls and legacy route banner (2026-11-03)

`MapControls.tsx` composes Add place, Cancel and the retained selected-route
banner through the same travel cohort. Button/label IDs, classes, copy and route
text are preserved; button type is explicit. The typed boundary projects the
canonical travel mode and adding flag. The adapter owns whole-host toolbar/banner
visibility, while React owns their children, disabled state and cancel class.

The old three native listeners and button/text mutations are removed. Native
`setAddingMode` only changes its original flag and refreshes the view; explicit
ports keep the original add/cancel/close-popup and clear-route operations. No
second editor, route state or saved-place store is introduced. Locale changes
retain button identity, focus, active adding mode and raw editor drafts. Invalid
packets preserve good output; mode/route and live disabled/hidden/inert/connection
guards reject stale actions. Retiring the map removes its control portals while
the independent custom-place cohort remains usable. Existing bundle ceilings,
production owner-only access, catalogue data and saved formats remain unchanged.

The same React view is also attached without a map engine when the Leaflet
prerequisite is missing. Route/city lists, summaries, add/cancel state and budget
controls still work without requesting geography or dereferencing a missing
engine; no fake map implementation or legacy DOM renderer is introduced.
Manual VM fixtures now also preload the declared map controller when it is
missing, just as they already preload the shared models and React view. Their
original behavioural assertions are unchanged; the real HTML/module dependency
order is still checked separately.
Their close hook dispatches full-navigation pagehide before unmounting, so the
new map-free view's observers/listeners are retired alongside the existing roots.

The Leaflet engine orchestration, native trip form/options/tips/calculation and
account orchestration, and outer travel shell remain. This does not mark the
travel page or the whole-site migration as complete.

## Remaining city, route-marker and attraction popup views (2026-11-03)

`MapPopups.tsx` renders the remaining three Leaflet popup types through the existing
travel cohort and its typed element/portal factories. Targets are stable native
elements; Leaflet only attaches them. The legacy popup HTML builders, status-copy
helper, unused escaper and document-level click/keydown dispatcher are removed.
Existing city/route/place data, numbering, stars, tags, status labels, storage keys
and account write functions remain canonical. Opening, refreshing or translating
a popup never saves preferences. An explicit status click still uses the original
one local/account write, without rebinding identical Leaflet content.

The map presenter projects popup copy/status/rating/tag fields from the existing
host. The typed boundary rejects malformed status/rating/identity packets and
renders all strings as text. Route/city/place membership and live native scope,
visibility, inert/disabled, connection and cohort checks guard popup actions.
Route removal, catalogue changes and map/root retirement retire stale portals;
bfcache and ordinary locale/status updates retain targets, buttons and focus.
Independent custom-place drafts remain intact. The real production-module test
also opens a Leaflet route popup and follows its React city-selection action.

The old delegation-only structural checks now require its complete removal;
all behavioural assertions remain. No second renderer, runtime, root, copied
catalogue or storage model is added, and all existing bundle limits stay fixed.
Leaflet engine orchestration, the native toolbar/legacy route banner, trip form,
calculation/account orchestration and outer shell still need migration.

## Route and stop panels in the shared travel cohort (2026-11-03)

`MapPanels.tsx` now owns map route filters/list, all-cities action, selected-route
summary, ordered stops/photos and place disclosures through the existing custom
place root and two portals. The old HTML builders and workspace click dispatcher
are removed from `travel-map.js`. That host only projects the original catalogue
and translations and adapts existing Leaflet/map, budget and route-card actions.
No geography, route/city/place data, costs or saved format is copied or removed.

The bounded typed binding validates identities, ordered filters, cross references
and local photo paths before accepting a new packet. Keyed nodes keep keyboard
focus, route-list scrolling and retained city disclosures across locale, filter,
place-editor and route updates. Hidden/inert/disabled/detached/retired actions
cannot dispatch; the two original map-interaction cases now explicitly open the
visible map first, preserving every assertion. Bfcache keeps the shared tree;
map/root retirement removes these portals without retiring the independent editor.

The presentation-only extension borrows typed element/portal factories from the
existing cohort; it has no React runtime import, nested root or second saved
store. Its small classic compatibility build serves source/VM fixtures only.
Production statically imports the same module into the existing shared ESM graph;
neither compatibility script is loaded there. Common bounded projection readers
remove repeated validators, keeping the original 260 kB compatibility-core and
478 kB / 145 kB gzip production ceilings unchanged. The new extension has its own
15 kB / 5 kB gzip cap. This is not another fully migrated page: Leaflet/native
trip-form/calculation/account orchestration and the outer travel shell remain.

## Shared production travel entry (2026-11-03)

`travel-main.ts` installs the existing typed view API, then imports the remaining
compatibility controllers in their original order, with language readiness last.
Vite bundles this as a hashed ESM entry sharing the normal React dependency graph.
The production travel page no longer loads the standalone React IIFE or its eight
separate controller scripts. Registration is immutable/idempotent and rejects a
conflicting renderer instead of replacing live roots. There is no reload loop,
new persistence store or second controller initialization. The implicit classic
`activateTravelMode` global is now explicit for module-safe landing/hash links.
The existing public-navigation test retains all cases and behaviour assertions;
only travel's old separate-script expectation now checks the compiled visitor
API and converter event in the real initial graph instead.

`scripts/travel-page.ts` composes `dist/pages/travel.html` from the unchanged source
HTML, preserving all visible markup, forms, links and classic prerequisites. It
requires each replaced boot dependency exactly once and validates/deduplicates
the generated module/style/preload paths. Express serves this built hybrid page
behind the same owner gate, canonical URLs and CSP, and production fails fast if
it is missing. Docker declares both new build inputs. The source HTML and IIFE
remain compatible fixtures/fallback assets; neither old tests nor controllers
are deleted. The raw/gzip compatibility budgets are unchanged.

The replaced boot chain measured 478,087 raw / 145,029 gzip bytes. The new initial
ESM graph has lower 478,000 raw / 145,000 gzip ceilings, including all shared
dependencies. A production-module test actually imports that built graph and
checks existing map records, route deep links, calculator, translations and
idempotence; fixture-owned timers/globals are retired before closing the window.
This is a shared hybrid entry, not a sixth fully React-owned page. The remaining
native panels, form/calculation/account orchestration and page shell still need
further migration.

## Map feedback in the shared travel cohort (2026-11-03)

`MapFeedback.tsx` composes loading/error/retry, the All Japan label and map
note/source/licence text through the existing custom-place root, not a second
React root or runtime. `map-feedback.ts` validates a bounded detached copy packet
and owns the one native fit listener and status-host visibility. Native hosts,
source URLs, disclosure inspection, retry focus and unfinished place fields keep
their identities across language and custom-place updates. The old status DOM
builder and label mutators are removed from `travel-map.js`; it only projects the
unchanged copy and adapts the existing geography loader and Japan-bounds action.

Invalid updates are atomic. Live visibility, inherited-disabled, attachment and
cohort checks reject stale actions; retiring the map removes its callbacks but
does not retire the independent custom-place editor. Full navigation aborts the
geography request, clears its timeout and disconnects the map observers/listeners.
A late response cannot add geography or repaint an old map. Bfcache preserves the
live request/tree. The shared native-control availability helper removes repeated
guards while retaining the ready-route cards' existing CSS visibility policy.

No catalogue, map geometry, saved-place/account model, source attribution or size
limit is changed. The route/itinerary side panels, Leaflet engine, native trip
form/calculation/account orchestration and outer travel page still remain. This
is not a sixth fully React-owned page. Before adding the larger panels, prepare
a shared, code-split travel entry rather than duplicate React or raise the
compatibility runtime's existing size limits.

## Custom travel places (2026-11-03)

`CustomPlaces.tsx` owns saved-place rows, their Leaflet popup contents and the
add-place editor through one React root and portals. The typed binding creates
only empty popup targets for Leaflet to attach; it never renders HTML strings.
The old three HTML builders and duplicate document actions are removed. Existing
CSS, translations, local storage keys, coordinate records and account adapters
remain unchanged. A read-only detached projection is not a second place store.

Locale and status updates preserve popup targets, editor fields, raw drafts,
selection and focus. Closing/replacing an editor retires its fields without a
late Leaflet close event clearing the next draft. Saving requires the live editor,
valid original coordinates and enabled/visible fields. Hidden, inert, disabled,
detached and retired controls cannot issue actions. Full navigation unmounts all
portals; bfcache keeps them. Names/notes are rendered as text, including hostile
markup and prototype-looking IDs. Saved records are not rewritten on rendering
or locale changes. Explicit deletion still removes only the chosen record.

Same-millisecond creations now receive distinct compatible IDs. Deferred custom
place focus is cancelled on selection/mode changes and deletion and cannot pan
the map after retirement. Compatibility entry points keep their names but reject
retired actions. The original tests are retained, with fixture cleanup extended
to dispose the new root. Size budgets and production access rules are unchanged.
The travel map engine, native trip form/calculation and account orchestration,
map toolbar and page shell still remain; this is not a sixth fully React page.

## Travel cities, seasons and place lists (2026-11-02)

`TravelCities.tsx` owns the build-your-trip surface: five season controls, the full
city dropdown, ten city cards and their place lists, crowd/rating views and back
action. A bounded typed projection reads the existing localized city/place data;
there is no copied catalogue, geometry, saved-place store or account writer.
React owns one existing container and keeps its picker, labels, keyed cards and
place buttons stable across locale and selection updates. Native decorators do
not modify this owned subtree. Season filtering never removes dropdown options
or silently clears a selected city's places. Back retains the season and returns
focus to the visible picker. Cards support native buttons, Enter and Space
without the old document dispatcher issuing a second action.

The legacy travel host projects content and adapts existing city/map effects.
Its three HTML builders and separate season/select/back listeners are removed.
Delayed place focus is cancelled when markers or city selection change and cannot
pan a retired view. Hidden, inert, disabled and detached controls reject actions;
invalid refreshes are atomic, and a full navigation disposes the tree while
bfcache retains it. Saved map records and trip/account settings remain unchanged.
The full regression exposed a separate 1 GiB heap failure in the 42-case journey
plan browser suite. Its setup now uses the existing compiled-script cache and
tracked fixture cleanup, unmounting React before closing each window and after
failed cases. All original test bodies and the heap limit remain unchanged.
The travel runtime retains its existing size limits. The Leaflet engine, custom
place editor, native trip form/calculation orchestration and page shell still
need further migration; this is not a sixth fully React-owned page.

## Ready-route cards and filters (2026-11-02)

`ReadyRoutes.tsx` now owns the 14 travel cards, six filters, front/back views,
native itineraries and the explicit currency-converter buttons. The typed binding
retains open faces and native disclosure state across locale, map and filter
updates, including toggles whose browser event has not fired yet. Stable cards
and filter buttons keep their identity/focus; Escape returns to the front, and
the existing turn animation honours reduced motion. Hidden, disabled, inert,
detached or retired controls cannot issue map, calculator or converter commands.

`travel.js` only projects the existing catalogue/translations/yen estimate and
adapts map, filter and calculator effects. Its old card HTML builder, duplicated
event listeners and two UI-state sets are removed. No second catalogue, budget,
account store or map engine is introduced. The boundary validates and copies
bounded records, unique IDs and exact local cover paths; content is rendered as
text, not HTML. Recommendation links and map-to-details actions use the same
React state. Full navigation disposes portals; bfcache preserves the live view.

The same travel-only runtime stays under its existing 260 kB raw/85 kB gzip
guard. Travel browser fixtures reuse compiled VM code but retain isolated windows
and storage, and unmount the React trees on close. Map rendering, the native
calculator/form, account flow and page shell still need
further migration. This is not a sixth fully React-owned page.

## Travel currency presentation (2026-11-02)

`BudgetCurrency.tsx` owns the budget panel's labels, one display-currency selector,
ten converted outputs, source/status/retry views and row icons. A strict typed
projection handles rates, invalid/manual values and translated draft notices.
The original RU/EN/JP copy is preserved; all yen amounts still come from the
unchanged trip calculator. Conversion never changes saved trip totals or answers.

One portal tree follows the existing movable native targets. The manual numeric
input itself stays native to preserve incomplete browser input, validity, focus
and disclosure state. Replaced tip rows retire their own portals without duplicate
outputs. Preference storage uses only the existing currency key and never clears
the trip draft. Rates remain on-demand through the existing same-origin adapter;
retired/detached controls and late requests cannot write or repaint. Browser
back/forward-cache restoration retains the live form instead of disposing it.

`travel-budget-ui.js` is now a compatibility mount only. The travel-only IIFE has
its own 260 kB raw/85 kB gzip guard and is not included by unrelated pages. The
travel map, native calculator/form, account save flow and outer page are
still legacy; this slice is not a sixth fully React-owned page.

## Work guide result composition (2026-11-02)

`WorkGuide.tsx` owns the working-route explanations, comparisons, native sector
select, glossary, search/document/offer disclosures, sources and next actions.
Its typed presenter consumes the existing editorial copy and Work Explorer data;
there is no copied catalogue or changed language, education or visa rule.

The planner and post-study guide share the existing `ResultShell` tree and one
save-feedback subscription. Native layout code may move/remove a complete target,
but never writes its React-owned children. Detached targets and listeners retire
before replacement. Same-target updates retain disclosure state and focus; live
busy/inert/hidden/session guards reject late choices. Unsafe source URLs and
invalid/mixed-language packets are rejected before a valid view is replaced.

All 93 frozen legacy signatures match the React output across RU/EN/JP, every
work path and SSW sector, qualification/language/family cautions, and post-study
exclusions. Existing integration assertions remain. `work-guide.js` retains the
editorial data/model facade and the separate move-landing entry, not its result
DOM renderer. The surrounding career/layout orchestration still needs migration.

## Full video page (2026-11-02)

`videos.html` is served from the prerendered `VideosPage` and hydrated by its own
Vite entry. Search, filters, deep links, localized descriptions, click-only
YouTube playback, HD poster fallback, saved videos and the owner editor are real
React views. The old `videos.js` DOM renderer is retired; its asset URL and the
two browser parsing-helper entry points remain compatible. No account data is
read during prerendering, and no YouTube iframe exists before a user action.

Typed video input/catalogue models and a page-local controller replace the old
mutable DOM state. The API adapter retains the same endpoints, HttpOnly session
cookies and CSRF protection, and checks the session before writes. Saved-video
reads now follow bounded pagination without discarding an already completed
save. Malformed API records are rejected as data; names and descriptions remain
text. Catalogue order stays newest-first, while owner-editor order stays as
returned by the server. No content, role, database schema or access rule changes.

The 13 original public/editor interaction cases now run against React instead
of evaluating the old renderer. All original assertions remain, with only real
bubbling input events and an attribute-level referrer-policy check needed for
React/jsdom. Language changes preserve the native editor fields and disclosure
state. In-flight writes lock the form; retired controllers cannot act or claim
success. This adds a fifth full React page, not completion of the wider migration.

## Parallel full CI suites (2026-11-02)

The hosted run of `a4c0f2c` completed application tests, then reached the original
20-minute job limit during React tests. Render had deployed it successfully;
this was a cancelled verification job, not an application assertion failure.

The unchanged `pnpm test` and `pnpm test:react` commands now run in two matrix
jobs, each with the existing 20-minute limit, pinned actions, locked install,
dependency audit, typecheck/build, syntax and bundle checks. No tests, memory
limits or assertion selection are changed. `fail-fast: false` lets both suites
report their result. The stable `Build and tests (Node 22)` check runs with
`always()` and succeeds only if the entire matrix succeeded, including neither
failed, cancelled nor skipped jobs. Permissions remain `contents: read`.

## Journey navigation composition (2026-11-02)

`JourneyNavigation.tsx` now owns the next-stage choices, route sidebar, current
stage highlight, guide links and sidebar save controls through the existing
`ResultShell` render tree. It adds no React root, save subscription, persistence
store or calculator. Native layout code only moves complete portal targets.

`journey-navigation.ts` validates the localized readonly itinerary packet and
formats its existing dates without inferring an intake, job date or price.
Refreshes retain keyed rows and focus. The shared save feedback locks both the
main and sidebar controls; live visibility, busy, cohort and attachment checks
reject stale actions. Malformed/foreign-locale updates do not replace a valid
view. Unmounting the result retires all navigation portals together.

The surrounding layout orchestration, work-guide UI, optional career controller
and account/travel pages are still legacy. This is not a completed whole-site
migration. A native-browser check also found and fixed the impact dialog's
missing automatic margins after the global CSS reset.

## Completed in this slice

| Area | Implementation |
| --- | --- |
| Homepage | Real TSX; existing content, images, links and visual system preserved |
| Services | React state for detail panels and form; safe mailto generation; local draft key retained |
| Guide | Real React articles, search and 17 on-demand planning tools; typed models and source-controlled content |
| Shared navigation | Accessible mobile menu, Escape/focus, pointer guard, language and theme controls |
| Localization | Typed RU/EN/JP message keys; local preference compatibility; no DOM translation mutation |
| HTML delivery | Build-time React prerender + hydration, no empty initial document |
| Build | Vite + TypeScript; private bundles and no public source maps |
| Server settings | Typed config and site-access policy; stable JS import bridges for remaining Express code |
| Currency service | Typed untrusted-provider validation, cache and retry; fixed synchronous-failure retry |
| Database/mail infrastructure | Typed pool, generic transactions and mailer; unchanged schema and email flows |
| Dependency security | Updated Nodemailer and rate limiter, refreshed vulnerable transitive IP parser; production audit clean at verification |
| Regression coverage | Existing feature tests plus actual React interactions and hydration tests |
| Opportunity map | Real React filters, city list/details, mobile dialog, typed matching model and Leaflet lifecycle; `/map.html` and `/owner/map.html` keep their existing access rules |
| Map catalogue contract | Validated build-time JSON from the checked-in institutions, English programmes and credited photographs; no second hand-maintained catalogue |
| Planner profile and result | Strict TS preferences, separate language abilities, optional context and explicit study-type choice. `ResultStudyOptions.tsx` now composes the programme shortlist/college-university choice within the shared result-shell root, not separate page islands. `result-study-options.ts` validates readonly view snapshots, exact-city/category selection and credential-free HTTPS admission links, without borrowing unrelated prices or choosing a school. The existing RU/EN/JP copy and public map context are reused. Native hosts, save-lock guards and stale-action retirement belong to the typed shell; the legacy main host no longer creates or separately unmounts these panels. Surrounding planner orchestration and calculation models remain separate |
| Work-path questionnaire | `WorkPathPicker.tsx` owns the cards, disclosures, explicit selection and focus, both in the initial questionnaire and optional post-study choices. Localized content still comes from the existing work catalogue through a validated data-only adapter |
| Questionnaire branching | `questionnaire.ts` owns the typed question sequence and restored-draft guards. Parity covers 10,125 profile/campus combinations; the legacy host integrates the native fields with the typed navigation, restore and persistence modules below |
| Change preview | `ImpactPreview.tsx`, typed transaction controller and comparison projection replace the DOM builder. The old `route-impact.js` contains only a compatibility export; existing JS calculators remain the price/date source |
| Questionnaire school choice | `SchoolPicker.tsx` owns the language-school and college/university filter, status, campus cards, links and explicit deferral/type-change controls. A validated TS projection handles catalogue identities; hidden host fields keep old drafts and FormData compatible |
| Questionnaire controls | `QuizControls.tsx` owns all ten ordinary select-answer groups, the editable answer trail, unknown-date/budget/duration buttons and 6/12/24-month shortcuts. Native fields and the existing host remain the source of saved answers and validation |
| Entry goals and SSW | `GoalPicker.tsx` owns the illustrated native-radio cards; `WorkSectorPicker.tsx` owns all 19 fields and four nested groups. Locale/restore and inspection state are synchronized without another answer-saving mechanism |
| Language preparation advice | `LanguageAdvice.tsx` owns both questionnaire warnings and result recommendations, N1 target, English alternative, disclosures, actions and safe source links. The existing gate rules and localized source copy are unchanged |
| Questionnaire navigation state | `questionnaire-controller.ts` owns current question, forward/back, edit/restore/reset, progress metadata and preparation/education blocker decisions. The legacy host supplies a typed answer/campus/guard snapshot and performs only DOM focus, native validation and persistence |
| Route answers and drafts | `answers.ts` owns FormData projection, profile normalization, selected-campus/degree handoffs and saved-answer envelope validation. `draft-store.ts` owns version-compatible JSON storage, draft capture and scalar native-form restoration; existing calculators are behind explicit interfaces |
| Saved-route restore safety | `saved-route-restore.ts` owns generations, cancellation and timeout cleanup. `planner-restore.ts` now coordinates the one-time boot operation and checks its current generation before handing an account response to the existing result presenter |
| Account save preparation | `route-save-payload.ts` builds the existing route metadata, compact budget projections and stable task keys from one JSON snapshot. Narrow interfaces keep the existing JS calculators as the only source of amounts and dates |
| Account save lifecycle | `route-account-save.ts` owns the shared busy guard, auth wait, ordered route/task writes and explicit login/failure/partial/success outcomes. The legacy host only validates/focuses fields and presents the result; it no longer assembles payloads or owns a second save lock |
| Result shell and introduction | `ResultShell.tsx` composes the heading, four facts, reasons/actions, official source and primary save toolbar through one portal root. `result-shell-binding.tsx` owns view snapshots, fact patches, the single feedback subscription and retirement. Native layout/print code may still move complete targets and add tools outside their React-owned children. Combined packets validate before replacing the old result; compatibility entry points share the same cohort instead of reviving four independent roots. Calculators, account writes and the wider result orchestration remain unchanged |
| Save controls and feedback | `SaveControls.tsx` owns the save/restart buttons, account links, live messages and sidebar mirror. `save-feedback.ts` provides one immutable presentation state across roots/locales; the existing typed account operation still owns writes and the actual request lock |
| Planner stage navigation | `FlowNavigation.tsx` owns stage buttons and footer actions; React also owns heading, hint and live-status text in movable legacy hosts. `planner-navigation.ts` owns index bounds, page mappings and mount generations. Existing model/native-field blockers still run in their original order |
| Reset confirmation | `ResetDialog.tsx` owns the native modal and explicit cancel/confirm actions. The typed bridge handles singleton opening, live busy checks, in-place localization, focus return and safe failure to open; only confirmed reset calls the existing local reset workflow |
| Study duration and arrival settings | `StudyTiming.tsx` owns duration options/labels, arrival input/help/deferral and the language-course notice. Native form names/events remain compatible with the existing study controller; invalid restored durations stay visible and unknown arrival dates stay unknown |
| Study school/campus settings | `StudySchool.tsx` owns the native city/school fields, catalogue-projected options, live selection status and explicit confirmation. Movable native hosts preserve the existing layout and native events; the fee UI supplies badge text without mutating React options, including after city changes. The existing study controller still owns catalogue filtering, budgets and resets |
| Study programmes and tariffs | `StudyFees.tsx` owns the programme select, fee breakdown/ranges, conditions, source links and explicit official-fee action. `study-fees.ts` owns typed programme reconciliation and manual/official transitions against the unchanged JS price/schedule model. Unknown fees stay unknown, manual invoices survive locale/restore, and stale/locked actions cannot overwrite them. Three movable native hosts retain FormData, layout and the shared currency converter; `school-fees-ui.js` is now only a compatibility bridge |
| Detailed living-cost settings | `BudgetControls.tsx` owns the arrival buffer, extra school charges, native living-mode/category fields, validation hints and source link. `budget-controls.ts` owns the existing category/aggregate handoff and fee-reset lifecycle using the shared typed normalizer/amount parser. Native drafts, explicit zero/unknown values, comparison handoffs and disclosure state survive updates; two movable hosts keep the legacy form compatible. Unified budget calculations now live in `route-budget-model.ts` behind the compatibility facade |
| Main study amount fields | `StudyMoneyFields.tsx` owns all seven native money/percentage fields, labels, hints and validity presentation. A typed form binding coordinates the tariff hint and living-cost read-only mode without nested React roots. Existing IDs, limits, native values/events, comparison/housing handoffs and saved amounts remain compatible; invalid drafts are not replaced by model null. Shared typed calculators own study totals, missing costs and savings projections; other stage models remain separate |
| Detailed budget output | `BudgetReport.tsx` owns startup/whole-stay totals, cost ranges/statuses, missing amounts, monthly costs, funding shortfall, sources and pending/invalid messages. `budget-report.ts` validates and formats the unchanged model; the legacy-calculator fallback also renders with React. A single movable host retains disclosure inspection and print behavior; flow code requests a React breakdown rather than moving its children, and explicit events preserve currency conversion. The report adds no budget or savings formulas |
| Study calendar and preparation stages | `StudyCalendar.tsx` owns the period/intake/gap facts, caveats, explicit duration suggestion, source/disclosure and preparation-stage list. The unchanged `route-path.js` calendar remains the date/alternative model; no dates or durations are chosen on render. Typed bridges retain movable native hosts, live suggestion/save-lock checks, root retirement and print inspection. Existing preparation task titles and saved formats are unchanged |
| Questionnaire frame | `QuizFrame.tsx` owns progress text/bar, work-question percentage, question headings/hints and native back/next buttons. A validated navigation snapshot drives the existing IDs, CSP-safe progress attributes and build label; the typed bridge renders the movable resume host and retires stale actions. Navigation and event coordination are typed; the legacy host still supplies native field/catalogue layout and result controllers. `work-quiz-design.js` only moves whole layout hosts, not React children |
| Questionnaire coordination | `questionnaire-runtime.ts` coordinates answer edits, dependent-answer invalidation, forward/back/completion, validation priority, preparation and education-to-study handoffs. `questionnaire-policy.ts` contains pure transition/profile rules; `questionnaire-form.ts` owns the single native event binding, required/disabled projection, restore-cancellation ordering and cleanup. Existing quiz navigation, React views, native fields, draft store and calculation models remain the sources of truth; the old duplicate host handlers are removed. This is a typed coordinator, not a claim that the entire planner is one React root |
| Planner boot and shell | `planner-restore.ts` owns draft/result restoration, validated map/work entry precedence, account loading, local continuation and one-time startup completion. It reuses the existing generation guard, draft store and account client; it does not own a second answer store. `PlannerShell.tsx` owns the introduction, loading/continue control, localized notices/account link and storage warning. Movable native hosts retain startup visibility/focus; retirement cancels pending restore and questionnaire handlers. The retired bootstrap and notice DOM builders are removed; result assembly and remaining field layout are still legacy |
| Questionnaire native answer fields | `QuestionnaireFields.tsx` owns 12 native selects and three number/month inputs, labels, options and their constraints through one React portal root. Typed data projects existing locale/work/language choices; the old option and label mutators are removed. Native FormData, raw input values, zero/unknown answers, custom validity, focus, dynamic date bounds and coordinator-owned required/disabled flags remain authoritative. Portal targets are excluded from visitor decoration and retire together. The surrounding form, dynamic school/institution hosts and result orchestration are not yet one React page |
| School/institution question composition | `SchoolQuestions.tsx` owns both hidden campus selects, city-filter fields, education-review metadata and lazily mounted picker bodies through one portal root. Static native slots reuse the existing React frame headings; `route-quiz.js` no longer creates these steps, fields or options. Both institution types remain available to native draft restore while the visible picker shows only the requested type. Native values remain authoritative; locale/catalogue refresh preserves identity, filters, review tokens and required/disabled flags without fake edits. Live visibility, inherited-disabled and save-lock guards retire with the cohort; existing eligibility and campus-transfer rules remain in the unchanged models |
| Shared questionnaire content assembly | `QuestionnaireContent.tsx` composes ordinary choices, work paths/SSW, education advice, optional-answer controls and the answer trail in one portal root. `questionnaire-content-binding.tsx` owns the validated view snapshot, native layout/focus projection and single native edit events, with fresh option membership, visibility, save-lock and teardown guards. `work-explorer.js` supplies the same data-only presenters used by its compatibility UI; no work rules or copy are duplicated. `route-quiz.js` no longer builds DOM, mounts these views separately or owns unknown/date-edit handlers. Native answers, navigation/draft coordination, existing frame/school/field roots and surrounding planner/result controllers remain distinct; this is not yet a whole-site single-root conversion |
| Result catalogue cards | `ResultCatalogue.tsx` owns school/trip cards, price caveats, seasonal reasons, safe destination links, exact-campus photos/credits, explicit school actions, native disclosures and comparison marks. `result-catalogue.ts` validates/projects the unchanged matcher output; no ranking, fee or eligibility calculation moved. Layout/compare scripts send typed projections instead of moving or decorating card children. City/result replacement retires old roots; live save locks and explicit currency events stay compatible. Wider result assembly remains legacy |
| School comparison panel | `SchoolComparison.tsx` owns the add/remove controls, programme fields, shared expense fields and hints, exact-campus cards, native condition disclosures, totals, evidence, reference receipts and explicit transfer actions. `school-comparison.ts` validates the data-only model projection; the existing JS selection/expense/quote model and calculators remain authoritative. The bridge commits each native field edit once, checks live save locks and retires old roots. Disclosures and field focus survive updates; currency conversion uses explicit events. The imperative panel/receipt decoration is removed, not wrapped. Tuition receipts now reuse the shared React component below; the wider result layout still uses legacy UI |
| Tuition receipts and dates-step artwork | `TuitionReceipt.tsx` owns price/unknown states, sources, caveats, institution disclosures, explicit currency actions and the compact dates/photo view. `tuition-receipt.ts` validates the unchanged model's data, exact-campus media and evidence; comparison receipts reuse the same contents instead of a second renderer. `tuition-estimate.js` retains only its price/request models, data projection and React bridge; flow/date scripts request declarative views and move whole hosts. Legacy receipt HTML/DOM and photo decorators are removed. Roots retire on replacement, disclosures/focus survive same-school updates, and image errors remove artwork layout immediately. No fee/date formulas, saved amounts or school choices moved |
| Route housing and moving output | `JourneyHousing.tsx` owns the derived stage cards, housing-type and post-study-buffer controls, two-column costs, source/method disclosures, explicit currency controls and the read-only report. `journey-housing.ts` validates one data-only snapshot for both views; no report is cloned from live DOM. Existing JS `stage/project/calculate` models retain every rent, deposit, renewal, move, gap and date formula. Typed root bindings retain native focus/disclosures, check live saving/retirement and prevent old controls from changing a replacement result. The imperative card/total/report builders are removed. Outer flow layout, the answers header, extra-exam confirmation and the separate housing-guide calculator remain legacy |

The questionnaire entry is now a typed composition layer:
`quiz-adapter.ts` connects the existing React content, schools and frame to native
answers and typed navigation. `quiz-models.ts` resolves live, exact campus identities
through narrow read-only ports; `quiz-copy.ts` carries unchanged RU/EN/JP text with
compile-time coverage and a regression fingerprint. `assets/js/route-quiz.js` only
forwards its four compatibility exports. Repeated mounts reuse the controller;
retired content cannot be revived by stale callbacks. This does not replace the
remaining planner/result assembly, calculators or catalogue data with new models.

Result change orchestration now lives in `result-coordinator.ts`: validated begin,
existing preference/model normalization, explicit preparation/work proposals,
confirmed study/career/journey edits, trip/work commits, two-key browser persistence
and one-time entry-hint consumption. It borrows the host's canonical answer reference
through narrow ports rather than creating another answer store. A session generation
retires pending changes on replacement/reset/teardown; real account locks still apply.
Model calculations and JSON keys/formats are unchanged. The surrounding native
controller mounting, layout/focus projection and recommendation copy remain in the
legacy host; this is not yet a whole-planner single-root migration.

Study-plan presentation now uses `study-plan-copy.ts` and
`study-presentation.ts`. All RU/EN/JP shell, date, duration, choice, money and
preparation-stage text has compile-time key/tuple coverage and a pre-migration
fingerprint test. Initial money-field data, the six-stage timeline and live
selection/title/task metadata come from one typed, read-only projection. It
borrows the canonical study state and exact-campus display name; it neither
copies an answer store nor saves, confirms a school or calculates prices/dates.
The old host text blocks and inline presentation builders are removed. The
shared JS normalizer, duration and budget models deliberately remain available
to account and other non-React consumers; wider study assembly and catalogue
recovery policy are still separate. This is not a complete React planner yet.

Study view assembly now lives in `study-runtime.ts`. It composes the existing
React shell, money/timing/school views, projections, edit/action/view controllers,
tariffs, housing, inquiry, continuation, calendar and receipts in their existing
order. Narrow model ports borrow the canonical state and live calculation results;
the entry does not create another root, native listener, store or price/date rule.
The shared JS host retains normalization, exact school filtering, independent city
and catalogue-recovery policy, and forwards native edits to the typed binding.
Existing retirement/save-lock guards remain in the established bindings. Shared
account models and the wider planner flow are still separate; no claim of a
complete single-root planner or whole-site migration is made.

The shared legacy study-budget formula now lives in `study-budget-model.ts`.
Its small `study-budget-entry.ts` classic bundle serves both the account and
planner without loading React in the account. Both HTML documents declare it
before the existing facade. The facade forwards the original state/time and live
numeric/duration validators; no second formula remains there. Full-course tuition,
monthly rent/living, rounded reserve, missing/zero amounts, date bounds and savings
semantics match a frozen pre-migration reference across 17,640 combinations.
Catalogue identity/city policy and other housing/continuation calculation models
remain legacy. The shared stable asset revalidates
in public mode and stays behind the existing owner-only gate; no access changes.
Manual VM fixtures explicitly use a dependency-loading reader, while HTML-order,
asset-serving and access-control tests separately cover production integration.
The Docker builder also copies the shared VM fixture declarations imported by
typechecked React tests. These development-only helpers are not copied into the
runtime image. A sparse build using exactly the Docker builder COPY inputs
checks this boundary, alongside a regression test for the required input.

The same small classic bundle now exposes `normalizeStudyPlan` from
`study-normalization.ts`. It restores the existing fields/defaults and invokes
borrowed housing, tariff, route-budget and continuation models in the original
order. The host still supplies catalogue identity, city/recovery and fee-mode
policy; the optional housing/tariff/continuation models themselves remain
legacy. No answer store, account writes or automatic school/date choice was
added. Both consumers revision this bundle and their compatibility facade
together. Frozen-reference tests cover 9,216 combinations, and separate tests
exercise live ports, missing optional models, untouched input and host recovery
policy. This is another shared-model slice, not a completed planner migration.

`study-rules.ts` now owns the existing money parser/limit, duration list and
language-stage cap, live fixed-duration validation, reference-rent default and
shared start-month check. The classic facade borrows these same compiled rules
for normalization, budgets and the typed study runtime; it has no duplicate
implementations. Blank versus zero, numeric coercion, invalid saved durations,
date bounds and the original optional-model call order remain unchanged. Frozen
tests cover 504 duration combinations and 4,410 budgets with the real rules,
plus numeric/date boundaries and input immutability. The combined data-only
bundle adds no React to the account. Catalogue identity/city policies are not
migrated by these shared-rule slices; no normalization policy, access setting or
stored answer changes.

`route-budget-model.ts` now owns unified budget-option normalization, live
manual/official/reference tuition selection, startup/full-stay ranges, categories,
reserves, missing-cost and savings projections. `route-budget.js` only borrows
the compiled data functions/defaults and delegates its existing React controls
and report with unchanged copy. Source catalogues and the base study calculator
are live ports, not duplicated prices or validation. Startup stays a subset,
categories replace the aggregate, unknown funds do not make known costs partial,
and first-year/insurance rules remain unchanged. Frozen-reference tests compare
23,040 input combinations and 3,096 current catalogue projections. Manual VM
fixtures load the same compiled dependency for either facade; production HTML
order/cache/access tests remain separate. The combined data-only bundle is
limited to 6.5 kB raw / 2.8 kB gzip. This does not migrate housing/continuation
models, account UI or the whole planner; there are no storage or access changes.

`housing-stage-model.ts` now owns per-stage rent/monthly/upfront/renewal totals,
moving allowances and the existing date/duration helpers. A separate classic
`journey-housing-model.js` bundle is declared before the housing facade only in
the planner; the account loads no new housing code. It contains no React or
catalogue and is limited to 3.8 kB raw / 1.8 kB gzip after adding projection. Policy/source data and
translations stay in the host; housing examples/planning and calendar methods
remain live ports. Frozen-reference tests cover 27,720 stage projections and
3,174 moving projections, including no invented dates, same-city zero moves,
renewal boundaries, deposits and the Osaka dormitory proxy. HTML-order, cache
and owner-only asset tests cover the extra stable file.

`housing-projection-model.ts` now derives housing across the first study,
continuation and work-buffer stages in that same planner-only bundle. The host
delegates once with live catalogue, continuation and stage ports. The typed
projection clones the first/normalized continuation plans, replaces only the
utility component, clears stale tuition on changed fixed duration, and excludes
unconfirmed transition costs without touching saved answers. Missing next-school
choices keep work dates unknown; existing normalization remains authoritative.
Frozen-reference tests compare 9,030 catalogue/campus scenarios plus nested
immutability, transition scope, work-buffer coercion and live call ordering.
No new store, policy, date default, renderer or account bundle is introduced.
Housing catalogue/planning functions and the broader continuation/route model
are still legacy; this is not yet a whole-planner or whole-site conversion.

`journey-plan-model.ts` now owns v2 journey-settings normalization and combined
study/continuation/work budget composition. The planner-only classic
`journey-plan-model.js` loads before the old journey host; account loads neither.
The host delegates with live housing, budget, continuation and career models plus
the unchanged city/calendar/money rules. The typed model counts transition costs,
selected work buffers, gaps and reserves once, retaining ranges, unknown costs,
overlap/date blockers and funding projections. Saved totals are ignored; inputs
and borrowed result objects are not mutated. Frozen-reference tests compare
13,440 settings and 8,256 catalogue/campus journeys, plus early-return ordering,
live-port identity and manual/automatic housing boundaries. The data-only bundle
has no React/catalogue payload and is bounded at 4.2 kB raw / 1.9 kB gzip; stable
asset order, no-cache and owner-only access are tested. Presentation, itinerary,
calendar/city rules and deeper continuation/career calculations remain legacy.
No saved format, content, policy, price, audience or storage changes are included.

The shared `planning-models.js` entry now owns continuation eligibility,
normalization, suggested intake and combined study totals, work cash-budget
normalization/ranges, and trip normalization/calendar/seasonal estimates. Existing
housing, school, tariff, route and editorial rates remain live ports; account,
planner and travel declare the entry before compatibility facades. Frozen-source
parity tests cover 2,880 continuation settings, 972 continuation budgets, 1,440
work budgets and 3,024 trips. Saved-city recovery is an explicit host policy,
never an implicit replacement with the first-stage city. The facades retain
public keys and old formats without duplicate production formulas.

`StudyContinuation.tsx` now renders native continuation fields/options, education
review, costs, report, direct contact and shared institution evidence.
`study-continuation-binding.tsx` owns native edits, fixed-duration/date handoffs,
invalid draft/focus preservation, save-lock guards and retirement. React owns
the children; flow adapters move whole hosts and configure housing presentation
instead of rewriting labels or report HTML. Manual totals, unknowns, conditional
admission review, private source links, automatic dates and optional disabled
stages retain their prior behavior. Compact costs stay hidden/disabled. Retired
school/city recovery borrows the host's existing policy. This closes this block,
not the remaining account/work/travel/video UI or the whole planner.

The existing CSS is deliberately reused: this is a behavior-preserving migration,
not a redesign. `frontend/react.css` only handles the root layout and React hidden states.
Legacy `index.html` and `services.html` remain migration references for parity tests
and a source-only development fallback. Production requires built React documents;
it never silently falls back to an unbuilt page.

The map has its own Vite entry: the homepage does not load Leaflet, map filters or
the map catalogue. Local geography replaces external tile requests, as before.
`frontend/map/leaflet-map.ts` owns and disposes the map, layers and ResizeObserver;
React owns all panels, filters, localization, retries and URL state. Session
revocation removes map data and aborts outstanding requests, including HTML
maintenance responses. Offline checks do not erase the user's current choices.

`scripts/map-catalog.ts` is a temporary **build-time data adapter**. It evaluates
only checked-in catalogue/fee modules, validates a restricted JSON projection, and
emits `dist/data/opportunity-catalog.json`. Old UI scripts are not loaded by the
React map. The legacy map/model files stay as data-adapter and regression references
until the shared catalogue is migrated. New filter-model tests compare 1,092
combinations against that reference and check every campus fee. UI tests cover
hydration, actual React interactions, mobile modal transitions, failed requests,
session races, plus actual Leaflet initialization, keyboard selection and cleanup.

## Still to migrate

The planner's language island is built as a classic IIFE for its synchronous legacy
host. React alone owns each language choice group's children and the English
programme panel. The host still integrates native form values, result controllers
and account outcome handoff; navigation, drafts and the save lifecycle are typed
modules. It unmounts React results before replacement. Missing profile fields normalize to
`unknown`/`any`, preserving old routes. English programme exploration never reuses
generic faculty tuition or invents admission eligibility. Its full programme budget
and post-degree career builder remain follow-up work. Existing Japanese-language
study, work and travel calculators are unchanged.

The same planner bundle now also renders the work-path picker and route-change
dialog; it does not add another React runtime. React controls the complete children
of each marked work-choice root. Legacy scripts only update the host's visibility,
native form values and outer quiz layout. Result replacement unmounts those roots;
destroying a preview also unmounts its native dialog and invalidates pending actions.
The retired imperative path-card builder and its decoration script are removed;
`work-quiz-design.js` now handles only the outer footer/resume layout.
The work-result disclosures are still legacy UI. Both questionnaire work pickers
now receive data-only presenters from `work-explorer.js`; it no longer builds any
questionnaire cards or mutates their selected/expanded state.

`SchoolPicker` receives localized catalogue data, not HTML. School/campus IDs are
checked against each other, malformed or duplicate entries are ignored, and only
HTTPS school links without embedded credentials become anchors. The visible city
filter is React-controlled and unnamed; its separate hidden native field retains
the existing `languageSchoolCity` / `educationInstitutionCity` draft keys. Exactly
one host change event records a filter edit. Browsing never selects a school or
changes the destination, and filtering another city does not erase an explicit
campus selection. Required preparation still hides/disables deferral; validation
focuses the visible filter rather than a hidden field. The two hidden school-value
selects, profile synchronization and result school builder remain
legacy code; this is not a claim that the complete planner is migrated.

`AnswerChoices` updates selected/disabled states declaratively and retains the
legacy education answer only when explicitly present in a draft. `AnswerTrail`
owns its native disclosure, preserves inspection across translations, and closes
before an edit returns focus to the target question. Its entries use the same
typed question IDs as the branching model. Optional controls never supply a
default budget, date or trip duration: they forward one explicit action to the
host, retaining the existing unknown flags. Calendar shortcuts add whole local
calendar months, not a fixed number of days or an assumed intake. Native input
typing still clears the unknown flag, and an explicit zero budget stays zero.
These roots are included in the common unmount lifecycle. The removed ordinary
choice fallback, answer-trail DOM builder and skip/shortcut builders have no
second imperative implementation. The frame is now rendered by `QuizFrame`; the
remaining profile/result controllers still need migration; the
planner is not yet a complete React page.

`createQuestionnaire` has no DOM, storage or network dependencies and never owns a
second copy of the answers. Dynamic sequences, restored-question guards and
blocker decisions use the current typed context; invalid/retired restored steps
return to the first question. Missing preparation or an institution cannot be
bypassed by repeatedly advancing or restoring a later question. The legacy quiz
no longer has its own mutable current-question variable or parallel navigation
algorithm. Its adapters still animate errors, focus the real visible control and
perform native field validation. Saved-answer formats and route calculations are
deliberately unchanged; the restore generation guard is now a separate typed module.

`LanguageAdvice` receives a validated data-only presentation from `route-path.js`.
That module keeps the shared planning rules, copy and calendar model, but no longer
builds the preparation-panel DOM. Required preparation never offers a skip action;
the university N1 target stays visible, and the English-programme exception stays
available. Optional explanation disclosures retain their inspected state across
translations. Result replacement unmounts these roots before deleting their host.
Links must be HTTPS without credentials, and all text is rendered as text. These
are the existing planner rules, not new admission or visa eligibility claims.

`collectAnswers` replaces the host's answer builder without copying tuition,
housing or career formulas. Unknown date/budget/trip duration flags still mean
unknown rather than zero, while an explicitly entered zero budget remains zero.
The validator receives the existing catalogue-backed option IDs and preserves
legacy education choices; parity tests cover 7,680 envelope combinations. Real
school/campus resolution remains mandatory before a stage is confirmed. Nested
route settings are kept as-is when reading saved JSON, not rebuilt or pruned.

The local store retains `jsgPersonalRouteDraftV1` / `jsgPersonalRouteResultV1` and
never writes or deletes during a read. Bad JSON is preserved; denied reads/writes,
quota errors and failed removals report through the existing localized warning.
Native form restoration accepts only scalar values for real input/select/textarea
controls, never files or model objects, and capture excludes prototype keys. The
restore-session module owns no form data or API client: the typed boot controller
checks its current generation before applying an account response. Timeout, explicit local
continuation and newer loads invalidate old generations, including stale finally
handlers. Profile UI synchronization and the result renderer remain legacy
adapters; this is not a complete React planner rewrite yet.

The account-save operation captures its payload before the first auth/network
await. A language render or later edits cannot mix titles, answer snapshots and
task sets within that request. The host's controls all consult the same typed
busy state, including restart and impact-preview guards. A failed route write
never starts checklist import; a successful route followed by a failed checklist
write is explicitly reported as partial, not as full success or total failure.
Retry retains the existing route/task keys and uses the existing idempotent API;
the two endpoints are not falsely presented as an atomic server transaction.
No save path removes local answers or sends an account delete. Cookie sessions,
CSRF transport and account limits remain in the existing account bridge. The
account transport, remaining result controllers and calculators still need
migration. Save/status DOM is now React-owned as described below.

`ResultIntroduction` renders text and checked links, not trusted HTML. Its four
roots keep the existing classes and direct child structure; legacy progressive
disclosures may move/fold only the host elements, not their React-owned children.
Dates, currency strings, reasons and priorities still come from the existing
presenters/models. The static assembled-plan indicator is not an admission or
visa score. A typed partial fact update keeps the other displayed answers intact,
and an update from a retired controller is ignored after root unmount. Locale
replacement, reset, impact-preview commit/cancel and print/disclosure wrappers
use the common unmount lifecycle. Root markers exclude imperative reading/price
decorators; a React currency button delegates to the existing explicit converter
event and does not modify amounts or storage. Next actions allow local `.html`
routes, named in-page anchors or credential-free HTTPS; official sources require HTTPS. Unsafe links
retain their text without becoming anchors. Study, work, travel and flow layout
controllers remain legacy UI, not React wrappers.

Save feedback is separate from the account operation and does not own answers,
storage or HTTP requests. Both toolbar and sidebar subscribe to the same immutable
snapshot; pending, login, failed, partial and fully saved outcomes localize from
message keys instead of copying text/disabled flags between DOM nodes. Full
success survives locale replacement for every goal; committed edits invalidate
the receipt. A denied browser write stays a storage warning after translation,
never a false local-save confirmation. Free-form native validation notices are
cleared on locale replacement rather than carrying Russian text into Japanese.
Each display-contents root owns its complete children. The unrooted outer action
host can still move between legacy screens and accept the existing print tools.
Unmount unsubscribes retired roots before deleting them, so late outcomes update
only the current presentation. The retired HTML toolbar, sidebar DOM builder and
detached-status copying code are removed; legacy controllers report explicit
dirty/notice actions rather than writing into React-owned controls.

The study planner's navigation is separate from initial questionnaire branching.
Its typed index model preserves valid stages across locale remounts, rejects
non-integer/out-of-range targets and invalidates retired controller generations.
Native course/date validity, continuation overlap/choice, career-field selection
and housing-cost checks remain in `route-flow.js`, not copied into a new eligibility
algorithm. It still folds/moves existing form/layout hosts and manages focus on
invalid fields. React owns the navigation children and shared title/hint/status
text; school/date/summary presenters update these through the checked bridge.
The original classes, print wrappers and `.html` links are unchanged. The initial
questionnaire frame is now React-owned, with a display-contents controls host so
the existing work-question resume layout can move only its whole native host.
Legacy work/travel result tabs still need migration; this is not a full React planner page.

Reset uses a native `<dialog>` rendered by React. Cancel is focused initially;
Escape/native close never confirms. Changing language updates the same open
dialog without erasing the draft, and focus returns to the current matching
opener (or the current heading if the opener is unavailable/disabled). Opening
and confirmation both check the current account-save lock, not a captured flag.
Duplicate or retired confirmations cannot run twice. Failure to open the native
modal reports a localized notice without calling reset. The reset still affects
only the same local route/draft workflow: no account deletion, database migration
or new storage key is introduced. DOM tests shim native dialog methods; they do
not claim a real-browser top-layer/focus-trap audit.

The first study-settings slice deliberately stops at duration/arrival. Three
independent roots use movable native label/aside hosts, so existing flow layout,
FormData, focus and native validation continue to work. The React inputs are
uncontrolled native fields: the existing controller still receives the original
input/change events and is the only answer/fee/date source. Layout effects sync
model values and native validity without dispatching synthetic changes or keeping
another answer store. The notice keeps native disclosure inspection across edits;
the date-deferral action checks inherited fieldset locking. Incompatible restored
periods are shown as disabled legacy options with custom validity, not silently
shortened. Allowed choices and fixed college/university periods still come from
the existing models; tuition invalidation and downstream date calculations are
unchanged. The retired timing HTML/options/notice/date-button builders and direct
timing-child DOM writes are removed. School/campus choice, financial fields,
tariffs, calendar and budget output were migrated in subsequent slices listed above.

`GoalPicker` keeps real required `name="goal"` radios and their image/label
activation, keyboard behavior and native FormData compatibility. React synchronizes
an incoming restored/edited value; a user click updates its radio state before the
browser's original change reaches the host. It dispatches no synthetic selection
or storage write. Its labels receive the existing localized copy through a typed
boundary, with no legacy translation attributes inside the React root. The static
HTML cards remain a hidden startup/reference fallback, replaced before the quiz
is unlocked, not a second running goal picker.

SSW inspection is distinct from selection. One outer group and one field per group
can be expanded, including rapid native toggle events. An inspected group and a
manually collapsed field survive language refresh; choosing a field is explicit.
The pending/restricted labels, field-specific language caveats and official sources
come from the unchanged JS catalogue. The remaining guide UI and the React picker
share its pure paragraph presenter. Strict field-ID/source validation, catalogue
parity and complete root cleanup cover both new components. No new eligibility
rules, availability claims or immigration calculations are introduced.

Changing a work card's disclosure or language never selects a path. Unknown and
blank answers remain distinct. Change previews retain confirm/cancel/Escape,
keyboard focus, batched candidate edits and unknown/range warnings; neither partial
costs nor future salary are presented as guaranteed savings. `impact-model.ts`
defines narrow interfaces for the JS calculators rather than duplicating formulas.
The transaction has no storage or account API of its own.

The optional-answers slice adds explicit unknown/other/still-studying answers without changing
existing IDs. Missing education must not select a vocational college or SSW by
default. Unknown experience is distinct from no experience; `up2` now covers all
experience below three years to remove the previous 2–3-year gap. Travel duration
can be `null` with `tripDaysUnknown: true`; an explicit null in saved trip settings
must not fall back to old questionnaire days. Missing duration is a pending input,
not zero cost or a validation error. Invalid entered durations remain errors.

`ResultSummary` presents path, costs, pending questions and one next action for
study, work, travel and preliminary English/undecided plans. Legacy controllers
provide formatted values from the existing models; React does not recalculate
money or eligibility. Detailed calculations, sources, printing and preparation
remain in native disclosures. Summary roots are unmounted before replacement;
the currency converter uses an explicit event instead of mutating React's DOM.
Existing saved-record formats and server access rules are unchanged.

1. Personal route: questionnaire, recommendations, study/work/travel state, budgets,
   continuation/career, comparisons and saving. Preserve incomplete estimates and unknown dates.
2. Account: auth/recovery, API client with runtime validation, CSRF/session handling,
   saved notes/conflict recovery, tasks, savings and housing.
3. Study/work catalogue and travel: detail panels, multilanguage data, English programmes,
   itinerary map, trip calculator, source/price disclaimers and inline currency tools.
4. Video hub: filtering, chapters, consent-based player, saved items and owner editorial tools.
5. Remaining Express routes, DB migration runner, video data and shared data/calculators to strict TS.
6. Remove old UI scripts and duplicate reference documents only after each replacement passes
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
The exact `/react-assets/map-catalog.json` route also stays behind the same gate,
with `private, no-store`; it does not expose the build directory. Docker's build
stage includes the data-adapter sources; the runtime needs only its generated JSON.

`scripts/migrations/react-content.mjs` was used once for mechanical content conversion.
It is not part of the build. Edit `frontend/pages` and `frontend/content/messages.ts`
directly; do not regenerate over reviewed React changes.

## Code review follow-up (2026-10-29)

- `frontend/lib/account-api.ts` owns cookie-session/CSRF transport and bounded,
  validated cursor traversal. Salary, attendance and HSP restores reuse it; a
  record beyond the first page is no longer mistaken for an empty account.
- The legacy host still owns questionnaire state. In particular,
  `assets/js/route-impact.js` is now only a compatibility bridge to the React
  preview and typed transaction controller. Its tested draft contract remains intact.
- Do not delete `assets/js/script.js`, the old catalogues, HTML reference pages,
  or server compatibility re-exports as "unused": remaining pages, build-time
  adapters and regression tests still require them.
- Next architectural step: move questionnaire state and dependent study dates
  into one React-owned page. Answer transitions and native event coordination
  are now typed; the native form remains canonical until its remaining layout,
  catalogue/field layout and result controllers migrate. Startup presentation
  and boot orchestration are now migrated as described above. Preserve
  local keys, saved JSON, optional answers and existing URLs. After parity tests,
  migrate account UI/API contracts and split the remaining Express routes.
- Large shared styles and mirrored translation/catalogue data are technical
  debt, not safe bulk-deletion candidates. Remove each legacy slice only after
  its replacement passes behavior, access-control and asset-reference checks.

## Study field data projections (2026-10-31)

`study-fields-data.ts` prepares the filtered school list, current school/campus
name, city/school options, timing packet and official-school link packet for the
existing React fields/shell. Catalogue IDs, order, campus naming, fee badges and
duration rules come from the same borrowed catalogue/model ports. The projector
reads canonical state without selecting a school, clamping a duration, writing
answers or creating another root/store. The shell retains its existing URL
validation boundary, and English programme routes remain separate.

The legacy host retains its available-city/status/recovery policy and forwards
it to the projector; existing owner changes around retired cities/schools are
not replaced or included in the migration commit. Repeated label/timing/link
builders are removed from the host. Its remaining bootstrap/model normalization,
calculations, translations and status policy still need later migration.

## Study view coordinator (2026-10-31)

`study-view.ts` owns the ordered study refresh: fixed-duration reconciliation,
timing/school/housing/inquiry/continuation/calendar updates, receipt visibility,
native validity and report selection. It borrows the existing canonical state
and model results; total/reserve/savings, tuition and calendar formulas are not
copied. Unified report packets retain their original model identity. The legacy
fallback has a typed presentation projection, including null/zero and unknown
date handling, but no financial calculations.

`study-view-binding.ts` supplies native input validity, tuition-value clearing
and visibility only. React-owned validation attributes/children are untouched.
Housing-calculator drafts remain outside study-budget validation. Every output
keeps its existing renderer/root, and the study shell retires refresh handles.
Read-only refresh does not notify the result coordinator or save answers.

The old JS update body, inline legacy report and duration-refresh mutation are
removed. The host retains canonical normalization/calculation, catalogue/copy
projections and thin model/effect ports. Those remaining model/bootstrap pieces
still need migration; the whole study planner is not yet one React-owned state.

## Study action controller (2026-10-31)

`study-actions.ts` owns explicit school confirmation, catalogue-card selection,
housing-rent transfer, arrival-date deferral and calendar duration selection.
It borrows the canonical study model, numeric parser, school/campus list,
housing-reference validator and existing edit channel. No copied tariffs,
housing sources, saved-answer format or second state store is introduced.

`study-actions-binding.ts` supplies native field writes, enabled duration options,
scroll and focus; it does not edit React-owned children or create another root.
The shell retires these action handles alongside its portals. Disabled/inert
fields, detached forms, incompatible campus confirmation and retired handles
cannot change values or notify the result coordinator. Housing transfers retain
zero as zero, reject malformed amounts and leave all other costs unchanged.

The legacy study host now delegates all five actions; its inline callback
mutations are removed. View/budget projection, duration normalization, fee-change
notification and model calculations still remain in the JS host for a later
slice. This is not yet a fully React-owned planner state.

## Study field edit controller (2026-10-31)

`study-edits.ts` now owns native study-field transitions: the existing order of
housing-reference invalidation, budget-control handoff, numeric parsing, campus
confirmation, tuition clearing, fee reset/reconciliation and update/notification.
It borrows the same mutable study model and its existing parser/reference-rent
function; there is no second answer store or duplicated financial calculation.
The initial rent and city-edit reference now share the original JS helper.

`study-edits-binding.ts` owns the one input/change binding. Select input events
are not applied twice, editable native values remain canonical, and native locks,
known field membership and current values are checked before dispatch. Explicit
aggregate edits still work for comparison, including read-only living controls.
Post-retirement callbacks, detached controls and unknown/prototype field names
cannot mutate the model. The study-shell retirement hook removes these listeners.

`study-plan.js` retains only a thin edit bridge and model/effect ports; its old
transition body and anonymous input/change listeners are removed. Old saved JSON,
raw invalid drafts, source identities and fee/calculation models are unchanged.
The remaining study view updates and confirmation/housing-guide callbacks still
need migration; this does not mark the whole planner as one React-owned state.

## Study plan shell (2026-10-31)

`StudyPlanShell.tsx` owns the study header, legends, housing/residence selects,
course/cost notes, official-school link text, sources, disclaimer and print tools
through one portal root. The typed `study-plan-shell-binding.tsx` creates only the
native adapter scaffold and independent field/output targets. It does not render
legacy HTML inside React-owned children or duplicate financial/date models.

The old `study-plan.js` HTML string, option builders and shell text mutators are
removed. Its existing calculator/controller still owns values and native events;
school, timing, money, fees, continuation, housing and output controllers keep
their existing native targets. Housing/residence fields are uncontrolled native
selects, so model/guide edits and raw invalid input survive shell refreshes.

Flow and dates layouts project the legend and official link through the shell
instead of overwriting React text. Whole targets may still move between steps;
print tools, sources and the official link keep their identity. Credential-free
HTTPS/local source links are checked, and retirement clears all portals, the
form registry and submit listener. Old shell handles and print controls cannot
act after reset/locale replacement. Matching, budget, date formulas, saved formats
and production access rules are unchanged. The larger study controller/native
event orchestration and separate field/output roots still remain to be migrated.

The stricter 1 GiB test run exhausted the mixed options suite's worker after the
new shell added DOM. Its three English-study cases now run in a separate file;
all 13 original test bodies are preserved byte-for-byte. Heap limits and CI
concurrency are unchanged; no tests or assertions were removed.

## Result catalogue composition (2026-10-31)

`ResultShell.tsx` now renders the school/travel catalogue through the same result
root and save-feedback subscription. `result-shell-binding.tsx` owns replacement
and removal of its complete movable target. A malformed or mixed-locale packet
is rejected before the old target or its inspection state is retired.

`result-catalogue-binding.ts` supplies one typed view/controller and registry for
both the cohort and the retained standalone bridge. Existing flow, school-step
layout and comparison callers can still look up their handle and update folding,
selection and comparisons without a nested React root. City/locale replacement,
reset, explicit unmount and cohort retirement invalidate old handles and actions.
Save feedback and live busy/inert/inherited-disabled checks guard both school
selection and comparison; ordinary refreshes preserve disclosure state and focus.

The main host now only projects the unchanged matcher/catalogue/fee/media data.
It no longer creates, places or independently unmounts catalogue roots. Card
identities, exact campus photos, links, ordering, costs and saved formats remain
unchanged. Matching/calculation models and wider study/result controllers are
still legacy; this does not mark the whole site as migrated.

## Result preparation composition (2026-10-31)

`ResultShell.tsx` now also composes the language-preparation advice and the future
work-region picker for a worker who explicitly chose a language school. They use
the existing result root and save-feedback subscription, not additional roots.
`result-shell-binding.tsx` owns their movable targets and retires their actions
with the result. React owns the work disclosure's summary/body; native flow code
may still move or show/hide the whole disclosure.

`result-preparation.ts` validates locale, readonly advice, existing work preferences,
the limited profile projection and credential-free HTTPS rent evidence. The
unchanged `route-path.js` exports its data-only advice presenter for this cohort;
its old panel API remains for the questionnaire and other compatibility callers.
No eligibility, recommendation, tuition, date or housing formula is duplicated.
The main result host no longer builds these panels or separately mounts them.

Same-cohort refreshes preserve work comparisons, native disclosure state and
focus. Save feedback updates both views, while live save/session/inert guards
reject late writes. The picker checks its disabled state before resetting local
comparison state. Locale replacement/reset clears the old portals and pending
picker listeners. Existing school and work-city settings remain independent;
account/local saved JSON and production access rules are unchanged. The result
catalogue and wider native result orchestration still need further migration.

## Travel landing presentation (2026-11-03)

`TravelLanding.tsx` now owns the hero content/actions, planning heading, both mode
card bodies, author-video preview/caption and six shortcuts. `landing-copy.ts`
retains the exact original three-language presentation copy; shared navigation
and planning strings still come from the existing dictionary, not a second one.
`travel-landing.js` is now only a mount adapter. Image load/error handling and
build-hash/shortcut effects are typed, guarded and retired with the shared tree.

The six retained section/button shells are deliberate integration ports: native
mode buttons keep their identity, active/expanded attributes and original map
handlers. Only their children belong to React. The shortcuts shell's aria-label
is a typed boundary effect. Existing native mode/map orchestration still needs
migration; this is not a claim of a sixth fully React page. No CSS, destination,
photo, video, catalogue, calculation, saved format or account API changed.

The no-runtime compatibility extension borrows the same renderer/factories; the
production entry consumes it without loading a second React runtime. Sixteen
new view cases cover copy parity, focus/identity, retained mode events, guarded
shortcut/hash actions, sticky poster fallback, bfcache, independent retirement,
invalid snapshots and text escaping. Actual ESM integration exercises the hero,
locale changes and both shortcut handoffs with the existing calculator draft.
Initial handoff also retains the exact focused shortcut when two links share
one destination, and a captured valid dictionary is painted without a second
potentially failing read after removing the static children.

## Travel mode controller (2026-11-03)

This supersedes the retained-native-mode-button boundary in the landing entry
above. React now owns the complete two mode buttons, their click handlers,
selected class and accessible expanded state. The typed `modes.ts` coordinator
owns section visibility, both hash handoffs, map refresh/scroll effects and the
120ms invalidation callbacks. It borrows the single existing `currentTravelMode`
through typed read/commit ports, not another store or persisted answer. Existing
map/layer functions remain effect ports; no itinerary or budget rule is copied.

`travel.js` no longer has card click/hash handlers or mode/class/aria builders:
its mode entry is a thin coordinator call. Bootstrap supplies the effect ports
before ready-route/map/calculator setup; the later compatibility landing entry
only refreshes the same cohort. The former native buttons retire before any
handlers are attached. Early focus hands to the matching React button, and the
buttons retain identity through locale/state changes. Shortcut hashchange is
deduplicated without changing browser anchors or history. Retirement cancels
pending mode callbacks; persisted pagehide retains the cohort. The two bootstrap
phases deliberately preserve the old `?route=...#buildTripSection` precedence:
initial route/map setup runs first and the later build anchor is applied once by
the compatibility entry, never replayed by ordinary refreshes.

Fifteen new interaction cases cover mode/section/effect order, disabled and
stale controls, unreadable model state, exact focus handoff, optional-map fallback,
timers and bfcache, dictionary failure and unchanged drafts. Existing landing
ownership assertions now require React button ownership instead of native-shell
identity; original Node map/landing behavior assertions remain unchanged. The
ready-route structural test now ends its source slice at the surviving mode
adapter rather than the removed native helper, and validates both slice bounds;
all its original presentation/port assertions remain. Actual
production ESM verifies recommendation-selected mode, both public mode handoffs
and retained button identities. The Leaflet engine and wider page shell remain
to migrate; this is not whole-site completion.

## Typed travel map engine and React city labels (2026-11-03)

`frontend/travel/map-engine.ts` now owns the local Leaflet geography request,
15-second abort deadline, theme/resize/zoom listeners, label overlap, fit/focus
and their lifecycle. `assets/js/travel-map.js` is only a compatibility marker;
the production ESM entry consumes the typed engine once. The compatibility
extension imports neither a React nor a Leaflet runtime and uses the existing
window Leaflet instance. The original page and core bundle ceilings are unchanged.

The engine validates detached catalogue projections through `map-engine-model.ts`
before accepting a view. Original localized copy and city names are retained
verbatim in `map-engine-copy.ts`. React now renders each city tooltip into a
retained empty Leaflet boundary host using the existing custom-place cohort;
there is still one document root and seven clients, not another renderer/store.
Map geometry, positioning and bounds remain Leaflet responsibilities.

Late geography responses cannot recreate retired UI. Workspace removal, full
navigation and map unload abort owned work and disconnect owned observers;
bfcache keeps the live instance. No saved-place records, account requests,
catalogue values, calculations or access settings are changed. Tests use actual
Leaflet and the production ESM graph for geometry, portal identity and locale
changes, with explicit cases for offline retry, malformed data, deadline,
foreign containers, no-Leaflet fallback and detached targets. Two older structural
tests now inspect the moved typed sources instead of the retired JS marker;
their original presentation, security and shared-cohort assertions remain.

Travel is still a hybrid page: native map initialization, route/custom-marker
coordination and the wider shell remain to migrate. This is not whole-site
completion.

## Typed route overlay and React numbered markers (2026-11-03)

`route-map.ts` now coordinates the dedicated route layer with the existing
Leaflet instance and validated engine snapshot. The old route HTML-number builder,
tooltip text mutation and native route renderer in `travel.js` have
been replaced by a thin `renderRoute` adapter. The existing route layer remains
an effect port for compatibility, not a second canonical route store.

MapPanels creates retained empty span boundaries for route numbers. React portals
render their text directly, preserving the original `.route-map-number-marker >
span` shape, dimensions and CSS without an extra wrapper. Route tooltip text uses
the existing React city-label boundary. Reordering and translation update retained
number/label hosts; clearing or retiring the route empties their contents. The
renderer obtains every required live React host before replacing good geometry.
Invalid projections and retired owners cannot redraw a route.

Polyline color, opacity, dash pattern, coordinate order, popup ports, labels,
direction rules and single/multi-city fit behavior are unchanged. Retirement
clears only the dedicated route layer, not unrelated or saved-place markers.
Eleven new actual-Leaflet engine cases and four portal cases cover these contracts;
production ESM also checks the direct span and identity through translation. Two
new structural checks verify the native renderer is gone and existing runtime,
root and bundle ceilings are retained. The old banner structural slice now ends
at the surviving clear-route adapter with explicit bound checks; its assertions
are unchanged. Map initialization, custom/attraction coordination, route-selection
effects and the outer/shared shell still remain to migrate.

## Typed Leaflet controller and explicit calculator route selection (2026-11-03)

`map-controller.ts` now owns map construction, local CSS marker icons, attraction
and custom-marker geometry, popup/editor boundary hosts, selection viewport
effects and the 400/500 ms route/place focus callbacks. The host retains its
canonical catalogue, selections, records and account/storage writers. It lends
validated detached coordinate/identity projections and existing React bindings;
the controller introduces no second route/places store, data writer or renderer.
The old native implementations in `travel.js` are thin adapters now, and unused
crowd/rating HTML builders and the obsolete draft-save adapter are removed.

Each point marker receives its own empty CSS span/icon; Leaflet's global marker
prototype is no longer changed. All visible editor and popup content still comes
from the same React cohort. The existing map/layer/marker references remain real
effect handles for compatibility, not mock maps or DOM reimplementations.

Typed timers reject cancelled or superseded callbacks even when a queued callback
arrives late. City/route/mode/view lifetime checks prevent outdated viewport jumps.
Full navigation, map unload and container removal cancel owned timers, observers,
listeners, editor hosts and marker layers. Bfcache retains live work. The map is
shared with the engine/library consumers: retirement removes owned effects, not
unrelated layers or saved data; the host remains responsible for Leaflet removal.

`TripCalculatorBinding.selectRoute` now changes the controlled React selection,
recalculates with the existing canonical model and saves the same v1 draft.
Optionally it opens the existing budget details and focuses the retained select.
Map activation and ready-route budget actions no longer write select values or
reconstruct budget UI externally. Unrelated date/number/currency edits survive;
unknown routes, detached fields and retired clients cannot trigger a save.

Thirty new controller/actual-Leaflet cases, eight calculator-route cases, two
structural checks and the production ESM integration cover these boundaries.
Existing Node interaction bodies remain unchanged. Two older structural tests
now inspect cancellation/editor ownership in the moved typed source; their
original rendering, shared-root, safe-text and storage-separation assertions
remain. Existing page/core/extension size ceilings, URLs, translations, formulas,
saved formats and owner-only settings are unchanged. The native bootstrap,
canonical catalogue projections and wider/static/shared shell still require
migration; whole-site completion is not claimed.

## Typed migration runner and bounded startup connection recovery (2026-11-03)

Render deployment `dep-dbkpgabbc2fs73854n9g` built its Docker image but exited
at the initial `pool.connect()` before any migration SQL, with pg-pool's
`Connection terminated due to connection timeout`. Its automatic restart
connected successfully, but the deployment had already been marked failed.

`server/typed/migrate.ts` now owns the existing sorted migration/transaction/
advisory-lock flow; `server/migrate.js` retains the same public export and CLI.
Only acquiring the initial client retries recognized temporary connection
errors: four attempts maximum, with 1/2/4-second waits and the unchanged
5-second per-acquisition pool timeout. Exhaustion propagates the final error.
Authentication, TLS, unknown and SQL errors are not retried; every nested cause
must also be recognized. Retry warnings contain only attempt/delay metadata.
Migration statements and transactions are never automatically replayed.

Twenty-three added tests cover the exact Render error/cause, recognized and
fatal codes, bounded retries, error identity, safe logging, sorted filenames,
unchanged SQL, single transaction execution, rollback, unlock and client release.
No SQL migration, database URL, pool size, TLS policy, authentication setting,
account writer or frontend bundle budget changed. This fixes startup resilience;
it does not claim that the remaining hybrid pages have been fully migrated.

## Typed canonical travel place records (2026-11-03)

`frontend/travel/place-records.ts` is now the sole owner of restoring and
explicitly writing the existing `japanPlaceStatuses` / `customJapanPlaces`
records. The native bootstrap borrows the same status object and place array;
it no longer parses/stringifies records, allocates IDs, mutates stored rows or
constructs account-save payloads. React lists/popups and Leaflet still receive
the same canonical records through existing effect ports, not a second store.
The module joins the existing map-engine extension; no script/runtime/root or
larger bundle limit is introduced.

Restoration remains read-only, retains extra/unknown record fields and applies
the original coordinate/identity filter without rewriting damaged storage.
Explicit actions retain local-first/account/effect ordering, metadata, default
name aliases and sentinel, title truncation and timestamp/underscore IDs.
Storage failures preserve usable memory and independent account actions.
The current map owner's lifetime gates writes: bfcache keeps records usable,
but full navigation or retirement cannot save through stale callbacks. Invalid
city identities/statuses are rejected before persistence. Unknown custom-place
IDs (including prototype-shaped strings) remain ordinary data, never object
prototype writes.

Thirty typed record tests and four added Node ownership/integration checks
cover these boundaries; all prior test bodies remain unchanged. The remaining
catalogue projections, bootstrap/language coordinator and static/shared shell
still require migration. This is not whole-site React completion.

## Shared React document chrome and header controller (2026-11-03)

`SiteHeaderView.tsx` / `SiteFooterView.tsx` are pure JSX factories shared by the
five React pages and the travel document. Their interaction state is managed by
one typed `site-header-controller.ts`, not duplicated React/native menu logic.
The React wrapper subscribes to it with `useSyncExternalStore`; the travel
document borrows the same renderer through its existing document-scoped tree.

`travel/document-entry.ts` starts the document-level migration with the header,
skip link, footer and anchor-reveal coordinator. It reads the existing language
and theme via ports (no second dictionary, preference store or account writer).
It replaces only the unowned native fallback chrome, retaining link destinations,
theme/language controls, early focused controls, pointer-safe menu behavior and
responsive/scroll effects. Native `site-ui.js` and preference DOM writers skip
the React-owned chrome. The original native theme/language preference functions
remain the persistence owner until that separate coordinator is migrated.

The compatibility document artifact is bounded at 9,500 raw / 4,000 gzip bytes;
production consumes it into the same ESM graph and one React renderer/root.
Every existing page and island ceiling remains unchanged, including the complete
travel graph's 478,000 raw / 145,000 gzip ceiling. The new entry is not another
framework runtime or a declaration of whole-page completion.

Forty controller/chrome cases, the existing five-page/header regression cases,
two structural Node checks and actual production ESM menu/preference assertions
cover the handoff and disposal. Static main-layout/summary parents, catalogue
projections, native bootstrap/locale coordinator and the remaining legacy pages
still need migration; travel remains a hybrid page at this checkpoint.

## Strict typed travel page controller (2026-11-03)

`travel/page.ts` now owns travel selection state, catalogue-to-JSX projections,
bootstrap/query precedence, public commands and language/navigation lifecycle.
`page-contract.ts` declares the borrowed providers; route, city, custom-place and
calculator packets are checked against the actual view types. There is no second
catalogue, dictionary, saved-record store, Leaflet instance or yen formula.
Production imports `page-start.ts`, not the former native `travel.js` controller.
The latter is now a classic-only facade whose diagnostic aliases borrow the
same live controller; it contains no UI, mutable selection or event handlers.

Mount is idempotent per document. A retired document cannot silently restart.
The controller preserves bfcache instances, rejects foreign documents/locked
globals before UI mutation, restores prior public descriptors on teardown and
does not overwrite an integration that replaced a command after mount. Full
retirement cleans every shared-root client, including later currency/account
bindings; stale callbacks cannot recreate UI or write place records. Previously
absent public commands remain callable but inactive, preserving the old API's
safe refusal after navigation rather than throwing a missing-function error. The shell
repairs an externally detached original main only during disposal so React can
unmount that exact node without a `NotFoundError`; no HTML is reconstructed.

Actual production ESM and compiled-controller regressions cover initial and
repeated mount, shared provider identities, locales, raw edits, query/hash order,
bfcache, full navigation, detached main/pending geography, descriptor restoration,
invalid commands, no-Leaflet operation and safe manual-input fallback. Existing
behavioral map/landing tests remain unchanged; ownership metadata now reads the
actual TypeScript owner instead of the compatibility facade.

The classic-only controller artifact has a 16,000 raw / 6,000 gzip ceiling and
borrows the existing React/Leaflet APIs. All prior page/island ceilings remain
unchanged. Native preference coordination in `assets/js/script.js` and the rare
unrepresentable-number fallback still require migration; this checkpoint is not
whole-page or whole-site completion.

## Test resource lifecycle (2026-10-30)

The planner integration suite uses `test/helpers/browser-fixtures.js`: compiled
VM scripts are reused, but each page still has its own jsdom window, storage and
globals. Closing a fixture first unmounts planner React roots (including modal
roots), then closes the window. An `afterEach` fallback also closes fixtures left
open by a failed setup or assertion. Do not share a live page between tests.

`pnpm test` runs at most two test files concurrently to bound memory and CPU
contention on small CI runners. Tests within a file retain their normal order;
coverage and the application runtime are unchanged. Investigate CI heap failures
with the same Node major and a constrained heap rather than simply raising its
limit. Keep testing the clean staged export when the worktree has unrelated edits.
The overall CI job is bounded at 20 minutes so both complete regression suites
can finish on a hosted runner; this does not change heap limits or skip tests.

### Process-bounded planner regression suites (2026-10-31)

The Linux CI run for `892b333` still exhausted its approximately 2 GiB V8 heap
inside the single 99-case `personal-route.test.js` process. Compiled-script reuse
and React/window cleanup remain necessary, but did not bound that process's
accumulated VM/jsdom cost across the entire suite. This was a test-runner failure,
not a failed Render deployment or a reported application assertion.

The same 99 test bodies now run in ten thematic `personal-route*.test.js` files,
with shared setup in `test/helpers/personal-route-fixture.js`. Node's normal
file-level isolation releases each worker after its suite; concurrency stays at
two. No heap limit, assertion, test selection or runtime behavior was changed.
Every suite retains `afterEach(closeFixtures)` and page-local storage/globals.
`browser-fixtures.test.js` checks unique titles, mandatory cleanup and a maximum
of 14 cases per planner suite so future additions cannot silently recreate the
monolithic worker. Split a suite instead of increasing that budget.

Local verification: 849 application tests passed with a 1 GiB V8 heap per
worker, and all 516 React tests passed. The final bootstrap/import checks and
the separate dirty-worktree recovery test also passed. Production access rules
and application files are not changed by this test-only restructuring.

### Account dashboard, documents and tasks (2026-11-04)

`frontend/account/dashboard-entry.ts` preserves the early classic
`assets/js/account-dashboard.js` URL. Its deferred imports borrow the account's
existing production React renderer. `DashboardPanels.tsx` and `TaskPanels.tsx`
own the real progress/next-step/budget/document hosts, task page and editor;
there are no nested native builders. The static account shell and its URLs,
styles, authenticated API, CSRF handling and authoritative account arrays stay
unchanged. Shared checklist writes now run through `task-controller.ts`;
saved-to-task delegates to the same service rather than replacing the task
array independently.

Controllers bind to one document/account generation. Delayed responses cannot
update a logged-out or retired owner; pending operations are deduplicated. A
short-lived acknowledgement overlay reconciles overlapping checklist GETs with
newer successful edits/deletions. It clears when reads settle, and is not a
second persisted cache. A late editor save cannot close a newer editor.

Before replacement, 72 independent DOM fingerprints were captured from commit
`61813348baf8ac3e5e3b90538cadac9a07afd9d5`: 24 task/document/progress/budget
states in Russian, English and Japanese. Their frozen manifest is checked
alongside the unchanged 78 account integration tests, previous saved/route
fingerprints and 30 new behavioral tests. Existing native integrations may
dispatch non-bubbling form/control events; small effect subscriptions preserve
those integrations while JSX remains the sole owner of the actual fields.

This is a bounded migration checkpoint, not completion of the whole site.
The remaining native account shell/auth, ledger, housing/guide-tool owners and
remaining route/journey integrations still require separate migration and
regression verification. Never replace the pre-migration proof to make a new
view pass, or include unrelated dirty files in this checkpoint.

### Saved salary scenario (2026-11-04)

`guide-tools-entry.ts` retains the early `account-guide-tools.js` URL and its
pure `parseSalary` API. The real account widget is now `GuideSalaryPanel.tsx`,
not a wrapper around the former native builder. Its controller adopts the
existing host, borrows the account renderer and clears private content on
logout, document replacement and full page teardown. No account HTML, styling,
saved-record format or authenticated endpoint changed.

`parseAccountSalary` validates the saved envelope and string inputs, then uses
the guide's existing `salaryResult` formula. Stored totals remain untrusted;
negative money after entered expenses remains a valid scenario. This display
has no network/storage/ledger writer. Its optional currency buttons use the
existing visitor converter and are rejected for hidden or retired owners.

Thirty-six independent pre-migration DOM fingerprints from `959a80d` cover
twelve saved/invalid/empty/date states in RU/EN/JP. The old pure-model VM test
still works without a document or React runtime. Ten additional behavior/model
tests cover validation, read-only rendering, locale changes, logout, owner
isolation, removal and teardown. This is not the final migration checkpoint:
housing and the remaining native shell, ledger and route owners are still
tracked separately.

### Shared housing data, comparison and account preparation (2026-11-05)

`housing-data.js`, `housing-guide.js` and `account-housing.js` are generated
compatibility URLs for strict TypeScript and real JSX. The canonical catalogue
and pure model live under `frontend/housing`; their existing source dates,
numeric coercions, missing-value semantics and formulae are unchanged. The
public guide borrows the route renderer, while the account parent directly
embeds the same component in its existing React tree. Neither adds a renderer,
saved-answer store or network writer. The housing parent uses pure photo/step
DTOs rather than native visual factories. The old visual factory API remains
available for compatibility and its unchanged integration tests.

The comparison owns only a transient draft. Blank costs are unknown, not zero;
estimate-fill preserves explicit values. Applying rent requires confirmation
and transfers no ancillary costs. Material city, school, type or period changes
invalidate the old confirmation. Unrelated task/rate refreshes now retain the
draft, focus and disclosure instead of unexpectedly erasing entered figures.
The account's six housing tasks still use the authoritative dashboard task
service, existing keys, authenticated API and CSRF handling. Logout clears the
private tree and rejects delayed actions. A private amount copied into the
shared currency converter is also cleared on logout, including a manual-rate
draft; public travel comparisons and public exchange-rate preferences remain.

Independent pre-replacement proofs pin 1,301 model cases in eight groups,
60 shared-guide DOM states and 54 account DOM states in RU/EN/JP. Their manifests
must not be regenerated to fit migrated output. The original 11 housing-guide
and 78 account integration test bodies are retained. Thirty additional housing
behavior tests and three converter privacy tests cover the ownership/lifecycle,
partial-input, explicit-write and delayed-response boundaries.

This finishes the connected housing cohort, not the whole migration. Native
account shell/auth/ledger and remaining journey/route owners are still pending.

Verification: the clean export passed 1,021 application and 1,793 React tests;
the owner worktree passed 1,027 application and the same 1,793 React cases, with
a 1 GiB worker heap and concurrency two. Both strict builds, the sparse build
using 21 actual Docker inputs, 97 JS syntax checks, all prior bundle ceilings,
dependency audit and redacted secret scan passed. All 16 unrelated edits remain
byte-exact. New data/guide/parent ceilings are 7,500/3,500, 45,000/17,000 and
28,000/11,500 raw/gzip bytes; no existing ceiling was increased.

Browser QA used the production scripts/CSP with synthetic local in-memory data
and database access disabled. Entered rent survived estimate-fill, six-task import
and completion. Public comparison cancellation and explicit confirmation passed;
only rent/type/reference crossed the callback. Logout cleared private housing,
converter amount and manual-rate draft. Neither test page logged warnings/errors;
the public fixture had no duplicate IDs or horizontal overflow. Temporary tabs
and servers were closed; no production account records were used or changed.

### Account ledger, budget editor and canonical planner model (2026-11-05)

`LedgerPanels.tsx` now owns the actual savings card, budget chooser/statistics,
entry form, spending chart, filtered history and native-dialog editor. Eight
non-overlapping retained hosts borrow the existing account React renderer;
the HTML shell, CSS, URLs and financial API/CSRF contract stay unchanged.
`account-planner.js` and `planner-model.js` are generated compatibility URLs.
The latter exposes the canonical pure TypeScript rules without requiring DOM
or React, preserving numeric coercion, dates, search and CSV escaping.

The ledger controller uses the same authoritative account arrays, not another
persisted store. It owns only transient form, filter and pending-operation
state. Account/read generations reject responses from retired owners, older
refreshes and superseded budget switches. Budget selection commits currency
and entries together. A successful late entry save cannot erase a draft for
another budget, and a late editor acknowledgement cannot close a newer editor.
Validated acknowledgements must match the intended amounts, currency and text;
failed writes retain raw input and do not report confirmation. Existing currency
locks and explicit deletion confirmations remain. Logout clears private fields
and invalidates pending work without deleting stored records.

Optional Japanese readings and currency shortcuts use the existing shared
dictionary, parser and converter. They are rendered as JSX rather than applied
by a second DOM owner. Typing in an editor updates only that editor, avoiding
reformatting the unrelated history and money panels. Form nodes and caret stay
stable across language changes; non-bubbling legacy integrations still work.

Independent pre-replacement evidence from `bfc1bb5` freezes 54 budget/editor
DOM states in RU/EN/JP and 943 pure planner cases across seven families. The
original 78 account integration tests are retained byte-for-byte after newline
normalization. Thirty-five new behavior tests cover drafts, retries, duplicate
submits, acknowledgement validation, read/write races, currency locks, owner
retirement, CSV safety and optional shared decorations. These frozen proofs
must not be regenerated to fit the replacement UI.

This is not whole-site completion. Native account shell/auth and remaining
journey/route owners are still pending. Typed compatibility commands for those
shells do not count as complete React UI ownership.

Verification: the clean export passed 1,024 application and 1,889 React tests;
the owner worktree passed 1,030 application and the same 1,889 React tests,
with no failures or skips, a 1 GiB worker heap and concurrency two. Strict
production builds, the sparse build using 21 actual Docker inputs, 97 JS syntax
checks, existing bundle ceilings, dependency audit and redacted secret scan
passed. The new ledger/model ceilings are 68,000/24,000 and 3,000/1,500 raw/gzip
bytes; no existing ceiling increased. All 16 unrelated files remain byte-exact.

Browser QA used production scripts/CSP, synthetic in-memory records and disabled
database access. A failed entry save retained its draft; an explicit retry saved
once. Editing and creating budgets, currency locks, atomic JPY/USD selection,
history search, RU/EN/JP changes, Japanese readings and the shared converter
passed. Logout cleared private names and form fields. The final page had no
duplicate IDs, horizontal overflow, console warnings or errors. Temporary QA
tabs/server were cleaned up; no production records were used or changed.

### Account authentication, profile and typed request/bootstrap service (2026-11-05)

`assets/js/account.js` is now generated from `frontend/account/account-entry.ts`.
The retained URL exposes the same canonical account state and request service to
classic integrations; it does not introduce a second account cache, renderer,
cookie, endpoint or password store. Original copy and override order live in
`account-copy.ts`; the browser-import projection is a separate typed pure model.

`AuthPanels.tsx` owns the actual guest introduction, login/registration, recovery,
verification and profile fields. The controller adopts three non-overlapping
hosts and preserves field identity, raw drafts, caret and tab focus across locale
changes. Existing non-bubbling integration events remain supported. Real browser
submits retain native constraint validation; explicitly dispatched integration
submits still use the original server validation contract. Hidden credential
forms, inert/disabled controls and detached owners cannot submit. The existing
profile/logout/import commands remain callable while the profile view is hidden,
as required by the retained integrations, but still require a live account.

Pending actions are deduplicated and scoped to the document/session generation.
Late login, initial-session, profile and 401 responses cannot overwrite or log
out a newer account. Profile acknowledgements must match the intended owner,
name and language. Failed writes retain input. Logout/full page teardown clear
passwords, private profile fields, CSRF and canonical private arrays; bfcache
navigation retains drafts. Browser import keeps original local records, batches
the same authenticated endpoints, stops after owner retirement and treats its
completion marker as optional rather than as a second persistence authority.

Before replacement, 57 independent auth/profile DOM-and-field snapshots were
captured from `21aafe6` in RU/EN/JP. Their frozen manifest and all original 78
account integration bodies remain unchanged. Thirty-one additional behavior cases
cover optional shared readings, retries, duplicate submits, input/selection retention, session races,
acknowledgements, import isolation and teardown. Four ownership/build/privacy
tests pin actual JSX ownership, exact mirrors, bundle limits and GET/HEAD gating.

This is not whole-site completion. The account navigation/header/notice shell
effects and remaining journey/route UI/controllers still require migration.

Verification: the clean export passed 1,028 application and 1,977 React tests;
the owner worktree passed 1,034 application and the same 1,977 React cases, with
no failures/skips, a 1 GiB worker heap and concurrency two. Both strict builds,
97 JS syntax checks, all previous bundle ceilings and the sparse build using
21 actual Docker inputs passed. The new core ceiling is 65,000/22,000 raw/gzip
bytes; it borrows the existing renderer. All 16 unrelated edits stay byte-exact.

Dependency audit found no advisories. Secret scanning has a narrowly scoped
exception for the 33 exact, frozen SHA-256 DOM fingerprints that the generic
API-key rule mistakes for credentials. This is not a file-wide or auth/token
exemption: the manifest remains independently hash-pinned. No real credentials,
API keys or production records are present in those synthetic snapshots.

Browser QA used the production scripts/CSP with an in-memory synthetic account
and database access disabled. Login/profile drafts survived locale changes and
deliberate network failures, followed by explicit successful retries. Logout
cleared hidden passwords, profile names and email text. Recovery requests were
simulated without sending mail; registration tabs retained their layout. The
final page had no duplicate IDs, horizontal overflow or console warnings/errors.
The temporary tab and server were closed; no real account was edited.

Two earlier salary test setups scraped formatter functions from the classic
source. They now use the actual formatter services installed by the typed core,
without altering any of the 46 salary assertions or their frozen DOM manifest.

### Account navigation, heading and notices (2026-11-05)

- `NavigationPanels.tsx` owns the retained sidebar (including mobile navigation), page heading/avatar/greeting and notice text. `navigation-controller.ts` owns URL/focus/visibility/notice-placement effects and the 6.5-second superseding timer. The only selected-view value remains `plannerUi.view`; there is no second account store, request client, persistence layer or renderer.
- Sidebar SVGs borrow the canonical dashboard icon system. Former dashboard icon and greeting roots have been removed; their existing compatibility attributes are preserved without nested roots. Arrival-mode headings delegate to the same navigation owner. Legacy `preparation` hashes still resolve to tasks; unknown hashes resolve to overview, preserving the query string.
- Logout/full document retirement clears private heading/notice content and timers without deleting saved records. Guest/hidden/inert/disabled/detached navigation controls cannot perform private actions. Full pagehide removes listeners and roots; bfcache navigation remains active.
- Independent pre-migration navigation proof: 63 states (21 each in RU/EN/JP), source `66fe94e826af3b5e5453e4caacd7f26eff7272f9`, SHA-256 `09e48e1bf6b7159dd5e53bc51d65d88c26cfe5f3a72632ed5b406e9d8cb4bb96`. The 57 auth proofs and original 78 account integration test bodies remain frozen. Semantic comparisons ignore only the new ownership markers; content, original attributes, URLs, active states and dialog placement remain checked.
- This is a migration checkpoint, not completion of the entire site. Remaining journey/personal-route/native integration owners must be audited and migrated before the persistent goal can be marked complete.

### Account loading/error/retry UI (2026-11-05)

- `StatusPanels.tsx` owns the actual loading/error content and retry button in the two retained status hosts. `status-controller.ts` owns only transient presentation and retry deduplication, not account records, requests, sessions or persistence. It borrows the existing planner artifact and shared account renderer without raising previous bundle ceilings.
- Canonical account/session services now delegate prepare/start/fail/finish/reset/retire instead of imperatively building or binding status UI. Retrying still calls the same authenticated load path and GET endpoints; only the session owner reports errors. Logout/new loading generations retire stale retry authority, and full pagehide removes roots/listeners while bfcache retains them.
- Original pre-migration status evidence: 24 states (8 each in RU/EN/JP), source `fa6a6f12f3bc873daf8743ebff334bf2b439cf0f`, SHA-256 `58c777bda9ca6176df30af328cb521e5d1bc6377f4a547580ac99b733df5b9e7`. Original navigation/auth proofs and all 78 integration test bodies remain frozen; only new ownership markers are ignored in semantic comparisons.
- The native preference adapter now excludes all actual account React ownership boundaries, not merely top-level/travel roots. React remains the sole translator for those subtrees; native startup/fallback content still translates normally. Logout also clears a stale load-failure notice when no successful navigation render had yet recorded an owner.
- Remaining route/journey UI and native integration owners still require migration and a whole-site completion audit.

### Journey dates card and course quote status (2026-11-05)

- `StudyDatesCard.tsx` creates the actual section, heading, visibility and course-status paragraph in JSX, using the existing study-shell renderer. The same shell composes retained receipt, course-note and official-link outputs with layout effects; it never moves input controls or creates another form/answer/fee/date owner. Course-status text is also React-owned outside journey mode.
- `journey-dates-entry.ts` replaces the authored classic date UI builder with a strict, generated projection at the same public URL. It forwards the current school/media packet to the existing receipt binding, the hint to the existing navigation binding, and official URLs through the existing sanitized school-link binding. The native flow coordinator no longer creates or mutates course-status text or the new React-owned visibility classes.
- Independent before-migration evidence contains 24 states across RU/EN/JP, including exact/missing quotes, undated and gated/absent-card states; source `68c43466da4e591e1e8097c08a2bf900b8ccae32`, SHA-256 `4fd1ed41fbd10a35f65fdfdf418477517a3dac58d81a0a366710567b9e764dce`. The complete original journey integration file remains frozen at SHA-256 `4143780a70bfe15cf277dfab5400865132600d6a88941343aa2b222005c6ab4c`; only new ownership metadata is ignored by semantic comparison.
- The dates projection is capped at the original classic script footprint (4350 raw / 1891 gzip bytes). Prior page/island ceilings are unchanged; the JSX borrows the existing route renderer.
- This is not whole-site completion. The wider study-shell scaffold, remaining journey/flow interfaces and native integrations still need migration and the final ownership audit.

### School inquiry letter UI and controller (2026-11-05)

- `SchoolInquiry.tsx` owns the entire disclosure, language selector, readonly letter, copy action, official link and status in JSX. It is a portal of the existing study-shell root, not a new renderer or an imperative form inside React. The retained layout may move the whole disclosure; teardown returns that target before unmounting it.
- `school-inquiry-model.ts` retains the original letter templates and delegates school/campus/duration/date validation to the canonical catalogue and study calculator. `school-inquiry-entry.ts` generates the same classic URL and forwards mounting to the live shell. No account record, answer cache, mail request or separately persisted letter is created.
- The typed controller owns only the transient letter/clipboard intention. Real locks and detached/retired controls are refused; retained folded-page copy proxies still work. Pending copies are deduplicated. A route change or retirement invalidates late clipboard completion, and a failed copy offers manual selection without stealing focus after the user moved elsewhere. Official links are sanitized at the view boundary.
- Independent proof captured before replacement from `98b5c21569effab440703edc212e0f2ef01409c2` freezes 72 native UI frames and 672 complete letter results across RU/EN/JP, dated/undated/invalid states and language levels. SHA-256: `4e5aa91092fb512e988ef21995ae5341dffba00f12f2e66e385c22ddfdbf885d`. The original three inquiry integration bodies remain unchanged. Semantic comparison ignores only new ownership metadata and textarea default-value/spellcheck reflection; readonly value, language, control state, links and all content remain independently checked.
- The generated projection stays below the original script footprint (14904 raw / 6378 gzip bytes). Prior bundle ceilings are not raised. This checkpoint is not whole-site completion: the wider study scaffold, journey/flow UI and remaining native controllers still require migration and the final ownership audit.

### Shared route flow and journey page layouts (2026-11-05)

- `FlowLayout.tsx` owns actual disclosure/section wrappers, headings, navigation, status, footer controls and final subtitle in the existing result root. `JourneyLayouts.tsx` owns study/work columns, empty navigation outlets, sidebar and the school help card. Retained fields and output targets are adopted whole; native field identity, FormData, listeners and focus are preserved. No new answer, financial, date, persistence or account owner is introduced.
- The four classic URLs for route-flow, journey-next, journey-school and journey-summary are generated from strict TypeScript entries. They borrow the existing result bindings and canonical models, not another renderer. Temporary school placements use return anchors, including when a city change replaces the catalogue. Reset generations and detached/retired controls cannot navigate; real inert/disabled locks are respected.
- Original independent evidence from application source `a54746b1fd2560ba07aae750ad8ddf1625dd2f55` freezes 240 complete DOM/state frames (10 scenarios, 3 languages, six pages plus print/restore), SHA-256 `9fbd8e157e3f44cc4849c60a2bbdc7cf3a5a68cd645eefcd8bb8e1a944a2c874`. The proof and entire pre-existing journey integration file remain unchanged. Semantic comparison ignores only new ownership markers. Print tests synchronously require every detail open and all other DOM/content unchanged, then exact restoration; the original asynchronous print capture could race existing work-card toggle timers and is not rewritten to conceal that nondeterminism.
- A separate original application export with exactly the 16 retained user files independently reproduces the user's different college-restore policy. Its 24 hash-only deltas are frozen at `0b90682f17af51afa37aa45ff35a90ca2389692f8cff43adf65e515cf18cfaf4`; the test selects only between the two exact, hashed input sets. No field values, details, paths, totals or assertions are relaxed, and unknown inputs fail instead of accepting new output. The unchanged primary proof remains authoritative for the published source.
- Projection ceilings are the original classic script footprints: route-flow 19526/6943, journey-next 13427/5568, journey-school 5388/2303 and journey-summary 2490/1180 raw/gzip bytes. Earlier budgets are unchanged. The CI-only successor `6c69d68b31db6f6266eb817a568ba646d7768f98` splits full React coverage into two shards at the same 20-minute limit; both application shards, both React shards, secret scanning and the stable aggregate passed, and its Render deployment succeeded.
- This is not completion of the whole migration. The wider study scaffold, career/housing UI and other remaining native integration owners still need migration and a final whole-site audit. Only verified source may be published.

### Study-career model, controller and actual future UI (2026-11-05)

- `StudyCareer.tsx` owns the entire future/career section, checkbox, sector selector, explanatory disclosures and region picker in the existing result root. `WorkGuideInline` reuses the canonical guide content as JSX, without native slot construction or another renderer. The modern page no longer builds unused, detached legacy guide content. Whole continuation targets retain their original return positions.
- `study-career-model.ts` keeps canonical normalization, summary, account note and tasks. It borrows existing study/continuation/housing/guide models; a planned qualification is not treated as already earned. The strict controller owns transient inspection and presentation only. Changes notify the sole route-session writer; there is no second answer store, persistence layer, request client or account write.
- The old `study-career.js` URL is generated from the strict entry, capped at the original 23,178 raw / 8,408 gzip bytes. Existing ceilings, public URLs, languages and owner-only access are unchanged. Retirement and real hidden/inert/disabled/detached locks prevent stale writes; native field identity and focus are retained.
- Independent native proof was captured from `29a843f675b0e51f5bccd129411a3e45ec35ff86` before replacement: 1,194 complete model results and 30 whole DOM/field/detail/answer frames across RU/EN/JP, both modern and legacy layouts. SHA-256: `9737e2b06a5c1163ba6d841fc42b6a3cea00e876059a7e7f203fbb45dbbd3a62`. Both whole original journey integration test files and the earlier 240-state flow proof remain frozen. Semantic comparisons ignore only new ownership metadata.
- Verification: all 1,050 application / 2,249 React tests passed in the clean export, and 1,056 application / 2,249 React tests passed with the 16 retained user files. No failures, skips or cancellations. Owner/clean strict builds, the sparse 21-input Docker-source build, all previous bundle ceilings and 97 JS syntax checks passed. Production dependency audit and clean-source secret scan found no findings. The career projection is 14,512 raw / 6,284 gzip bytes, below its native predecessor.
- Browser QA used restrictive production CSP and synthetic GET/HEAD-only responses with database access disabled. RU/JP/EN work screens retained the canonical city, field and enabled stage; cancelling the existing impact preview retained the old plan and budget. All six English journey pages had one form, one career section, no duplicate IDs and no horizontal overflow. Light/dark rendering and console logs were checked; the temporary tab/server were closed without changing production records.
- This checkpoint is not whole-site completion. The wider native study scaffold, housing/integration controllers and remaining native UI owners still require migration and a whole-site completion audit.

### Journey housing hosts and controller (2026-11-05)

- `JourneyHousingShell.tsx` owns the production editor/report hosts in JSX. Both existing housing presenters now borrow the one `ResultShell` root, replacing two independent roots. Older whole-target callers also share one result root; no imperative housing-content fallback remains. Moved report targets are returned before root disposal.
- `journey-housing-owner.ts` validates presentation packets before replacement and owns transient lifetime/visibility only. `journey-housing-controller.ts` forwards explicit edits to the original route-session callback and projects the canonical housing/journey/budget models. It does not create a settings cache, answer store, calculator, persistence or request client. The public facade retains method order, exact argument identity, policy objects and live model hooks.
- `journey-housing.js` is generated from the strict entry at the same URL, capped at its original 20,461 raw / 8,597 gzip bytes. Earlier ceilings and owner-only access are unchanged. The existing career owner receives future-stage visibility instead of another controller mutating its JSX attributes.
- Independent pre-migration proof from `b6f84843c890ee2f1c8f468bc85dd13da8617466` freezes 27 complete editor/report/dialog/field/focus/answer/calculation states across RU/EN/JP: preview, cancel, apply, buffer changes and final report. SHA-256: `1c58b07183d7e084399e96e489f503c71ce3ccf4f2c0b2700ff41c91eb5a69ba`. The prior 240-state whole-flow proof and both whole original journey integrations remain frozen. Comparisons ignore only the new housing ownership attribute. Existing fixture/source guards read the authored typed constants and model forwards instead of scraping a minified generated facade; behavioral assertions are retained.
- Teardown now retires shared result roots before their child portal markers. The new regression first reproduced three redundant child-removal commits during disposal, then zero after the ordering fix. One initial clean application worker exhausted its 1 GiB heap; diagnostic manual-GC runs were kept separate from verification. The unmodified 42-case journey file and both final complete application/React suites passed with the original 1 GiB limit and no manual collection, exclusions or relaxed assertions.
- Final verification: clean export 1,054 application / 2,262 React tests; retained-user worktree 1,060 application / 2,262 React tests. All passed without failures, skips or cancellations. Both strict builds, sparse build from the 21 Docker builder inputs, 97 JS syntax checks, unchanged previous bundle ceilings, production dependency audit and clean-source secret scan passed. The generated housing facade is 17,699 raw / 7,996 gzip bytes, below its native predecessor.
- Browser QA used production CSP, synthetic GET/HEAD-only responses and disabled database access. Preview/cancel kept the original housing amount, explicit apply recalculated it, and RU/JP/EN changes retained selections. All six English pages had one editor/report pair, one form, no duplicate IDs or overflow; the report contained no controls. Six additional locale cycles after the teardown fix produced no console errors/warnings or duplicate hosts. Light/dark presentation was checked, and temporary tabs/servers were closed without changing production records.
- This is not whole-site completion. The wider native study scaffold, journey integration controller and other remaining native UI owners still require migration and a whole-site completion audit.

### Journey integration controller and actual itinerary (2026-11-05)

- `JourneyIntegration.tsx` owns the route itinerary, legal notes and legacy compatibility fields in the existing `ResultShell` root. The strict controller delegates to the canonical journey model and forwards explicit field edits to the original session callback. Modern routes no longer create unused legacy fields. A synchronous rent-change callback is allowed to replace state before the controller reads and notifies it.
- Independent evidence from `2407bbb` freezes 30 model triples and 105 complete UI/state frames; SHA-256 `6d3d2d160b0103ec04030a9681a760ae63b57b34bf40b77586bf404e2a0eace5`. Both entire original journey integration files and the prior 240-state flow proof remain unchanged. The generated old-URL facade remains below the native 28,206 raw / 10,641 gzip byte ceilings.
- Published checkpoint `f49bae4e81980945a6ab9ef5503e4a79e7b48982` passed clean/retained-user application suites (1,058/1,064) and both 2,304-case React suites, strict and sparse builds, six CI checks and Render deployment. Browser verification used synthetic GET/HEAD-only responses, production CSP and disabled database access. All 16 unrelated files stayed byte-exact. This was not whole-site completion.

### Detailed overview and affordability alternatives (2026-11-05)

- `RouteOverview.tsx` now owns the real overview, stages, cost breakdown, clarifications, compact summary and print/navigation controls. `Affordability.tsx` owns the real candidate cards and inspect/confirm/cancel controls. Production composes both in the existing result root; the affordability section is moved whole and retains its inspection state. No secondary answer, budget, date, catalogue, network or persistence owner is introduced.
- Strict overview/affordability models borrow canonical fee, budget, continuation, housing and journey services. Candidate inspection does not change the plan. Explicit confirmation rechecks current state, rebuilds the candidate and forwards a fresh clone once. Stale, busy, hidden/inert/disabled, detached and retired writes are refused. Native read-only hidden-page print proxies remain available while real locks and retirement are respected.
- Native evidence was captured before replacement from `f49bae4`: 45 overview model results / 180 UI frames, SHA-256 `71b29cfff42607ce72ce4e4cfcbf2a4f50f2719f809cafc313ec8c46faef6dc1`; 14 affordability model results / 36 UI frames, SHA-256 `c424c79fdd7839152b13505ad5aa2bee08e607e0bbee3ba80f28ba7986713467`. All 81 combined native-proof and earlier whole-flow tests pass. Only new ownership metadata is ignored; old whole-file and full-flow hashes are retained. Lazy image properties are assigned like the native implementation rather than weakening DOM comparisons.
- A separate original-source reproduction confirms the old undated candidate review throws `RangeError: Invalid time value` in all three languages. The typed formatter now displays the existing unknown label for an absent date; it does not invent a departure date or allow a later-departure candidate. Dedicated RU/EN/JP regressions cover that correction. A focus regression also prevents unnecessary same-position reparenting of the confirmation section.
- Existing visitor readings and currency conversion are borrowed declaratively, including late visitor startup. Official URLs are sanitized. Stable facade URLs are generated from strict entries, with native ceilings of 37,285/12,191 overview and 27,220/9,214 affordability raw/gzip bytes; prior ceilings are unchanged.
- Verification: clean export 1,062 application / 2,365 React tests; retained-user worktree 1,068 application / 2,365 React tests. All passed without failures, skips or cancellations, at the unchanged 1 GiB heap and concurrency two. Both strict builds, the sparse 21-input Docker build, 97 JavaScript syntax checks and all previous bundle ceilings passed. Dependency audit (101 production dependencies) and clean-source secret scanning found no findings. All 16 unrelated files remain byte-exact.
- Browser QA used production CSP, synthetic GET/HEAD-only responses and disabled database access. Twenty-two state checks cover all six pages in RU/EN/JP, both themes, cancellation and explicit candidate application. The existing currency converter displayed the exact selected amount, confirmation retained focus, and cancellation left the old school/totals unchanged. Application kept unknown fees marked incomplete. There were no duplicate IDs, horizontal overflow, duplicate result roots or console errors/warnings. Temporary tab/server were closed without editing production records.
- Publication is verified separately after committing this cohort. This is not whole-site completion: remaining native study scaffolding, untyped model/compatibility and UI owners, and the final whole-site ownership audit remain in scope.

### School comparison controller, host and shared presenter (2026-11-05)

- `school-comparison-controller.ts` replaces the authored classic controller and owns only its existing temporary city, school selections, programmes and comparison-expense overrides. Calculations, fees, profiles and receipts are borrowed from the canonical services on each call. Explicit transfer rereads current conditions and forwards a fresh expense object to the existing route-session callback; inspection never saves or chooses a school.
- `SchoolComparisonHost.tsx` owns the actual section in the existing `ResultShell` root. The unchanged `SchoolComparison.tsx` owns its controls. `school-comparison-panel.ts` is the one typed native-change boundary shared with retained standalone callers; production no longer creates a separate comparison root. Whole-section flow adoption retains native field identity, focus and disclosures, and returns the section before teardown. Retired, detached and genuinely hidden/inert/disabled controls cannot forward stale actions.
- The same `school-compare.js` URL is generated from a strict entry with the unchanged frozen `mount, estimate, reset` API and shared cross-locale comparison policy. The exact final copy is authored once in TypeScript, not bundled again into the renderer. The ceiling is the replaced classic footprint: 27,882 raw / 9,938 gzip bytes; all previous ceilings remain unchanged.
- Independent evidence captured from `b1eb001e3ba1b5f7c3017a28e58ca4a1dc7a4d02` before replacement contains 269 complete estimate/campus/programme-packet fingerprints and 39 full UI/field/detail/focus/saved-answer states across RU/EN/JP. SHA-256 `9c28dbe2eac832c3da96a32eda35e4ba4738a869f84ed0e027c78de8e9208788`. Exact DOM comparison needs no new ignored metadata. The entire original personal-route comparison test and original JSX remain hash-pinned. Existing test fixtures now read the authored copy and supply the new host port; their prior behavioral assertions are retained.
- The initial capture runner closed jsdom before a queued callback settled; a diagnostic failed without producing an evidence file. Capture and replay now drain pending work before teardown rather than suppressing errors or changing native output.
- Full verification: clean export 1,066 application / 2,376 React tests; retained-user worktree 1,072 application / 2,376 React tests. All passed without failures, skips or cancellations at a 1 GiB heap and concurrency two. Both strict builds, the sparse build from 21 Docker COPY inputs, 97 JavaScript syntax checks, production dependency audit and secret scanning passed. Earlier bundle ceilings were unchanged; the new facade is below its native predecessor. All 16 unrelated files stayed byte-exact.
- Browser QA used production CSP, synthetic GET/HEAD-only responses and disabled database access. It covered all six pages in RU/EN/JP, both themes, programmes/expense retention, exact currency conversion (5,860,400 JPY), and explicit official/historical school transfers. Two diagnostic automation `fill` samples did not commit the native change event; the verified expense cases use keyboard entry followed by Tab, matching the retained one-commit policy. The existing impact confirmation was completed for the synthetic historical-school choice, with current tuition still unconfirmed rather than copied from the reference. There were no duplicate IDs, result roots, horizontal overflow or console errors/warnings; temporary tab/server were closed without editing production records.
- Publication is verified separately after committing. This is not whole-site completion: work-readiness/work-plan UI, shared account-sync notices, remaining native planning scaffolds/models and the final ownership audit remain in scope.

### Work-readiness model and shared React cards (2026-11-05)

- `WorkReadiness.tsx` owns all readiness headings, recommendations and buttons in JSX, borrowing the existing `ResultShell` root. The retained work-plan scaffold currently supplies and moves only the neutral section; that scaffold itself is not yet migrated. Standalone compatibility callers reuse the same presenter through the existing renderer.
- `readiness-model.ts` borrows the live canonical work normalizer and sector catalogue. It retains all original language, qualification and sector priorities, complete copy, and the identity of `first` as an actual item in `items`. It neither evaluates legal eligibility nor adds account writes, caches or persistence. The same classic URL is generated from a strict entry, with the original frozen `copy, assess, mount` order and function arities.
- Independent pre-migration evidence from `14babbe6c408939dd2c86cefbbeefa3776263c7e` freezes 4,476 complete model fingerprints and 30 complete UI/callback frames in RU/EN/JP. SHA-256 `c6f4df1b6faa78f3334ac60bda9a22a6a2642b69c577d48bb6c283b060227197`. The complete original readiness test remains unchanged. UI comparison ignores only the two new non-visual ownership markers; texts, attributes, row order and callbacks remain checked.
- Real inert/disabled/busy, detached and retired actions are blocked. The original read-only hidden work-screen proxy is deliberately retained: it opens guidance on the proper screen, without changing answers. Native work-plan refreshes request an owner update instead of mutating JSX button states. Japanese readings borrow the existing visitor service, including late startup.
- The facade ceiling is the replaced native source: 20,423 raw / 7,793 gzip bytes; the generated facade is 17,751 / 7,216 bytes. Prior ceilings are unchanged. Full verification passed: clean export 1,070 application / 2,389 React tests; retained-user worktree 1,076 application / 2,389 React tests, all without failures, skips or cancellations at 1 GiB per worker and concurrency two. Both strict builds, the sparse 21-input Docker-source build, 97 JavaScript syntax checks, production dependency audit (101 dependencies) and clean-source secret scan passed. All 16 unrelated user files remain byte-exact.
- Browser verification used production CSP and synthetic GET/HEAD-only responses with database access disabled. Eighteen checked states cover all three work screens in RU/EN/JP, preserved typed flight costs, all three guidance callbacks, both themes, fresh saving locks and recovery after the intentionally rejected write. There were no duplicate IDs, result roots, horizontal overflow or console errors/warnings. The temporary tab/server were closed without editing production records.
- The first clean application run was started before emitting the unchanged server wrappers, causing missing-module failures. Its diagnostic log was retained separately; after server compilation, the entire application suite was repeated without exclusions or changed assertions and passed. Native work-plan evidence was also captured before its own migration: 333 complete states across 11 profiles and three languages, including native no-plan outcomes, navigation, costs, validation and focus.
- Publication is verified separately after committing. This is not whole-site completion: the wider work-plan scaffold/controller, other remaining native UI and planning owners, and the final whole-site ownership audit remain in scope.

### Whole work-plan JSX and strict controller (2026-11-05, verified local checkpoint)

- `WorkPlan.tsx` owns the full three-screen plan, header/image, profile, readiness section, native-value fields, validation alert, estimates, refinements, preparation tasks and inline summary in the existing `ResultShell` root. Complete guide/advice/save targets are adopted with original return positions. The old detached guide-step contents are no longer rendered while the work plan owns its placement. No separate work-plan, region-picker, readiness, estimate or summary root is created in production.
- `plan-owner.ts` borrows the canonical work budget, housing catalogue, readiness and work-guide services. It owns only transient screen/draft/validation/focus state and forwards one explicit edit to the existing route-session writer. City/housing changes retain the original reset rules. Property-only uncontrolled field values preserve native change commits and invalid drafts. Busy, inert/disabled, detached and retired events are refused; the original hidden work-screen guidance/edit proxies remain available.
- `WorkPlanSummary.tsx` is the one section presenter shared with the saved account view, preserving its existing wrapper and visitor ports. Guide cautions come from one typed projection rather than cloned React DOM. The previous all-button saving lock is now an explicit optional JSX policy in the region picker, without native writes into React-owned attributes.
- The stable `work-plan.js` URL is generated from a strict entry with the original frozen `copy, tasks, summary, mount` API and arities. Copy is authored once, not bundled again into the result renderer. Its ceiling is the replaced native source at `dd3c690`: 31,327 raw / 11,460 gzip bytes; previous ceilings are unchanged.
- Independent original-source evidence at `14babbe6c408939dd2c86cefbbeefa3776263c7e` freezes 333 complete UI/field/detail/focus/answer states across 11 profiles and RU/EN/JP, SHA-256 `769134f99430935ceda4c4d3cacd786e3ee9cd01d056b718c98c925377aac12d`. A second proof freezes 528 complete saved-task payloads and the full public copy, SHA-256 `e61183b1c2179a19576afc52a0863233dd2eb9880175c689617d3f8c4f4c70c3`. The entire original personal-route work/trip integration test remains unchanged. UI replay ignores only new technical work-plan/readiness ownership markers; all values/content and original attributes are retained. An absent summary is omitted like the original JSON capture, rather than comparing an in-memory `undefined` property against an absent JSON key.
- All 333 original UI states, the 528 task cases, original work integrations and targeted lifecycle tests passed. Complete regression passed on the clean export (1,074 application / 2,402 React tests) and retained-user worktree (1,080 application / 2,402 React tests), without failures, skips or cancellations in the final runs. The 1 GiB worker heap and concurrency two are unchanged; no manual collection, exclusions or weakened assertions were used. Strict client/server checks, the sparse build from all 21 Docker builder inputs, 97 JavaScript syntax checks and previous bundle ceilings passed. The facade is 14,378 raw / 6,402 gzip bytes. Production dependency audit (101 dependencies) and clean-source secret scanning found no findings. All 16 unrelated user files remain byte-exact.
- The first clean React run refused an evidence JSON whose LF bytes had been converted to CRLF by the Windows export. Its sole failure was the unchanged raw hash gate. The generated QA fixture was restored from the exact committed Git bytes, without changing the authored evidence, expectations or semantic normalizer, then the entire clean React suite passed. An initial repair command used the wrong relative paths and was deliberately stopped before the verified repeat; diagnostic details are retained outside the repository. Future clean exports explicitly disable autocrlf for the archive operation.
- Browser QA used restrictive production CSP, synthetic GET/HEAD-only responses and disabled database access. Nineteen checks cover all three screens in RU/EN/JP, retained manual housing/flight costs, city-specific housing resets, invalid-field refusal/focus, all three help callbacks, both themes and fresh saving locks/recovery after an intentionally denied write. Currency conversion received the exact 768,000 JPY total. There were no duplicate IDs, duplicate result roots, horizontal overflow or console warnings/errors. Temporary tab/server were closed; production records were not edited.
- Publication is verified separately after committing. This is not whole-site completion: native trip/account-sync/route/guide and bootstrap owners and the final ownership audit remain in scope. Before touching the trip planner, 342 original states across ten profiles and three languages were captured from the immutable preceding export for independent replay.

### Whole trip-plan JSX and strict controller (2026-11-05, verified local checkpoint)

- `TripPlan.tsx` owns both full screens, native-value controls, heading/photo, cost details, itinerary, tasks, print action and inline result summary in the existing `ResultShell` root. The retained save toolbar is adopted whole and restored before teardown. `TripPlanSummary.tsx` is shared with the account and standalone summary adapter; production does not create another trip/form/estimate root or mount a native builder inside JSX.
- `trip-plan-owner.ts` borrows the existing live budget, rates and route catalogue. It keeps only transient screen, raw invalid draft, focus and lifetime state. The route session still receives one explicit change before the summary is refreshed, preserving save-feedback order. Date auto-completion, country/origin clearing, city/route/airport resets, suggested transport, unknown/zero costs and all saved task keys are retained. Original conditional country/day/flight proxies remain usable, but actual busy/inert/hidden, foreign-disabled, fieldset, detached and retired actions are refused.
- The existing script URL is generated from strict TypeScript with the frozen `copy, summary, mount, tasks` API and original arities. Copy remains single-authored and runtime mutable like the original. The native footprint is 34,710 raw / 11,993 gzip bytes; no previous ceiling is raised. Print cleanup removes only this owner's class/listener; late visitor tools borrow the existing currency/reading services.
- Independent evidence captured from `dd3c690` before replacement freezes 342 full UI/field/detail/focus/saved-answer states across ten profiles and RU/EN/JP (SHA-256 `6ac098ae39940c6cd270b4b89e0cd658fde40e636ac85e25f444ba0367972c02`), plus 192 complete calculator/summary fingerprints across all 16 cities (SHA-256 `4603a66a27cedeff534227bf76e51f60405efa671d9ad4859eff20f8cce8070f`). All these replays and native public-copy/task payloads passed. Only new technical plan/summary-host ownership metadata is ignored; the entire original work/trip integration remains hash-pinned. Targeted final verification passed 157 React and 38 application tests, including lifecycle locks, exact change counts, dates, printing, teardown, late visitor startup and legacy decorator boundaries.
- The first compatibility build exposed that the existing account forwarder does not export Fragment. A wrapper-free `Contents` component now borrows the already-supported JSX factories, preserving the exact native summary DOM without another runtime. One generated mirror initially retained an extra trailing blank line; it was regenerated byte-exactly, and the full frontend build passed. These were setup/build diagnostics, not modified test expectations.
- The first full application runs each caught one real compatibility regression: a new `data-summary-root` attribute on the outer trip section shadowed the existing compact-summary host for the retained generic selector. The outer section now has only its specific `data-trip-plan-owned` boundary, and both legacy translation and visitor decorators explicitly exclude that boundary. All original assertions remain unchanged; the complete original compact-summary test is additionally hash-pinned. Both first React suites passed, but all four complete suites are repeated after the boundary correction, with the initial reports retained separately.
- Final complete regression passed on the clean export (1,078 application / 2,418 React tests) and retained-user worktree (1,084 application / 2,418 React tests): 6,998 tests, with no failures, skips or cancellations. All four suites were repeated after the actual marker correction, with the same 1 GiB per worker and concurrency two. Strict client/server checks on both trees, the sparse build from all 21 Docker inputs, 97 JavaScript syntax checks, unchanged previous bundle ceilings, production dependency audit (101 dependencies) and clean-source secret scan passed. The generated trip facade is 16,531 raw / 6,613 gzip bytes. All 16 unrelated user files stayed byte-exact.
- Browser QA used production CSP, synthetic GET/HEAD-only responses and disabled database access. Nineteen states cover both screens in RU/EN/JP, date auto-completion, country/city/route reset dependencies, retained manual costs, invalid draft refusal/focus, both themes, fresh saving locks and recovery after an intentionally denied save. All states retained the original compact-summary selector boundary. Currency conversion received the exact 742,252 JPY upper estimate. There were no duplicate IDs, result roots, horizontal overflow or console errors/warnings. Temporary tabs/servers were closed without editing production records.
- This is a local-only checkpoint: at the user's request no GitHub Actions checks or push/publication are performed, avoiding automatic CI consumption. This is not whole-site completion: account-sync notices, remaining native route/guide/bootstrap controllers and the final ownership audit remain in scope. Independent native account-sync evidence has already been captured before its replacement: 261 API cases and 33 notice states, SHA-256 `a0a40f0d48b83be2ece7d900a4dfdb3980ab85fdfd6062f127a1f0657e60fe21`.

### Shared account-sync API and React limit notice (2026-11-05, verified local checkpoint)

- `sync-model.ts` is the one strict session/CSRF and account request owner behind the retained frozen `JapanStartAccount` API. Authentication readiness, all endpoint/method/header/payload details, pagination and repeated-cursor termination, read/write failures and reviewed-trip conflict errors retain their native behavior. A reviewed-trip limit response deliberately does not create the generic notice. No account store, storage writer, alternate persistence or credentials are introduced.
- `AccountLimitNotice.tsx` owns the actual message, account link and dismiss button. The controller owns only the neutral aside's placement/lifetime. The stable aside moves into the first open dialog and returns to the body when it closes. Locale/repeated-show refreshes retain the host and replace children like the native version. Dismissal and full navigation retire handlers; bfcache suspension preserves the notice. Disabled/hidden/inert, detached and retired close actions cannot dismiss a newer notice.
- The existing route renderer supplies the notice on the planner. Travel composes it in its already-existing shared React tree; sibling drafts, focus and selections stay intact. The still-native move page lazily loads the existing route renderer once if a limit response needs feedback. Already-pending script/module renderers are borrowed rather than replaced. No second renderer is bundled into the facade. Legacy translation and visitor traversal explicitly exclude the notice boundary.
- Independent native evidence, captured before replacement from `ecf0703`, contains 261 complete API cases and 33 full notice frames across RU/EN/JP (SHA-256 `a0a40f0d48b83be2ece7d900a4dfdb3980ab85fdfd6062f127a1f0657e60fe21`). Both the authored typed model and generated classic facade replay every request, result, DOM frame and public API/arities without ignored metadata. All original account-sync assertions are retained; their only fixture adaptation loads the real shared renderer, and removal of those two setup lines restores the original full-file hash. The original work/trip integration remains unchanged.
- The old `account-sync.js` URL is generated from the strict entry. Its new cap is the original 5,317 raw / 2,023 gzip bytes; the final facade is 4,004 / 1,994. Previous ceilings remain unchanged. All 16 unrelated user files remain byte-exact.
- Complete local regression passed on the clean export (1,082 application / 2,434 React tests) and retained-user worktree (1,088 application / 2,434 React tests): 7,038 tests without failures, skips or cancellations, using the unchanged 1 GiB heap and concurrency two. Both strict client/server checks, the sparse build from all 21 Docker inputs, 97 JavaScript syntax checks, production dependency audit (101 dependencies) and clean-source secret scan passed. Initial test setup needed explicit tuple inference under strict unchecked-index checking; no runtime behavior or expected outputs were changed.
- Browser verification used production CSP, synthetic responses and disabled database access. Sixteen states cover planner, move and production-composed travel pages in RU/EN/JP, both themes, modal placement/return, dismiss/reopen, and the existing reviewed-trip versus checklist-limit distinction. Travel kept exactly one React tree and did not load a second route renderer. A synthetic reviewed-trip acknowledgement enabled the import-error UI without storing data. No duplicate IDs, horizontal overflow or console warnings/errors were observed. An initial automation click found the calculator disclosure closed; it was opened through the real UI before continuing. Temporary tab/servers were closed without editing production records.
- No GitHub Actions or push/publication is performed at the user's request; both the preceding trip-plan and this cohort are local-only. This is not whole-site completion: remaining native route/guide/bootstrap UI/controllers and necessary models, plus the final ownership audit, remain in scope.

### Complete work-guide facade, JSX scaffold and move entry (2026-11-05, verified local checkpoint)

- `guide-model.ts` owns the remaining normalization, options, questions, advice, recommendations and complete view projection in strict TypeScript. The original full editorial copy, checked date and sources are authored once in `guide-copy.ts` and remain runtime-mutable like the native API. It borrows the live work explorer rather than duplicating the sector/path catalogue, legal criteria, budget, state or persistence. The old `work-guide.js` URL is generated with the same frozen key order and all original function arities.
- `WorkGuidePortals` now renders the actual heading, notes, sections and details in the existing result root, not just children inside an imperative slot builder. Stable refs supply the movable complete targets; a synchronous prepare gate verifies every target before returning. Disclosure state, focus, visibility, disabled rules, navigation and work-plan proxy behavior retain their native contracts. Whole targets adopted by retained consumers are returned before React teardown, including a detached unused steps section.
- `WorkGuideEntry.tsx` owns the separate move-page entry, preserving its exact wrapper-free content, URLs and SSW caution/source. Its typed binding lazily reuses the existing route renderer, borrows an already-pending script and retains only the latest frame for each host. Failed owned loads may retry, bfcache suspension is retained and full navigation retires only its own pending/rendered hosts. Detached synchronous compatibility preparation remains supported; foreign-document hosts are refused. No second renderer or native message/link builder is bundled in the facade.
- Before replacement, independent evidence at `557d95c` captured 1,386 complete native model fingerprints and 42 exact move-entry DOM frames (SHA-256 `9e4042ea092f2ac6df179fd43b48a03047c33a838e768b269db2fa19e2ac9600`), and 432 complete live guide states across 72 language/path/busy/sector configurations (SHA-256 `86d8f3780ee2cbd811d777b5fe78fbfc7f039783cf57b960ef1431c06e2d8175`). Both typed and generated model replays pass; no UI metadata is ignored. The full original guide test, original work integration and prior 333-state work-plan proof stay unchanged. A prior source-integrity guard now checks the frozen original source plus the native replay evidence because the real URL intentionally became generated; no old expected hash was replaced.
- One original test initially caught a real teardown error after a compatibility caller manually moved JSX resource sections outside the guide. The controller now returns only its recorded targets before React removes them. That unmodified test and all targeted native replays pass after the fix. Focused final verification passed 25 React and 25 application tests, including the original 93 rendering signatures and work-plan state replay.
- The first full application runs each found the same missing VM fixture dependency: outside-only jsdom cannot fetch the move entry's lazy React script. The existing shared fixture loader now supplies the complete real route renderer only when absent, as it already does for other build dependencies. No presenter is mocked and no original assertion or protected file was changed; the entire original work-card test body is hash-pinned. A new loader regression verifies the complete runtime, exact compiled source, immediate entry and unchanged renderer identity. The retained-user site-UI file passed all 46 cases. All four full suites are repeated after this fixture-only adaptation; their initial reports remain retained.
- Final complete regression passed on the clean export (1,087 application / 2,445 React tests) and retained-user worktree (1,093 application / 2,445 React tests): 7,070 tests without failures, skips or cancellations. All four full suites were repeated after the fixture dependency correction, with the unchanged 1 GiB worker heap and concurrency two, no manual collection or exclusions. Strict client/server checks on both trees, the sparse build from all 21 Docker inputs, 97 JavaScript syntax checks, production dependency audit (101 dependencies) and clean-source secret scan passed. All 16 unrelated user files stayed byte-exact.
- Browser verification used restrictive production CSP, synthetic GET/HEAD-only responses and disabled database access. Twenty states cover all three plan screens in RU/EN/JP, both themes, real SSW/care selection, whole adopted resource targets and retained manual flight costs. The move entry was verified for SSW, company and part-time routes, including all three SSW locales and the unchanged caution/source links. Returning to the result restored care and the entered amount. There were no duplicate IDs, roots, horizontal overflow or console warnings/errors. Early automation observations were retained separately and repeated with explicit visible-state waits and keyboard activation after native smooth scrolling; no application code or expected URL was weakened. Temporary tabs/server were closed without editing production records.
- The exact native facade cap is 39,272 raw / 14,430 gzip bytes; the verified generated facade is 37,366 / 14,288, with no increased prior ceiling. GitHub Actions and push/publication remain disabled by user request. This is not whole-site completion: other native work-explorer/move/planner/bootstrap owners and necessary models, plus the final ownership audit, remain in scope.

### Complete work-explorer catalogue and retained append UI (2026-11-06, verified local checkpoint)

- `explorer-copy.ts` is the single authored catalogue for all 19 SSW fields, five work paths and the existing three-language explanations. `explorer-model.ts` projects choices, groups, labels, glossary and exclusions in strict TypeScript, borrowing live guide requirements, warnings and sources. Type-only narrowing does not freeze the originally mutable catalogue. The generated classic URL preserves the original frozen API, key order and arities.
- Modern path/sector pickers already belong to the shared quiz/result React tree. The remaining public append helpers now render real wrapper-free JSX through one document-fragment compatibility root only when called; no visible host or per-call root is added. Original children retain their identity, repeated calls append in order, and native clears/manual adoption are retired safely. The facade borrows the existing shared renderer, queues every pending append, supports load retry and bfcache, and refuses foreign/retired/late navigation work. Explicit host unmount removes only that host's frames.
- Independent native evidence was captured from the immutable `8ddcc6e` export before replacement: 102 complete model/catalogue/label/exclusion packets, 180 exact append DOM states and live-guide reference checks (SHA-256 `eff0961ea000210be8186d59a1e04db9a90e3d22612b1425a7ea6d619cc294f0`). No UI metadata is ignored. Private word copy was exposed only in a separate isolated capture; all model and DOM evidence used the uninstrumented committed source. The old readiness source proof still pins its original hash against the frozen native source, not a changed expected hash.
- Complete local regression passed on the clean export (1,091 application / 2,458 React tests) and retained-user worktree (1,097 application / 2,458 React tests): 7,104 tests without failures, skips or cancellations, at the unchanged 1 GiB worker heap and concurrency two. Both strict client/server checks, the sparse build using all 21 Docker builder inputs, 97 JavaScript syntax checks, production dependency audit (101 dependencies) and clean-source secret scan passed. All 16 unrelated user files remain byte-exact. One initial new source guard incorrectly matched the legitimate script-loader element creation; it now explicitly requires exactly one script creation while still refusing a bundled renderer/native content builder. No original behavioral assertion was changed.
- Browser verification used restrictive production CSP, synthetic GET/HEAD-only responses and disabled database access. Twenty states cover all four field groups and all five work paths in RU/EN/JP, retained food-service selection across locale/preview/back/forward, both themes and original warnings/source URLs. Every settled group state has exactly one expanded group with the original 5/6/4/4 field distribution; early native toggle observations were retained separately and confirmed after explicit DOM-state waits. There were no duplicate IDs, forms, horizontal overflow or console errors/warnings. Temporary tab/server were closed without editing production records.
- Native limits are 33,916 raw / 13,266 gzip bytes; the verified facade is 32,133 / 13,046, and previous ceilings remain unchanged. GitHub Actions, push and publication remain disabled by user request. This is not whole-site completion: remaining move/planner/bootstrap and owner-access UI/controllers, necessary models and the whole-site ownership audit remain in scope.

### Whole personal-route entry and recommendation composition (2026-11-06, verified locally)

- `planner-runtime.ts` now owns the complete installation, quiz/result composition, validated restore, selection callbacks, real field proxies, busy locks, save/reset orchestration and navigation-link integration in strict TypeScript. It borrows the existing React views, single route session, canonical calculators and request/persistence owners. `planner-model.ts` composes the original recommendations over live services, and `planner-copy.ts` authors the full mutable editorial copy once per installation. The stable `personal-route.js` URL is generated; no second runtime, model formulas, answer store or request client is introduced.
- The existing initialization guard remains. Full navigation, shell disposal and detached hosts refuse late locale/result work; delayed restore is cancelled by the existing generation guard, while bfcache suspension remains live. Pending authorized account requests still settle normally, but their late completion cannot rebuild a retired view. The explicit locale boundary refuses inherited object-property names. Real radio groups remain valid entry-hint targets, not only input/select elements.
- Before replacement, the immutable `b46afdb` export captured 120 complete modern UI/control/focus/URL/saved-answer states across ten profiles and RU/EN/JP (SHA-256 `079296ae282daad37a2b3ae7d710438877db3fda677856215465af457ae83aaa`), with a frozen clock and no UI metadata omissions. Every native frame confirms zero remaining `data-route-copy` targets after the existing React owners mount. That dead text-rewrite loop and the unused private HTML-escaping helper were removed; actual native content was not removed. JSON replay uses the same JSON representation as capture, so absent select-only `checked` properties are not confused with in-memory `undefined` properties. Both whole original work and protected planner integrations remain unchanged.
- Eight original source-inspection tests now inspect the authored controller rather than minified generated code. Two catalogue fixtures read the actual editorial copy from its new typed owner, including all 756 original projection cases. Reversing only these setup dependencies restores all nine entire original test files and their pinned original hashes; no original behavioral assertion is changed. Initial diagnostics exposed those relocated fixture dependencies and a new test using the wrong existing locale-method name. The full application suites also caught a real eager-storage regression: destructuring `localStorage` could throw before the existing storage-denial fallback. Storage is again accessed only through guarded lazy providers; the unchanged original integration and both complete suites now pass. Initial failing logs are retained alongside the successful repeat.
- Complete local regression passed on the clean export (1,095 application / 2,469 React tests) and retained-user worktree (1,101 application / 2,469 React tests): 7,134 tests without failures, skips or cancellations, at the unchanged 1 GiB worker heap and concurrency two. The new nine lifecycle/ownership tests cover idempotence, real radio-group entry hints, delayed restore, bfcache, full navigation, detached/shell disposal, explicit locales and completion of an authorized pending save without repainting a retired view. Both strict client/server checks, the sparse build using all 21 Docker builder inputs, 97 JavaScript syntax checks, production dependency audit (101 dependencies) and clean-source secret scan passed. All 16 unrelated user files remain byte-exact.
- Final browser verification used restrictive production CSP, synthetic GET/HEAD-only responses and disabled database access. Thirty-three states cover all work/trip steps in RU/EN/JP, all six study pages in English plus RU/JP summaries, move summaries, direct SSW questionnaire entry, both themes, reset confirmation/cancel and local-draft return. A real keyboard change raised the work estimate from 598,456 to 709,567 JPY; the 234,567 JPY flight input survived all work steps, locales, theme changes and reopening. Study/trip retained their original 123,456 JPY flight amount. There were no duplicate IDs/forms, horizontal overflow or console warnings/errors. Early screenshot/selector/harness observations are retained separately; final states were re-read through the actual UI. The temporary tab and server were closed without editing production records.
- The native cap remains 77,126 raw / 23,619 gzip bytes; the verified generated facade is 57,644 / 20,765, and all previous bundle ceilings remain unchanged. GitHub checks, Actions, push and publication remain disabled by user request. This is not whole-site completion: move/bootstrap/owner-access controllers, necessary models and the final ownership audit remain in scope.

### Complete public owner-access document and form controller (2026-11-06, verified locally)

- `frontend/access/AccessPage.tsx` now authors the entire public maintenance document and all three interactive forms in React. The server's existing `privateAccessPage` export is a generated static mirror of that same JSX; the existing classic access URL hydrates only the form island. No private page bundle or account records enter the public gate. The gate has its own single renderer because borrowing a private page renderer would expose protected code. Existing application bundle ceilings and the server method/path allowlist are unchanged.
- `controller.ts` owns request serialization and presentation only; fields remain uncontrolled and credentials never enter React state, storage or URLs. Server sessions, Origin/CSRF/rate-limit policy and HttpOnly reset cookies remain canonical. The installation guard also survives reevaluation of the entry, bfcache remains live, and pending authorized requests can finish after full navigation without repainting or redirecting a retired page. Password fields are still cleared on request completion.
- Before replacement, the immutable `4e0889c` export captured 66 complete original document/control/validity/focus/URL/navigation/HTTP states (SHA-256 `981fbeec98b8a41db16ce329fbde91afa9dccdb81f917bb33f73153d935efdae`). All attributes and synthetic request payloads are retained; only formatting-only text whitespace and DOM comments are normalized. Exact replay and all 19 original security integrations pass; the entire original integration source and its hash remain unchanged. The original document head and language metadata are also compared independently. GitHub checks, Actions, push and publication remain disabled by user request.
- A review also found that the original credential forms defaulted to GET if submitted before JavaScript worked. The new SSR forms explicitly use POST to their fixed same-origin auth endpoints, preventing credentials from entering a query string. The independent replay retains its frozen original evidence and adds only those exact six method/action attributes to the expected documents; all other original attributes and all dynamic request packets still compare exactly. An explicit no-JavaScript test pins the safe defaults. Initial whole-suite processes were stopped deliberately for this source correction, not because of a timeout; their partial logs are retained beside complete successful repeats.
- Complete local regression passed on the clean export (1,100 application / 2,478 React tests) and retained-user worktree (1,106 application / 2,478 React tests): 7,162 tests without failures, skips or cancellations, at the unchanged 1 GiB worker heap and concurrency two. Both strict client/server checks, 97 JavaScript syntax checks, production dependency audit (101 dependencies) and clean-source secret scan passed. The first new Node lifecycle fixture imported React DOM before initializing a browser DOM; it now initializes the DOM before importing the side-effect-free runtime, without production polyfills or suppressed errors. New lifecycle tests cover autofill, idempotence, serialized requests, bfcache, retired login/reset completions, absent hosts and untrusted errors. All 16 unrelated user files remain byte-exact.
- The first sparse build found the new SSR helper missing from the actual Docker builder context. Both `scripts/site-access-page.ts` and its generated `server/site-access-page.js` mirror are now explicit inputs. A fresh sparse build passed with all 23 real Docker builder inputs, followed by 24 unchanged deployment/source integration cases. No complete-workspace copy was substituted for the sparse check.
- Browser verification used restrictive production CSP and an isolated synthetic service with no database, mail or real credentials. Seventeen states cover closed/open login, pending locks, rejected login, recovery/return, invalid reset links, mismatch, synthetic reset completion, and native submission without the bootstrap script. The native POST ended at the fixed login path without a credential query string. Passwords clear after completed requests; focus follows the original form handoffs. No duplicate IDs, horizontal overflow or console warnings/errors were observed. Early pending observations are retained as such, not relabeled as successful completions. The temporary browser tab/server were closed.
- The independent public gate contains one renderer (226,630 raw / 70,650 gzip bytes) and no private page modules, owner identity or session/reset token handling. It is larger than the former native-only gate because React is now its actual owner; it never adds a renderer or bytes to private application pages, and all previous page/island ceilings remain unchanged. This is not whole-site completion: native move/bootstrap controllers, necessary models and the final ownership audit remain in scope.

### Whole move-page owner (2026-11-06, verified local checkpoint)

- The complete move layout, institution filters/cards/programmes/facts/dialog, requirements, work details, student-life sections and arrival checklist now have explicit JSX components and a strict TypeScript controller. The controller borrows the existing catalogue/profile/programme, study-navigation and account APIs, with the same three storage keys. It has one renderer/portal tree and no runtime HTML templates, DOM cloning or copied saved-data/calculation owner. The original move HTML/script and all unrelated user changes remain untouched.
- Independent frozen-source model packets preserve all 68 schools and all editorial data in three languages, including the original initial-language-dependent RU link heading. Undefined values and non-finite costs are retained explicitly. The typed model matches each complete 13,172,418-byte packet. Native content replay covers 1,089 full DOM/attribute/form states; whole-page replay additionally covers 141 complete DOM fingerprints, controls, Japanese IME/caret, focus, URL, saved selections, favourites, checklist and synthetic account payloads. Two initial discrepancies were corrected: requirement-button class normalization after selection and closed-dialog projections accidentally reading later filter/context values. The successful independent replay retains every original field.
- The generated production `move.html` now replaces the four consumed move/landing/work-guide/work-explorer boot scripts with one entry. The old `assets/js/move.js` URL serves that compiled entry behind the unchanged owner gate, including equivalent encoded/case/slash paths accepted by the static server. GET/HEAD and both stable artifact URLs have explicit private/public cache policies. Source HTML/script bytes remain untouched, and test-only JSX inspection code is not served. Account notices and visitor services borrow this same renderer rather than loading the route renderer; still-native callers retain their lazy fallback.
- Visitor readings are declarative and preserve the global reading language even when an inactive section retains its native render language. Independent original replay adds 141 fully settled visitor states (SHA-256 `0b446d02ef6c8db987a661dd7998e479d60cd3a9083035cfcf77f6888a0b751f`), bringing UI evidence to 1,371 states. The initial visitor capture sampled between a native observer and its queued timer; the harness now drains both turns before capture/replay, without changing the original non-visitor proof. Currency events use the existing bounded yen parser: unit-bearing salary strings remain deliberately unparsed, not guessed or converted into new amounts.
- Production-entry regressions cover idempotence, bfcache, full navigation, detached hosts, stale dialog events, denied/malformed storage and unknown saved favourite entries. The user's invalid/retired school-link warning is retained in RU/EN/JP without substituting or saving another school. A genuine integration discrepancy was fixed: native select `change` events need not bubble, so ref-bound native listeners forward those commits to the React owner and are removed on teardown. The entire original protected site-UI test remains byte-exact and all 46 retained-user cases pass. The test-only legacy VM adapter projects the actual typed model and actual JSX serializer, not a retained HTML renderer.
- Complete final regression passed on the clean export (1,102 application / 2,500 React tests) and retained-user worktree (1,108 application / 2,500 React tests): 7,210 tests without failures, skips or cancellations, at the unchanged 1 GiB worker heap and concurrency two. Both strict client/server checks/builds, 97 JavaScript syntax checks, all previous bundle ceilings and a fresh sparse build from all 25 actual Docker builder inputs passed. The sparse check uses shared installed dependencies and is not an actual Docker/Linux image build. Audit of 101 production dependencies and clean-source secret scanning found no findings. All 16 unrelated user files remain byte-exact. Initial stopped/failed diagnostic logs are retained separately and are not counted as successful regression runs.
- The complete new Move entry is 628,872 raw / 180,325 gzip bytes, under its new 650,000 / 190,000 ceilings. It replaces the full move/work presentation scope and formerly lazy route renderer, not just the native initial move script. Initial-load bytes are therefore not claimed to improve for every visitor; no existing bundle ceiling was raised.
- Browser QA exercised the actual generated document, stable server transport and restrictive production CSP with synthetic GET/HEAD-only responses, disabled database access and refused writes. Twenty-three recorded states cover RU/EN/JP, both themes, institution filters, physical-key search, dialog focus/Tab/Escape/opener return, work disclosures, favourites, selection and the shared eight-item checklist retained through locale changes and reload. Mobile geometry has one catalogue column, a fitting internally scrollable dialog and no horizontal overflow. No duplicate IDs/roots, unexpected renderer, corrupt text or console warnings/errors were found. The native-style search input remount requires fresh automation key targets; focus and caret were verified. A compositor-scaled mobile capture is not represented as a physical-device screenshot. The retained desktop screenshot shows the English hero; a later DOM locale observation does not relabel its earlier paint. The owned test tab, viewport override and local preview server were closed/reset without editing production records.
- GitHub checks, Actions, push and publication remain disabled by user request. This is a locally wired and verified page checkpoint, not a deployed or whole-site completion claim. Shared bootstrap/header controllers, necessary native models/compatibility boundaries and a final active UI-ownership audit remain in scope; file extensions alone are not completion evidence.

### Shared document chrome (2026-11-06, verified local checkpoint)

- The stable `site-ui.js` URL now delegates the complete header, skip link and footer to the existing shared JSX presenters and typed header controller. Move borrows its main-page portal tree; questionnaire/account borrow factories from their already loaded renderer. No React/ReactDOM, dictionary, preference writer or account records are bundled into the new facade. Retained source-only documents can use that same presenter; already owned modern headers are refused. Public stable URLs revalidate, while the unchanged owner gate retains private/no-store responses.
- Direct body header/footer placement is preserved for the native flex selectors. Only complete owned siblings are positioned; no JSX contents are cloned or rewritten. Translation metadata is retained but excluded from native preference writes by the existing ownership boundary. Early skip/language/footer-brand focus, synchronous menu handling, pointer-before-focus behavior, locale/theme identity, bfcache and full-navigation retirement remain covered. Retiring Move's main slot correctly leaves its independent chrome sibling live in the same shared tree.
- Independent pre-replacement evidence from `6a33298` freezes 72 complete native header/footer/attribute, pointer/keyboard/menu/scroll, locale/theme, focus, URL, anchor and preference-storage states, SHA-256 `59e976ee4225210705ac95fc0c9f9fae2e50e5cb8e1ddb1d0c71facc2f6a0df0`. The compiled replacement matches all states exactly, ignoring only its technical ownership marker and formatting whitespace. New tests also cover duplicate evaluation, detached hosts, denied storage, disabled/inert preference controls, direct body layout and real production Move/planner/account factory exposure. The 16 unrelated user files, including the entire protected site-UI integration, remain untouched.
- The original isolated header test now initializes the actual React factories and canonical preferences before measuring presentation; its empty-storage baseline is established after the existing preference bootstrap writes its defaults. The travel source guard reads the authored entry rather than generated minified code. Existing behavioral assertions are retained. The former Move detach assertion is scoped to its main/converter owners and additionally verifies that the now-independent chrome stays live. Early diagnostic failures exposed these setup/ownership differences and the direct-footer relationship; their logs remain separate from successful runs.
- Complete regression passed on the clean export (1,104 application / 2,513 React tests) and retained-user worktree (1,110 application / 2,513 React tests): 7,240 successful test executions without failures, skips or cancellations. The 1 GiB worker heap and concurrency two are unchanged. Both strict client/server checks/builds, 97 JavaScript syntax checks and all previous bundle ceilings passed. The facade is 10,488 raw / 3,978 gzip bytes under its new 11,000 / 4,500 limits; the existing travel-document and account-arrival limits remain unchanged at actual sizes of 9,449 / 3,680 and 254,286 / 79,329 raw/gzip bytes. Initial size failures were corrected by reusing metadata projection, removing now-empty-host metadata and keeping retained preference-control guards in their actual facade port, not by raising an old limit.
- A fresh sparse build passed from all 26 real Docker builder inputs, using shared installed dependencies rather than claiming an actual Docker/Linux image build. Audit of 101 production dependencies and clean-source secret scanning found no findings. All 16 unrelated user files remain byte-exact. A Windows Node native recursive-copy process terminated unexpectedly while preparing the initial QA folder; the existing 1,544-file source archive was independently verified against its Git blobs, then generated outputs were copied through native PowerShell. It was not treated as a source/test failure or resolved by deleting/restarting the source checkout.
- Browser verification used the actual generated documents/stable server transport and restrictive production CSP, with synthetic GET/HEAD-only API responses and disabled database/write access. Twenty states cover all three migrated pages in RU/EN/JP, both themes, mobile menu opening, Escape/toggle focus, first-tap navigation, desktop breakpoint reset, direct header/footer flex layout, skip-link focus, and Japanese retention through reload/back/forward and the existing Home React page. The selected Work goal stayed checked. No duplicate headers/navigation/IDs, horizontal overflow, corrupt visible text or console warnings/errors were found. The mobile screenshot is a 390px browser-viewport simulation (375px content area), not a physical-device test. The temporary tab/server were closed and the viewport override was reset.
- This checkpoint is local, not published or a whole-site completion claim. GitHub checks, Actions, push and publication remain disabled. The native prepaint/language-ready bootstrap, active semantic planner/quiz/study scaffolds, necessary models/compatibility and the final active ownership audit remain. Before changing the head bootstrap, an independent original trace captured 480 startup/timer/recovery/denied-storage/body-availability/bfcache states; that preparation is not reported as an implemented bootstrap migration.

### Framework-SSR startup and typed prepaint/readiness (2026-11-06, verified local checkpoint)

- `LanguageStartup.tsx` authors all startup, failure and recovery copy through React SSR. All nine served application documents include that view before the main content, including generated shadows for the unchanged account/questionnaire source documents. Three locale sections are retained but CSS lays out/exposes only the pending locale; after readiness, all are inactive. This intentional technical DOM difference permits immediate cached-page recovery and recovery when the main client bundle never executes. The early strict TypeScript controller changes only root prepaint attributes and handles the necessary pre-render recovery click. It creates no body nodes, rewrites no translated text, loads no renderer and writes no preference or account data.
- The final-ready adapter borrows the original preference API and retains script ordering, actual-language checks and cached-page restoration. Both entries have document-bound installation/lifetime guards; full navigation retires their timers/listeners while bfcache remains live. The root language does not claim that untranslated content is Japanese. Explicit source fallback never changes the stored language or URL. Private owner gating and stable URLs are preserved; composed documents carry cache revisions for the changed early/final scripts.
- Independent immutable-source replay preserves 480 complete effective startup/UI/timer/storage/URL frames (SHA-256 `96aeb0f882a75c38aa1fda55f6decb373f12e1fecc0996190739cb59e7da81eb`) and 240 complete final-ready API/event/cache packets (SHA-256 `fb7a24a4354f044868574b6a9e6e7ea4fbc4e7745ad7dde09bcf5c9f3f8e6b35`). New source guards reject a native visible builder, renderer, network or preference writer in either early/final script. Original startup tests now load the actual SSR view and assert effective visibility rather than native node deletion; all original storage/URL/language/content expectations are retained. Move's existing source-preservation test additionally composes the real startup stage before comparing its generated document.
- Complete regression passed on the clean export (1,106 application / 2,526 React tests) and retained-user worktree (1,112 application / 2,526 React tests): 7,270 successful test executions without failures, skips or cancellations, with the unchanged 1 GiB worker heap and concurrency two. Original proof sources and all 16 unrelated user files remain byte-exact. The native-source replay includes delayed body availability, denied/invalid storage, timers, explicit fallback, actual language checks and cached-page restoration; lifecycle tests retain one owner, unchanged SSR nodes and retirement of late callbacks. No original storage/URL/language/content expectation was weakened.
- The served two-script chain, including generated headers, is 3,435 raw / 1,669 gzip bytes, within its frozen combined native 4,501 / 2,016 limits. Earlier application/island ceilings and the shared chrome/travel-document/account-arrival artifacts are unchanged. Strict client/server checks/builds, 97 JavaScript syntax checks and all size gates passed. A fresh sparse build used the 31 actual Docker builder inputs and shared installed dependencies; this is not a claim of building a Docker/Linux image. The existing JavaScript budget tool now has an accurate declaration for strict test consumers, and both its JS/declaration are explicit builder inputs. Audit of 101 production dependencies found no known vulnerabilities, and the clean-source secret scan found no findings; scan allowlists and dependencies were not changed.
- Browser verification used the real production server transport, generated documents and restrictive CSP on an isolated loopback preview that rejected writes and database access. Thirty states cover all nine healthy pages with retained Japanese/dark theme, RU/EN/JP switches, light/dark themes, questionnaire Work selection through reload and back/forward, and genuine Japanese/English loading/timeout/recovery when every main/final renderer script is absent. The original source remains hidden while pending and is revealed only by the explicit recovery button, without changing the saved locale; returning to the healthy questionnaire restores language and choice. The three inactive SSR copies do not enter the accessibility tree. There were no duplicate IDs/navigation, horizontal overflow or console warnings/errors. An initial automation wait ended before the product's eight-second timeout; fresh observation after the actual timeout confirmed the real control, without changing code or bypassing a guard. This was a desktop browser test, not a physical-device test. Both temporary preview tabs/servers were closed; no viewport override was used.
- This checkpoint is local, not published or a whole-site completion claim. GitHub checks, Actions, push and publication remain disabled. A follow-up source and real-DOM audit confirmed that account/questionnaire still select the native visitor currency-dialog builder, while Move/Travel use the existing JSX view. Remaining work therefore includes that active converter and any actual legacy enhancement targets, the semantic outer planner/quiz/study/result scaffolds, necessary model/compatibility boundaries and a final complete active-ownership audit. Class-name/DOM-API searches alone are not completion evidence: generated facades, JSX price buttons, inactive helpers and required Leaflet/download/navigation effects must be classified by real callers.

### Retained-document visitor converter (2026-11-07, verified local checkpoint)

- Account and questionnaire now borrow their already installed renderer's shared document tree and the existing `VisitorCurrency` JSX. The visible native dialog builder was removed from production and retained only as pinned test evidence. Move/Travel keep their existing same JSX view. `entry-binding.ts` resolves the actual document factories, waits only for an existing pending renderer, and owns one frozen document-bound entry. Reevaluation retains the same API/cache/view; bfcache remains live, while full navigation retires pending renderer callbacks and network work. No renderer, loader, account state, rates, calculations or preference store is added.
- Classic document integration preserves direct-body dialog placement, native amount/default-value metadata and the existing non-bubbling input/change protocol. A small typed control-event/value handoff contains no element/text/HTML builder and uses the same canonical actions. This avoids both losing old programmatic events and applying real clicks twice. Native Escape behavior, raw invalid input, manual rates, output copy, focus return, request coalescing and private quote clearing remain unchanged.
- Before replacing production code, immutable `d1134c0` source captured 720 complete native dialog DOM/attribute/control/default-property/focus/storage/request/cache/event/lifecycle frames across account/questionnaire, RU/EN/JP, successful/stale/failed rates and denied storage. Packet SHA-256 is `884c52ca3ef68eb430b752cc9170fa5ef20c9dfd7f85589d76833de9835df330`; original compiled source SHA-256 is `b056486a49ef131ba426bf38ba95dfbf7c78897ef96e6bca168077cd1fc8cb35`. Exact replacement replay passes with no DOM metadata exclusions. The first replay found separate JSX option expressions created separate adjacent text nodes; one JSX template expression now preserves the original complete text-node shape rather than weakening the comparison.
- The original converter/security fixtures now initialize the actual shared renderer before evaluating the facade and emulate the real browser's pagehide before jsdom removes its body. Their original behavioral assertions are unchanged; reversing only those setup/lifetime additions restores their pinned source. The old direct binding comparison imports its exact former native view from test evidence, not production. New owner tests use actual compiled account and questionnaire renderer factories, preserve a sibling tree on converter retirement, and cover delayed readiness, duplicate evaluation, non-bubbling and real-click event counts, bfcache/full navigation and rejected foreign/malformed owners. Initial new-fixture type/syntax errors and missing jsdom pagehide were diagnosed without changing application guards or suppressing console errors.
- Generated retained documents revise only the changed converter script query; protected source HTML is untouched. Both stable/compiled public script URLs revalidate, and the unchanged owner gate still returns private/no-store. Targeted original/new integrations passed (45 application and 51 React tests), including exact native replay and actual owner-session exchange requests without sending amounts upstream.
- Complete final regression passed on the clean export (1,108 application / 2,538 React tests) and retained-user worktree (1,114 application / 2,538 React tests): 7,298 successful test executions without failures, skips or cancellations. The unchanged worker limits are 1 GiB and concurrency two. All 16 unrelated user files remain byte-exact, and reversing only the declared original-test renderer/import/lifetime prerequisites restores the original whole-file hashes. No original behavioral/security assertion or prior bundle ceiling was weakened.
- A shared jsdom fixture now emits real pagehide before destroying direct-body JSX portal targets. This eliminated seven new teardown diagnostics rather than suppressing them. Its minimal non-browser test doubles intentionally have no event constructors, so delivery is capability-checked; the original cleanup tests and a new real-document converter-retirement test both pass. Final full-suite logs still contain the same pre-existing 66 Node DOMException lines and 47 React TypeError lines (incomplete parseYen stubs and browser-global import ordering) as the preceding checkpoint. These are recorded as separate fixture debt, not described as clean production-console output or silently ignored. The real browser console was empty.
- Both strict client/server checks and complete builds, 97 JavaScript syntax checks and every unchanged size gate passed. A fresh sparse build used only the 31 actual Docker builder inputs with shared installed dependencies; no Docker/Linux image build is claimed. The generated public converter remains within 26,000 raw / 11,000 gzip bytes. Audit of 101 production dependencies found no known vulnerabilities, and a clean-source secret scan found no findings; dependencies and scan exceptions were unchanged. An initial clean-run launch omitted server emission and was corrected in the runner before the final full verification.
- Browser QA exercised 24 states on actual generated account/questionnaire documents with the production server and restrictive CSP, using synthetic API replies and disabled database access. It covers RU/EN/JP, both themes, real budget buttons, raw manual input, zero-rate validation, unavailable/stale rates, repeated opening/cache reuse, native Escape/opener focus return, synthetic logout quote clearing and retained local drafts. The native dialog was observed modal. Tab/Shift+Tab boundary observations reached BODY/DIALOG rather than a background form control; no custom focus-trap claim is made. There were no duplicate IDs, horizontal overflow or browser console warnings/errors. Six rate GETs contained no amount or request body; one in-memory test logout was allowed, with no real account or database changes. One incomplete synthetic saved profile was correctly rejected; completing only the fixture restored through the normal API. The owned tab/servers were closed; no viewport override or physical-device test was used.
- This checkpoint is local only. GitHub checks, Actions, push and publication remain disabled. Whole-site migration is not complete: active semantic questionnaire/planner/study/result scaffolds, actual legacy enhancement targets and necessary native model/compatibility boundaries still need dedicated ownership work and final auditing. Pre-existing test-fixture diagnostics also remain explicitly tracked.

### Complete questionnaire-frame and planner storage-notice wrappers (2026-11-07, verified local checkpoint)

- `QuizFrameScaffold.tsx` owns the complete controls span and resume paragraph; `PlannerStorageNotice.tsx` owns the complete visible status paragraph. Detached neutral lifetime hosts use the existing document renderer and add no document markup or renderer. The existing controllers still own snapshots, callbacks, answers and persistence. The work-question adapter may move the whole JSX resume paragraph; disposal restores only the recorded targets before React removes them from their portal parents. Notice cleanup uses its committed ref, never an unrelated duplicate-ID element.
- Independent pre-replacement capture contains 57 complete native DOM/attribute/control/default-property/focus/identity/action/storage/placement frames across RU/EN/JP (packet SHA-256 `e712e2249d48517bcb5af261f5bb9af3d974110d2a03bf7c66923b78a9f2b03b`). Exact replay and the previous 120 complete planner frames pass without DOM exclusions. New tests cover adopted/detached target cleanup, sibling preservation, draft/caret identity, duplicate-ID isolation and the environment's native hidden-property round trip. Visibility still uses the original DOM property rather than coercing it through React's boolean prop. A new test initially assumed jsdom implemented the browser's newer until-found reflection; it now compares the same native setter/getter contract using a native probe. No application visibility guard was weakened, and actual browser until-found interaction is not claimed.
- The first clean-export full test run exposed older proof readers restoring fixture prerequisites before normalizing Windows CRLF. Three readers now canonicalize text before restoration; all prior expected hashes and assertions are unchanged. An additional whole-file proof reverses only these reader additions. Subsequent immutable-source checks identified that this cohort's initial archive command had omitted the existing workflow's `core.autocrlf=false` option. The final clean copy was freshly exported with canonical Git bytes; frozen raw source fixtures and their expected hashes were not changed. One obsolete run overlapped a newer build after an incomplete cleanup helper; its missing-artifact failure was not treated as application verification. Only owned helper/test processes were affected.
- Final full regression passed on the canonical clean export (1,111 application / 2,545 React tests) and retained-user worktree (1,117 application / 2,545 React tests): 7,318 successful test executions without failures, skips or cancellations. The final user React rerun uses unchanged production build bytes; only the new native-probe test changed. The worker ceiling remains 1 GiB with concurrency two. All 16 unrelated user files and original behavioral assertions remain intact. A final test-only checksum declaration/EOL portability adjustment is independently rechecked on both exact checkouts. Existing partial-browser fixture diagnostics are compared with the preceding checkpoint and remain explicitly tracked, not described as a warning-free complete test console.
- Strict client/server checks and complete builds, 97 JavaScript syntax checks and every unchanged bundle ceiling pass. A fresh sparse build used the final 31 actual Docker builder inputs with shared installed dependencies; no Docker/Linux image build is claimed. Audit of 101 production dependencies found no known vulnerabilities, and the final canonical clean-source scan found no secrets. One initial scanner finding was a public SHA-256 fingerprint next to an access-named test filename. Separating filenames from the digest declaration resolved it without changing any fingerprint, assertion or scanner exception.
- Browser QA recorded nine final-build states after explicit reload, with eight earlier healthy observations retained separately. Actual generated documents, server transport and restrictive production CSP were used with a synthetic read-only API and no database access. RU/EN/JP, light/dark themes, Work/Study/Travel branches, resume placement inside the Work footer versus after the form, retained profession/Japanese choices through reload and branch changes, navigation heading focus and the existing low-language college warning all remained correct. There was one controls wrapper and resume paragraph, with no duplicate IDs, horizontal overflow or browser console warnings/errors. The only API requests were three synthetic anonymous auth reads; there were no writes, real accounts, database queries or external-service accesses. One native-summary locator and one full-page screenshot attempt needed fresh observation; the final viewport screenshot was saved. The owned tab/server were closed, without a viewport override or physical-device claim.
- This is still a local checkpoint, not whole-site completion or publication. GitHub checks, Actions, push and deployment remain disabled. Remaining work includes the active study/result semantic scaffolds, real legacy enhancement targets, required untyped model/compatibility bridges and the final complete ownership audit.

### Strict route-budget live bridge (2026-11-07, verified local checkpoint)

- The complete remaining `route-budget.js` facade and its unchanged RU/EN/JP editorial table are authored in strict TypeScript. It borrows the original canonical calculator/numeric/default interfaces and existing React controls/report; no renderer, private store, calculation formula, loader or request owner is added. Live model/view replacements still apply to the appropriate calls, while initial source/default/numeric aliases retain their original identities.
- Before replacement, independent capture froze 39 complete bridge API/key-order/arity/descriptor/copy/identity/forwarding/reevaluation frames (SHA-256 `42681640cd2ea97e48d02f3e73684fa971ca78cb1020f6b99d7dd81a84b14c94`). Both direct typed-source and actual served-mirror replay pass exactly. The original real-calculator and React budget integration test bodies remain: only two structure inspections read the new TypeScript owner, with reversible whole-file source guards. Focused local regression passed on the canonical clean export and retained-user worktree: 70 application and 24 React tests per tree, 188 successful executions, including the previous complete planner, questionnaire and converter native proofs. This is a focused cohort run, not a repeat of the preceding 7,318-test full matrix.
- The original script URL is a generated mirror; the production document revises only that existing script's query. Both stable/compiled assets revalidate publicly and retain private/no-store owner gating. The new helper is an explicit Docker builder input. The actually served mirror is 8,771 raw / 4,039 gzip bytes within its frozen original 9,318 / 4,056 limits; previous ceilings are unchanged. GitHub checks, push and deployment remain disabled. This bridge is not a whole-site completion claim.
- Both strict client/server checks and complete builds, 97 JavaScript syntax checks and every prior size ceiling passed. A fresh sparse build used all 32 actual Docker builder inputs with shared installed dependencies; no Docker/Linux image build is claimed. Audit of 101 production dependencies found no known vulnerabilities, and clean-source Gitleaks found no secrets without changing exclusions. Owner-gated GET/HEAD replies remain private/no-store with no database access. All 16 unrelated user files remain byte-exact. This pure delegating bridge changed no visual layout; the preceding browser checkpoint remains separate, not presented as new browser evidence.

### Complete study layout and field wrappers (2026-11-07, verified local checkpoint)

- `StudyPlanScaffold.tsx` authors the complete study section, form, fieldsets, legends, labels, layout targets and original compatibility marker in JSX. All seven money labels plus budget, tariff, school and timing wrappers are also complete JSX. Detached neutral owners borrow the existing document renderer; no field data, state store, calculator, tariff catalogue or renderer was copied.
- Stable JSX layout identities coexist with inner portals into committed targets, so the original flow may adopt whole labels/cards while click/change boundaries travel with them. Two-phase disposal first retires controllers and dynamic contents, then restores only the recorded owned targets before React removes its layout. It neither clones HTML nor rewrites user drafts. Native non-bubbling submit prevention remains a target listener; read-only, validation and visibility reflection remain explicit native effects.
- Independent pre-replacement capture contains 84 complete parent-layout frames and 48 complete field-layout frames, including DOM/attributes/default properties, identity, focus, raw invalid drafts, FormData, real tariff actions, whole-target adoption, native disclosure state, callback counts and retirement across RU/EN/JP. Both packets match exactly in the isolated candidate, as do the previous 120 full-planner frames and the original focused integrations. An initial candidate lost adopted tariff clicks because event delegation remained on the old parent; committed-target inner portals corrected the regression. Another replay caught an overly broad money repaint validating an unrelated raw draft; per-field cached views restore the original isolated update cadence. Expected native frames and old assertions were not weakened.
- Three original unit fixtures only gain synchronous rendering and a disposal port matching the actual renderer contract; a whole-file hash test reverses those prerequisites. Focused regression passed on the canonical clean export (65 application / 65 React tests) and retained-user worktree (67 application / 65 React tests): 262 successful executions without skips or cancellations. Both strict client/server checks and complete builds, 97 JavaScript syntax checks and all unchanged size ceilings pass. The sparse build uses all 32 actual Docker builder inputs with shared installed dependencies, not a Docker/Linux image. Audit of 101 production dependencies found no known vulnerabilities. Gitleaks with the explicit unchanged project configuration found no secrets; initial calls without that configuration reported 57 already-pinned public auth-DOM fingerprints, not newly introduced secrets. No exclusions were added or changed.
- Browser QA exercised 13 states on the actual generated production document and restrictive CSP with a synthetic saved plan, read-only transport and disabled database access. It covers RU/EN/JP, both themes, moved tariff application, invalid amount drafts, category aggregation, retained 234,567 JPY flight and 42,000 JPY food amounts across language/step changes, native school selection with preview/cancel, and the modal currency dialog. There were no duplicate IDs, horizontal overflow or console warnings/errors. The owned tab and preview were closed and the port was confirmed unavailable. Preview counters were not retained after the process interrupt, so no exact network-request count is claimed. No real account/database writes, viewport override or physical-device test were performed.
- All 16 unrelated user files, source document URLs, visual design and native saved values remain intact. This is a local checkpoint, not whole-site completion or deployment. GitHub checks, Actions, push and publication remain disabled. The next isolated result-layout candidate already matches its independent native frames; it is not yet part of this checkpoint.

### Complete result-layout targets (2026-11-07, verified local checkpoint)

- `ResultScaffold.tsx` authors complete heading/fact/reason/source, catalogue, preparation-advice, work-disclosure, study-options, save-toolbar and work-guide wrappers. Their stable JSX frames and existing dynamic portals share the original single result root and controller cohort. The native hidden marker remains only the renderer's lifetime/integration boundary. Native effects place whole committed targets and reflect visibility/flow locks; no native visible wrapper builder, second renderer, model or save store remains in the result binder.
- Independent pre-replacement evidence captured 48 complete result DOM/control/default/focus/identity/callback/feedback frames across RU/EN/JP. Exact candidate replay passes, alongside the original result-shell and movable-card tests, the previous 120 complete planner frames and 93 original work-guide signatures. Synchronous commit is enforced at the root port so adapters receive actual committed refs. Portal contents retire before their recorded layout targets are restored/removed, including detached and adopted targets. No original test assertion or source document was changed.
- The candidate's first broader run omitted the previously committed study native evidence files in its isolated directory. Only those unchanged fixtures were supplied before the repeat; no production guard or native expectation changed. A subsequent old source-structure check required the real `cohort.attachWorkGuide` call at the compatibility boundary. The adapter still calls that existing controller explicitly; only target creation/placement belongs to the JSX layout owner. The original test remains unchanged.
- Focused regression passed on both canonical clean and retained-user trees: 56 application and 75 React tests each, 262 successful executions, including the prior full planner, study, questionnaire and converter native packets. Both strict client/server checks and complete builds, 97 JavaScript syntax checks and every unchanged size ceiling pass. A fresh sparse build used all 32 actual Docker builder inputs with shared installed dependencies; no Docker/Linux image claim is made. Production dependency audit covers 101 dependencies with no known vulnerabilities; Gitleaks with the unchanged explicit project configuration found no secrets. All 16 unrelated user files remain byte-exact. This is focused verification, not another full application matrix.
- Browser QA recorded 16 primary states plus three narrow locale follow-ups on actual generated documents and restrictive CSP, with synthetic read-only account replies and no database or external-service access. Study/catalogue, SSW work-guide/sector selection and travel results were exercised in RU/EN/JP and both themes. Reset confirmation/cancel preserved the trip; every primary state has one result root, four introduction targets, one toolbar, no duplicate IDs/overflow or console warnings/errors. Original 123,456 JPY flight values remained present. Eight synthetic GETs were recorded in the first phase and two in the locale follow-up; no writes or database calls occurred. Temporary tabs/server were closed.
- One immediate post-navigation language interaction/read remained Japanese; a later DOM read was Russian while the immediate screenshot still showed the preceding Japanese frame. Reopening the same origin retained Russian, and a fresh paired AX/screenshot plus explicit JP/RU repeats agreed. No app-locale rollback was reproduced or application guard changed. The earlier observation and screenshot are retained separately; the settled Russian screenshot is the visual proof. No viewport override or physical-device test is claimed. This remains local-only work, not a whole-site completion or publication claim; legacy unowned enhancement targets and final ownership auditing still remain.

### Unowned-content price and reading views (2026-11-07, verified local checkpoint)

- Complete currency buttons and Japanese-term/original/reading spans are JSX in `VisitorEnhancements.tsx`. The classic facade borrows the page's already loaded renderer factory and a lazy branch in its existing shared tree; it bundles no React and creates no branch when there is no eligible legacy content. Normal React-owned/private/editable content remains excluded. Native integration still walks unowned source text, preserves/restores its literal text nodes, updates plain native option text, and adopts whole committed JSX targets. Direct native click protocol stays in the adapter and checks the view's live handle.
- Independent capture froze 96 complete native source/DOM/attribute/control/default/focus/identity/price-dialog/request/lifecycle frames across account/questionnaire and RU/EN/JP. It includes adopted price parents, locale changes, ranges, externally authored source edits, protected notes/fields and full retirement. Candidate replay matches exactly without metadata exclusions. New tests check foreign documents, sibling draft/caret identity, one renderer, stale handles and preservation of the same externally edited wrapper. Existing tests and previous complete native packets remain unchanged.
- The first broader run found a real regression from the preceding result-layout cohort: a retained trip controller expects its empty parent toolbar to remain after result retirement. `ResultLayoutLifetime` now restores only recorded empty layout targets after JSX deletion, after interactive portals/controllers have retired. The original trip/work tests pass unchanged. Initial candidate test runs also omitted server TypeScript emission; the proper server build was added before the successful repeat. A manually generated candidate facade had literal newline escapes and was rejected by exact mirror verification; the final mirror comes only from the standard generator.
- The initial shared travel artifact exceeded its unchanged raw ceiling slightly. Sharing JSX frame commit code and keeping native click effects in the adapter brought it below the existing 260,000-byte ceiling; no prior limit was raised. The facade is also within 26,000 raw / 11,000 gzip. Only the declared account-arrival mirror changes because its existing shared runtime exports the new factory.
- The first complete React runs found one further real retirement regression in the preceding study scaffold: deleting its JSX frame disconnected an independently owned receipt and fields. `StudyLayoutLifetime` restores only the recorded skeleton after React removes its own frame, with interactive controllers already retired. The original journey-dates assertions and all previous native packets remain unchanged. Both entire matrices were then repeated: clean 1,120 application / 2,554 React and retained-user 1,126 application / 2,554 React tests, 7,354 successful executions with no failures, skips or cancellations. Worker heap remains 1 GiB and concurrency two; no manual collection, test exclusions or changed expectations were used. Existing partial-window/import-order fixture diagnostics remain tracked separately, not described as a warning-free full test console.
- Both strict builds, 97 JavaScript syntax checks and every unchanged size ceiling pass. A fresh strict sparse production build used all 32 actual Docker inputs with shared installed dependencies, not a Docker/Linux image build. The audit covers 101 production dependencies with no known vulnerabilities; a fresh Gitleaks scan used the unchanged explicit project configuration and found no secrets. All 16 unrelated user files remain byte-exact.
- Browser QA recorded 18 observations across the nine document entry points, plus account saved notes/currency, RU/EN/JP, both themes and the final rebuilt study dates view. Standard JSX-owned content created no unowned-enhancement branch; the independent 96-frame replay covers eligible dynamic legacy content. Private note text and the 123,456 JPY flight value survived locale changes. There were no duplicate IDs, horizontal overflow or console warnings/errors. The owner-gated map correctly displayed its unauthenticated maintenance notice; its protected content was not bypassed or claimed as browser-tested here. Initial synthetic account replies omitted two required collection fields; only the preview responses were corrected before repeating. An immediate screenshot showed the preceding paint; a fresh settled observation was used as visual proof. Fourteen synthetic GETs, zero writes/database calls were recorded in the final preview phase; owned tab/servers were closed. No viewport override or physical-device test was performed.
- GitHub checks, Actions, push and deployment remain disabled. This checkpoint is still not whole-site completion: the remaining matcher/path models, final continuation wrapper and complete ownership classification are being verified separately.

### Typed route selection, complete continuation target and final ownership audit (2026-11-07, local completion)

- `matcher-model.ts` and `path-model.ts` are strict authored owners of route ordering, preparation-gate/advice projection and period boundaries. Catalogue data, tuition services, work guidance, saved answers and JSX views remain live borrowed authorities. The original public key order, function arities, mutable copy, optional-model behavior, sorting, language thresholds and calendar behavior are unchanged. Both existing script URLs are generated mirrors; only generated production HTML receives the new revision query. Public assets revalidate and private GET/HEAD replies remain gated/no-store.
- Independent pre-replacement evidence freezes 608 complete model/API/copy/catalogue/locale/calendar/forwarding frames (SHA-256 `8ff2be12d3e42aea0edfefcda8d979cde5d9a7683bb8750c0e44ae75ebb8fa8e`). Typed owners and actual mirrors replay all frames exactly. The final continuation section itself is now `StudyContinuationFrame` JSX with contents portalled into its committed node. It matches all 99 original full DOM/attribute/control/default/focus/saved-answer/adoption/retirement frames (SHA-256 `fcd1f62f2db27ac3881ec520aa5593de83a5594d61eaa1f718db26896356aa80`), without ignored metadata or another renderer/store.
- The first continuation candidate exposed a real cleanup error after the route flow moved its target: React tried to remove it from the original portal parent. Cleanup now retires content/controllers, restores the target to that parent for JSX deletion, then returns the empty independently recorded target to its former position. Original locale/retirement assertions pass unchanged. One direct component fixture only gained the actual unmount port, with whole-file reversal proving that every original assertion remains.
- Two source-inspection tests now read the TypeScript owner. Their complete original bodies are pinned after reversing those exact path/setup changes. The first two complete final application runs each stopped on one older, nested source-hash prerequisite that did not yet reverse the new path. Both prerequisite layers now remove only that exact setup expression, retaining every original expected fingerprint. The complete original guard files are independently pinned too. All 22 related guard/ownership tests passed before the final entire matrices were repeated; no baseline, expected model/DOM frame or test exclusion was changed.
- Final complete local regression passed on the clean export (1,126 application / 2,556 React tests) and retained-user worktree (1,132 application / 2,556 React tests): 7,370 successful executions with no failures, skips or cancellations. Heap remains 1 GiB per worker and concurrency two, with no manual collection or exclusions. Earlier partial-window/import-order diagnostics remain explicitly recorded; an empty production-preview browser console is not used to claim that full fixture logs contain no diagnostics.
- Both strict client/server builds, 97 JavaScript syntax checks and every existing size ceiling pass. The new mirror caps are their exact original source footprints, not increased allowances. A strict sparse build used all 33 actual Docker inputs with shared installed dependencies; no Docker/Linux image build is claimed. Dependency/lock/scanner configuration is unchanged. The audit covers 101 production dependencies with no known vulnerabilities, and the final explicit-config source/secret scan found no secrets. All 16 unrelated user files remain byte-exact and outside these local commits.
- Browser QA recorded 12 final-cohort states in RU/EN/JP and both themes. It exercised college/university changes, city/school preview cancellation and confirmation, dependent field resets, 24/48-month values and return to the first-stage dates. The first language school and manual 123,456 JPY flight remained unchanged. Every observation retained one result root and continuation target with no duplicate IDs or horizontal overflow; console warnings/errors were empty. The actual generated documents and restrictive production CSP were used with two synthetic GETs and zero writes/database calls. Immediate stale paint was retained separately; a fresh settled screenshot is the visual proof. Owned temporary tab/server were closed; no viewport override or physical-device test was performed.
- Actual HTTP inspection covers all nine document/script entry points and verifies that the stable Move URL serves its compiled typed page, not the retained unrelated native source. Sixteen explicit model GET/HEAD checks cover public body/cache behavior and owner-only/no-store refusal without database reads. Native-factory sites in 32 source files were reviewed and classified. Remaining pure data/calculation libraries, thin compatibility commands, neutral hosts, early stable notice/dialog boundaries, downloads and Leaflet effects are deliberate integration code, not a second application UI. Inactive public compatibility helpers were retained instead of deleting APIs. See [React application ownership](REACT_OWNERSHIP.md) for the complete boundary.
- This completes the local React/strict-TypeScript application UI/action-owner migration. It does not assert that every reference-data JavaScript file was converted, that all HTML became a new SPA, or that no future defect is possible. GitHub checks, Actions, push and deployment remain disabled at the user's request. Publication is a separate authorized step, not an implied part of this local completion.
