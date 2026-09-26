# Owner-only opportunity map

Preview route: `/owner/map.html`. The rest of the site stays PUBLIC. This feature
does not enable the separate whole-site maintenance switch.

## Access boundary

- `/owner/*` is guarded before page/static dispatch with the existing live,
  verified owner account (`siteAccess.ownerEmail`). No passwords, shared secret
  links, client email checks, new database roles or subscriber changes.
- All preview HTML, CSS, code, map geometry and vendored Leaflet files live under
  `server/owner-map`, outside public `/assets`. Docker already includes `server`.
- Non-owners (including video editors) and guests receive 404 for preview files.
- Owner responses/errors use `private, no-store`, `Vary: Cookie`, noindex.
- `/api/owner-tools` returns the link only for the verified owner. The cabinet
  inserts it in the sidebar after this response; logout removes it. The map
  rechecks access when the tab returns and every minute. An already-viewed copy,
  screenshot or source in a public Git repository cannot be made secret by this
  application boundary. No private account content or credentials are embedded.
- Owner account remains the existing configured owner. Do not change the
  allowlist, enable public map navigation, or remove the gate without approval.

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

## Filter / city visual polish (2026-09-26)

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
