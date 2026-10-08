# Japan guide — study, arrival and work

Entry: `guide.html`. React + TypeScript, prerendered through the existing build.
Nine original guides cover admissions, COE/visa/status, JLPT, EJU, arrival,
everyday services, job search, Japanese CVs and employment conditions.
RU/EN/JP copy lives in `frontend/guide/content.ts`, `work-content.ts` and `copy.ts`.
Factual reference data lives in `study-reference.ts`, `life-reference.ts` and
`work-reference.ts`, assembled by `expanded-content.ts`. Each guide has three
key facts and four answer sections: definition rows, numeric tables where useful,
original worked examples and section-level primary-source links. Introductory
advice is not used as a substitute for answers. All copy is RU/EN/JP.
Cards preview the subjects inside, rather than repeat general instructions.
Search includes every reference field, table cell and romanized term.
No EasyTravel text or images have been imported. Nine original, topic-specific
editorial illustrations live in `assets/images/guide/`; their built-in image_gen
prompts are recorded in `manifest.json`. The 1200 × 400 WebP banners total about
547 KB and use cover-fit in cards, article headers and related links to fill
the whole image frame without letterboxing. Each guide owns one unique v2 scene: campus gate,
airport, language study, exam room, municipal counter, new apartment, employers
in a city, CV on a laptop, and employment-terms discussion. Compositions vary
instead of repeating a stationery still life. SHA-256 checks reject identical
image data even when filenames differ. Previous v1 files/prompts are preserved
in `manifest-v1.json`. Route-goal artwork is unchanged. Official links
and editorial check dates are attached to each guide.

## Content policy

- General guidance, not an eligibility decision or exhaustive document list.
- Programme requirements and local procedures must be confirmed individually.
- No promised intake dates, school-price quotes, guaranteed admission or universal
  language threshold. JASSO average first-year undergraduate fees are explicitly
  approximate and exclude living costs. Fictional rental and salary arithmetic
  is marked as an example, never represented as market data. The deadline in the arrival guide is measured from
  establishing residence, not automatically from arrival at the airport.
- Sources are centralized in `reference-model.ts`; the new factual sections were
  reviewed on 2026-10-05. New sources or changed facts require editorial review
  before changing `referenceChecked`; it never refreshes automatically on build.
- JLPT tables distinguish total and sectional minima, N4/N5 combined scoring,
  and testing time from breaks. Japan's 2026 registration restriction is labelled
  by jurisdiction and year. EJU Japanese is 125 minutes with separate writing
  marks; science and Japan and the World cannot be combined in one sitting.
- Residency, insurance and labour rules include scope and exceptions; the content
  is not individual legal advice. Salary premiums distinguish statutory holidays
  from ordinary weekends. Pension postponement is not automatic exemption.
- Work guides reviewed on 2026-10-04 against JASSO's 2027 job-hunting guide,
  Hello Work's application guidance and MHLW's employment-condition resources.
  Links to original documents are provided; their templates are not republished.
  Japanese CV snippets are original fictional examples with romaji, not official
  forms or a promise of an interview.
- Next editorial batch: understanding payslips in more detail.
  Family, permanent residence and citizenship need separate verification.

## Interaction and integration

- The CV article offers two original editable DOCX files near its contents:
  a blank template and a completed fictional example. Each has Russian guidance,
  a Japanese rirekisho and a shokumu keirekisho. These are not official forms;
  the employer's required format takes priority. Labels are RU/EN/JP, while the
  documents contain Japanese fields and Russian instructions, disclosed in EN/JP.
- `scripts/build-resume-docs.py` reproduces the documents. All six pages passed
  visual review on 2026-10-08 using `documents/render_docx.py` at 150 dpi and a
  separate, user-authorized LibreOffice 26.8.0 extraction. The original files
  overflowed to four pages: title-style borders, CJK font metrics and paragraph
  page breaks were corrected without shrinking text. Final hashes/page counts
  are recorded in `docs/resume-qa.json`; any binary change requires fresh review.
- Downloads are ordinary same-origin links, with no automatic fetch, upload,
  macros, external document resources or editing restrictions. Guests and
  non-owner sessions cannot GET or HEAD the files while maintenance is enabled.
  Users edit their own copies; their entered data is not sent to the site.

- Search ANDs words, combines search with category, and normalizes Russian ё.
- Hash links identify guides by a fixed allowlist. Unknown/malformed links show
  the hub with an explanation, without interpreting them as URLs or HTML.
- In-article contents buttons focus and scroll to headings without modifying
  the article hash. Facts are visible; generic next-step advice and the complete
  bibliography are collapsed. Tables retain header semantics and fit mobile widths.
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

2026-10-05 local QA: full `pnpm verify` passed; final content/CSS refinements
also passed a fresh build and all 23 guide tests. Browser checks covered desktop
cards (all nine images loaded, cover-fit), 390px JLPT and 320px EJU tables,
contents focus/hash preservation and light/dark presentation. The 320px EJU
check caught equal-width cell overlap; auto table layout fixed it with no
overflowing cells or page-level horizontal scrolling. Browser console: no errors.
The guide-only release is intended for the existing Render service. Publishing
this release does not change the owner-only access policy or reopen the site.
