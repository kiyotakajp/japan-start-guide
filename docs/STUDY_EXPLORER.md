# Study catalogue explorer

Published entry: `move.html#study`. Source files: `assets/js/move.js`,
`assets/css/institution-cards.css`, `assets/js/english-programs.js`.

## Behaviour

- Name search, city, interests and sorting are the primary controls.
- Japanese levels and EJU are optional, initially collapsed controls.
- Multiple fields/levels are OR within their group; different groups are AND.
- Chip counts apply that single choice while retaining conditions in other groups.
- Each active condition can be removed. Empty results have a reset action.
- Search is literal, escaped, limited to 120 characters, preserves its caret and
  does not rebuild the input during IME composition.
- Browser-local filter choices do not write to user accounts or the database.

## English mode: curated programmes, not keyword inference

The first editorial snapshot, checked 2026-09-26, contains 14 undergraduate
programme/track examples at 9 existing universities. This is deliberately not
an exhaustive directory and does not promise current vacancies or eligibility.
Each record contains a stable school ID, programme name, campus cities, fields,
Russian/English/Japanese summary and official source/admissions links.

City, interest and programme-name search must match **the same programme**.
For example, Ritsumeikan GS is in Kyoto; ISSE is at Osaka Ibaraki Campus.
An English + IT + Kyoto search must not return ISSE. Regional Hokkaido/Oita
selections also include the verified Sapporo/Beppu programme campuses.

English mode temporarily ignores descriptive Japanese/EJU conditions; the UI
explains this and restores those choices on returning to all options. It does
not treat a visitor's JLPT level as a formal admission decision. Language
classes may still be compulsory within an English-basis degree.

Generic university fee references may cover other faculties. English mode
does not use those prices for sorting; name/default sorting remains available.
No programme-specific fee is invented or imported into a saved budget. The
existing save/select controls still refer to the institution, not a new
programme-level enrolment record.

## Sources and exclusions

All canonical URLs and verification dates live beside the data. Key references:

- Ritsumeikan: English-medium programmes, campus locations, ISSE and admissions.
- Doshisha: ILA overview, academic concentrations and admissions FAQ.
- Waseda: SILS overview and admissions (language modules are part of the curriculum).
- Sophia: Faculty of Liberal Arts and its admission information.
- Nagoya: G30 undergraduate programme directory (not graduate programmes).
- APU: undergraduate colleges and English-basis language policy.
- Osaka: Human Sciences undergraduate admissions.
- Hokkaido: Integrated Science Program (ISP), not the bilingual MJSP.
- Hiroshima: IGS programme and admissions; campus is Higashihiroshima.

Do not automatically include Kyoto iUP as fully English-taught, an expired
UTokyo PEAK intake, an English university homepage, exchange-only classes,
or references to English exams in generic Japanese-taught admissions.
Unknown programmes remain absent until an editor checks an official source.
Preserve the existing institution IDs when expanding the data.

## Regression checks

`node --test test/site-ui.test.js` covers combined controls, focus/IME, escaping,
translations, real programme/campus intersections, empty recovery, mode changes,
source identities and responsive CSS. Also run `node --test` and
`node scripts/check-js.js`; visually check desktop/mobile and both themes.

This change does not enable private access or alter backend authentication.
