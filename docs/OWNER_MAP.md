# Opportunity map (integrated, site closed for maintenance)

2026-09-27: the owner requested whole-site closure FIRST, then integration of the
map for the next public release. `/map.html` is now the normal entry point, linked
from all main navigation bars, the home page and the cabinet. **Keep the site
owner-only until an explicit reopening request. Map integration is not reopening.**

## Access boundary

- `/map.html`, `/map-assets/*` and `/api/map-access` are registered AFTER the
  whole-site maintenance gate. In owner-only mode guests and existing subscriber
  sessions receive 503; only the existing verified owner gets content. The mode
  is not changed by feature routes, query strings or navigation links.
- In explicit public mode, those routes need no account or database lookup.
  The page and all map assets use `private, no-store` and `Vary: Cookie`, so a
  later closure cannot be bypassed by a conditional cached-owner response.
- Source files remain in `server/owner-map` (included by Docker). That directory
  name is historical, not the current access policy. No credentials or private
  account data are in the map bundle. Photo credits and source licences remain.
- Legacy `/owner/map.html`, `/owner/map-assets/*` and `/api/owner-tools` still
  require the verified owner in public mode for old bookmarks/clients. The
  current UI uses normal map links, not duplicate private-preview links.
- The map rechecks `/api/map-access` on return to the tab and every minute,
  clearing the loaded view on maintenance/revocation. Previously downloaded
  content and screenshots cannot be revoked by any server-side switch.
- Do not change the owner allowlist or reopen the site as part of map work.
  See `docs/PRIVATE_ACCESS.md` for closure and explicit reopening instructions.

## Data and matching

The same 59 institutions and English-programme snapshot as the public catalogue.
20 orientation points: 16 with catalogue coverage and four explicitly without it.
Counts are catalogue records, not all schools in Japan, admission probability,
available seats, live job offers, or guaranteed transfer agreements.

Chains require a language school AND a university/college in the same catalogue
city/area. Interest chips use OR; stage, interests and teaching mode combine with
AND. Teaching language is two always-visible independent buttons: Japanese and
English. Both means OR, neither means no language restriction. Japanese matches
explicit catalogue descriptions; unspecified faculty languages stay unknown.
English-only IGS is never treated as Japanese. In a chain the language applies to
the later degree, not the Japanese preparation stage. Retired region/JLPT controls
are absent from the UI and their old URL parameters are discarded (no hidden filters).
A work goal currently means language preparation → further education →
separate work preparation; it does not search jobs or infer employment.

English mode matches city AND subject on one verified programme record, including
Ritsumeikan's Kyoto GS vs Osaka ISSE distinction. Ordinary programme fields are
from broad institution descriptions, not campus-level faculty verification; the
UI explicitly requires confirmation. Region-only records such as Kanagawa/Shiga
are not silently turned into a Yokohama/Otsu campus. Okinawa is explicitly a region
reference point at Naha; all points are orientation aids, not school addresses.

Fees reuse `JSGTuitionEstimate` and its campus-scoped tariff/profile data, with
`JSGInstitutionData` (including the college overlay) as the shared fallback.
These are first-12-month tuition estimates, not the full programme or living/housing.
Minsai's included insurance is disclosed; unknown estimates remain unknown.
English programmes never borrow another faculty's generic fee. Clicking a school
opens its existing stable catalogue URL. The route CTA hands off an allowlisted
city and study goal to the questionnaire, not an enrolled school or paid course.
No account/result is automatically saved by browsing the map.

## Map implementation / provenance

Leaflet 1.9.4, BSD-2-Clause, vendored with official SHA-256 integrity checks.
Natural Earth 1:50m country outlines, public domain, regional overview only.
The map-corner attribution control is disabled; Leaflet and Natural Earth links
remain in the expandable source note below the map. Vendored licence files and
photo attribution are unchanged. Selected filter squares are filled without glyphs.
`scripts/build-owner-map-assets.js` mechanically vendors these assets; source
URLs/hashes are in `server/owner-map/assets/SOURCES.json`. Normal use makes no
third-party map requests, requires no API key, geolocation or tile subscription.
The list/filter UI still works if the map library/geometry fails. Crowded points
form click-to-zoom groups; fractions mean matches / total points in that group.
List and map are alternate views on phones; filters use a native modal dialog.
Desktop uses equal-height independently scrolling side panels.

References checked 2026-09-26:
- https://leafletjs.com/reference.html
- https://leafletjs.com/download.html
- https://www.naturalearthdata.com/about/terms-of-use/
- https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_admin_0_countries.geojson
- https://www.studyinjapan.go.jp/en/planning/learn-about-schools/universities/
- https://www.studyinjapan.go.jp/en/planning/learn-about-schools/vocational-schools/

## QA

Integration verified 2026-09-27: all 347 tests pass, 69 JavaScript files syntax
checked. Includes public-mode guest/subscriber map access without database reads,
owner-only maintenance for all new routes/assets and old subscriber sessions,
revocation, cache/HEAD/path checks, map availability polling, shared navigation,
RU/EN/JP labels and the existing catalogue/filter/route regressions. Public-mode
verification is local/in-memory only; production remains closed.

`node --test test/opportunity-map.test.js test/site-access.test.js test/personal-route.test.js`
and the full `node --test` suite. Test guest/subscriber/editor, owner, revoked
sessions, HEAD, cache validators, encoded/static paths, public-mode isolation,
same-programme English matches, no fabricated campus/price data, reset, handoff,
languages and map-failure recovery.

Local visual QA uses `node scripts/browser-preview.js --account-fixture` and the
existing fake local owner. Never create/modify a real account or ask for the
owner's password to verify the preview.

Verified 2026-09-26: all 337 tests pass; 67 JavaScript files syntax checked.
Browser QA at desktop, 390px and 320px: light/dark themes, modal filters,
English + business + language-to-university chain, Kyoto tariff/source cards,
map clusters and no-data Nara, route handoff, no horizontal overflow or console
errors. The preview fixture and its credentials are local test data only.

## Previous filter / city visual polish (2026-09-26)

Filter header and result-count action stay fixed; only the form scrolls. Paths
have distinct selected states, icons and count badges. Interest chips retain
multi-selection, and the result action focuses the list (also switches the mobile
view). Native modal focus remains inside the panel on phones.

All 20 map points now have local imagery: the nine existing travel images are
reused and 11 city photographs are added inside the owner-only asset boundary.
`assets/photos.js` records each new photograph's Commons page, author, licence,
source URL and SHA-256. Author/source/licence links appear below each new cover
and in the expandable photograph credits. Files are Commons thumbnails, unchanged;
CSS provides the displayed crop. `scripts/import-owner-map-photos.js` is the
maintainer-only importer, not a build/runtime dependency or third-party request
from the visitor's browser. CC BY/CC BY-SA/CC0/public-domain images only.

339 tests pass, 69 JavaScript files syntax checked. Visual checks at desktop,
390px and 320px cover both themes, native filter dialog, multi-filters, result
action, localized labels and city photos. The owner-only gate is unchanged and
now also has explicit regression coverage for the photo manifest and JPEGs.

Language-button refinement: 342 tests pass; 69 JavaScript files syntax checked.
Browser QA at 1440px, 390px and 320px covers both language toggles, URL restore,
filled-square selection, no attribution overlay, no horizontal overflow, and
light/dark themes. No console errors. The private access boundary is unchanged.
