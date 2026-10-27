# My applications / Моё поступление

Account entry: `account.html#admissions` (desktop sidebar and mobile section selector).
RU/EN/JP; existing account theme, responsive cards and keyboard focus.

Five self-reported stages: choosing, contacted, conditions received, documents submitted,
response received. A response is **not** an admission decision. School-specific
requirements and deadlines must be confirmed directly with the school. The explanatory
link is [JASSO's preparation flow](https://www.studyinjapan.go.jp/en/planning/flow-chart/)
(reviewed 2026-10-27); the UI does not generate application deadlines from travel dates.

Each card holds institution/campus, programme/intake, an optional HTTPS website,
stage, confirmed deadline and its provenance, next action/date and plain-text notes.
No uploads, mail sending, automatic notifications or background scraping.
The two valid study stages of a saved route and saved schools can prefill a new draft.
Reading/prefilling is not saving. Existing notes, application-like saved statuses,
tasks, financial plans and route metadata are never imported or overwritten.
Manual entry supports institutions outside the catalogue and multiple programmes.
The editor also offers the full current site catalogue without requiring saved schools:
institution type, campus-city and name search, then an explicit school/campus choice.
Each campus keeps its own name, city and URL using the shared catalogue helpers.
Selection fills only those three draft fields. Dates, programme, stage and notes are
unchanged; replacing an existing school requires confirmation and shows a reminder
to review them. Filters and language changes do not replace or clear a selection.
Manual entry and previous records remain supported; there is no API/schema change.
Dates can stay unknown. A deadline requires a source; a next-action date requires an action.

## Persistence and security

Additive migration `007_admissions.sql` creates only the new `admissions` table
and owner index. Startup's existing migration runner applies it transactionally.
GET/POST `/api/admissions`, PATCH/DELETE `/api/admissions/:id` use the live session;
writes use existing Origin, CSRF and rate-limit protections. API responses are no-store.
Every query is parameterised and owner-scoped; the account user id is never accepted
from the body. Strict schemas reject unexpected fields, invalid dates, unsafe URLs,
credentials in URLs and oversized text. The server never fetches a submitted URL.

Creation uses a client UUID to safely retry a lost response without duplicate cards.
A same-ID retry with different content conflicts instead of discarding the newer draft.
Capacity is 100 cards per account; a user-row lock serialises capacity checks.
Updates and deletions compare the current integer version. A stale request returns
409 without disclosing another version's private content. There is no forced overwrite.
The UI keeps the draft and requires explicit discard/reload. Delete is confirmed,
version-checked and affects only that application. No other collection is deleted.

Loading is lazy and retryable; a failure never looks like an empty successful load.
Drafts stay in memory, survive language/section changes and are cleared on sign-out
or account change. Session generations reject late responses. An unsaved editor warns
before leaving the page or signing out. No private data is stored in localStorage or offline caches.
Search and stage filters cover the loaded collection (the complete capped set).

## Verification

`test/admissions-api.test.js`: auth/Origin/CSRF, owner isolation, strict input,
idempotency, capacity, conflicts and independent storage.
`test/admissions-ui.test.js`: editing, dates, plain text, filters, retries, drafts,
conflicts, translations, late responses and source suggestions.
`test/account-planner.test.js`: actual account navigation, both saved study stages,
authenticated create, unchanged account data, translation and sign-out cleanup.
