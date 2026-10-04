# Japan guide — study, arrival and work

Entry: `guide.html`. React + TypeScript, prerendered through the existing build.
Nine original guides cover admissions, COE/visa/status, JLPT, EJU, arrival,
everyday services, job search, Japanese CVs and employment conditions.
RU/EN/JP copy lives in `frontend/guide/content.ts`, `work-content.ts` and `copy.ts`.
No EasyTravel text or images have been imported. Nine original, topic-specific
editorial illustrations live in `assets/images/guide/`; their built-in image_gen
prompts are recorded in `manifest.json`. The 1200 × 400 WebP banners total about
547 KB and use contain-fit in cards, article headers and related links so that
the subjects are not cropped. Each guide owns one unique v2 scene: campus gate,
airport, language study, exam room, municipal counter, new apartment, employers
in a city, CV on a laptop, and employment-terms discussion. Compositions vary
instead of repeating a stationery still life. SHA-256 checks reject identical
image data even when filenames differ. Previous v1 files/prompts are preserved
in `manifest-v1.json`. Route-goal artwork is unchanged. Official links
and editorial check dates are attached to each guide.

## Content policy

- General guidance, not an eligibility decision or exhaustive document list.
- Programme requirements and local procedures must be confirmed individually.
- No hard-coded future intake dates, fees, guaranteed admission or universal
  language threshold. The deadline in the arrival guide is measured from
  establishing residence, not automatically from arrival at the airport.
- New sources or changed facts require an editorial review before changing
  `checked`; it must never be refreshed automatically on build.
- Work guides reviewed on 2026-10-04 against JASSO's 2027 job-hunting guide,
  Hello Work's application guidance and MHLW's employment-condition resources.
  Links to original documents are provided; their templates are not republished.
  Japanese CV snippets are original fictional examples with romaji, not official
  forms or a promise of an interview.
- Next editorial batch: understanding payslips in more detail.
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
  All nine guides have a dedicated Guides filter, separate from schools, without
  changing the API enum or migrating existing saved records.
- Work-route summary links to all three work guides; search, documents and offer
  disclosures also contain their matching guide links.
- The collapsed "What is still unclear?" form prepares an email to the existing
  public contact address. It never submits automatically and adds no backend.
  It includes only the chosen guide's fixed public URL and up to 500 characters
  entered by the visitor. No account/profile/route data or current URL parameters
  are attached. Each mailto value is separately encoded, with a fixed recipient.
  Editing invalidates a prepared message; changing articles clears the draft.
  Clipboard failure has a manual-copy fallback. Prepared does not mean sent.
- No passwords, documents or personal identifiers are requested by the guide.
- The existing owner-only gate protects both the page and build assets. Its
  policy/configuration is unchanged. This release does not reopen the site.

## Checks

`pnpm verify` includes guide data, filters, hash navigation, localization,
save/error flows, rendering and the owner/guest access matrix.
Run the local preview with `node scripts/browser-preview.js --account-fixture`.
Preview accounts are in-memory only; never use production credentials for QA.
