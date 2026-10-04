# Japan guide — first release

Entry: `guide.html`. React + TypeScript, prerendered through the existing build.
Six original guides cover admissions, COE/visa/status, JLPT, EJU, arrival and
everyday services. RU/EN/JP copy lives in `frontend/guide/content.ts` and `copy.ts`.
No EasyTravel text or images have been imported. Six original, topic-specific
editorial illustrations live in `assets/images/guide/`; their built-in image_gen
prompts are recorded in `manifest.json`. The 1200 × 400 WebP banners total about
242 KB and use contain-fit in cards, article headers and related links so that
the objects are not cropped. Route-goal artwork is unchanged. Official links
and editorial check dates are attached to each guide.

## Content policy

- General guidance, not an eligibility decision or exhaustive document list.
- Programme requirements and local procedures must be confirmed individually.
- No hard-coded future intake dates, fees, guaranteed admission or universal
  language threshold. The deadline in the arrival guide is measured from
  establishing residence, not automatically from arrival at the airport.
- New sources or changed facts require an editorial review before changing
  `checked`; it must never be refreshed automatically on build.
- Next editorial batch: job search/CV, contracts and understanding payslips.
  Family, permanent residence and citizenship need separate verification.

## Interaction and integration

- Search ANDs words, combines search with category, and normalizes Russian ё.
- Hash links identify guides by a fixed allowlist. Unknown/malformed links show
  the hub with an explanation, without interpreting them as URLs or HTML.
- Home, React header/footer, legacy shared header and study/work plans link in.
- Saving happens only on explicit click via the existing authenticated CSRF
  protected `/api/saved-items`. Uses `itemType: study`, `itemKey: guide:<id>`.
  Namespaced upsert is idempotent; notes and personal-route records are not reset.
  In the account these are labelled Guide and use allowlisted internal links.
  In this first release they are included in the existing Study filter.
- No passwords, documents or personal identifiers are collected by the guide.
- The existing owner-only gate protects both the page and build assets. Its
  policy/configuration is unchanged. This release does not reopen the site.

## Checks

`pnpm verify` includes guide data, filters, hash navigation, localization,
save/error flows, rendering and the owner/guest access matrix.
Run the local preview with `node scripts/browser-preview.js --account-fixture`.
Preview accounts are in-memory only; never use production credentials for QA.
