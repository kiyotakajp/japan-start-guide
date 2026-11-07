# React application ownership

This inventory describes the migrated application UI and action owners. The site deliberately keeps its existing multi-page URLs, server documents, public compatibility APIs and canonical calculators. It is not a claim that every reference dataset or pure-price library has been rewritten to TypeScript, or that the site became a new single-page application.

## Page owners

| Document | Active framework entry and view ownership |
| --- | --- |
| `index.html` | `frontend/main.tsx`, `App` and the page presenters; server-rendered and hydrated React page. |
| `guide.html` | `frontend/guide-main.tsx`, `GuidePage`, lazy articles and planning tools; React owns controls and content. |
| `services.html` | `frontend/services-main.tsx`, `ServicesPage`; server-rendered and hydrated React page. |
| `map.html` | `frontend/map-main.tsx`, `MapApp`, typed filters/results/map controller; owner-access policy is unchanged. |
| `videos.html` | `frontend/videos-main.tsx`, `VideosPage` and typed reading/editor controllers. |
| `travel.html` | `frontend/travel-main.ts`, `TravelShell` and its shared composition; the budget, cities, routes, map panels, currency and account branches borrow that tree. |
| `move.html` | `frontend/move/entry.tsx` and `owner.tsx`; the stable `assets/js/move.js` response is the compiled typed page, not the retained unrelated native source. |
| `account.html` | `frontend/account/account-entry.ts`, the account runtime and typed panel controllers/presenters. Existing private document hosts and early compatibility URLs are retained. |
| `personal-route.html` | `frontend/route/planner-entry.ts`, questionnaire, result, study/work/trip, housing, continuation, overview and dialog JSX owners; typed session/action controllers remain the only answer/save authority. |

The last native semantic application wrappers were the study fields/layout, result targets and continuation section. Their complete elements now come from JSX. Committed targets can still be moved whole by the retained route flow. Dynamic content portals attach to those actual targets, preserving real React event/ref behavior after adoption. Teardown retires controls before deleting JSX frames and returns only independently owned recorded targets.

## Deliberately retained non-view code

- Catalogue/editorial/media/address files, trip-rate assumptions and the shared fee/profile/tuition libraries supply reference data and calculations. They do not construct a parallel application interface. Prices, thresholds and saved identifiers were not changed as part of the rendering migration.
- Small classic entry points such as `route-quiz`, `route-impact`, `school-fees-ui`, `study-plan`, `study-continuation`, `trip-budget` and `work-budget` preserve their public contracts and forward to the existing strict controllers/models and JSX views. They are not substitute React roots, stores or price engines. Protected user changes in those files are retained byte-for-byte.
- Matcher/path ranking, preparation advice and calendar projection now have strict TypeScript owners and generated stable mirrors. Their 608 independently captured frames remain unchanged. The source documents are not rewritten to revise their URLs: the build appends cache-revision queries in the generated production document.
- `work-quiz-design` only moves whole already-created controls/resume targets and reflects flow classes. The work-path question itself belongs to `WorkPathPicker`.
- Static document/root hosts, hidden lifetime markers and DocumentFragments are integration boundaries, not visible native renderers. Compatibility methods with no production caller are retained rather than deleting a public API during migration. In particular, account presenters consume `JSGAccountVisuals.photo/states`, not its old `cityImage/steps` node helpers; `plannerText` has no active application caller.

## Necessary browser/platform effects

- Leaflet owns its marker/tooltip positioning and receives safe text-only native nodes. Surrounding application controls and popup content are JSX.
- The account-limit notice needs one initially empty, stable aside before a lazy renderer is available and when moving into/out of a native dialog. `AccountLimitNotice` owns its actual message, links and button. Removing that early host would break the independently tested identity contract.
- Download links/object URLs, confirmed external navigation, numeric/date input probes, native dialog/focus behavior and script loading remain explicit effects. They are not competing view/state owners.
- Visitor compatibility can walk unowned text, restore literal text nodes or plain option values and place committed targets. Price buttons and term/original/reading elements are `VisitorEnhancements` JSX. Owned, editable and private notes are excluded. Standard migrated documents do not allocate an enhancement branch without eligible content.
- The old travel currency targeting fallback remains for non-composed fixtures. Actual production composition uses complete `TravelShell`/`CurrencyView` JSX and its existing non-null content branch.

## Verification and limits

The local audit inspected the actual HTML and script responses of all nine documents, confirmed the compiled Move override, and classified native-factory sites in 32 source files. A DOM factory match alone was not counted as an unfinished page. Public and owner-only GET/HEAD behavior of both new model URLs was checked without database access.

Independent evidence covers full DOM/attribute/control/default/focus/identity/saved-answer frames, including adopted nodes, locale changes, invalid drafts and retirement. The continuation wrapper matches all 99 pre-replacement frames, and all earlier planner/study/result/visitor packets remain in the regression suite. Original assertion bodies and source fingerprints are retained with only reversible fixture/path setup.

The browser checks used the real generated documents, restrictive production CSP, synthetic GET-only account data and no database or production writes. RU/EN/JP, both themes, college/university switches, change-preview cancellation/confirmation, selected-school resets and retention of the first school/123,456 JPY flight value were checked. The unauthenticated map gate was not bypassed; protected map content is covered by its existing integration tests rather than claimed as a new browser session here. Screenshots require a settled fresh observation because an immediate capture can contain the preceding paint.

Use the final dated checkpoint in `REACT_MIGRATION.md` for completed full-suite counts, strict/sparse build results and scan outcomes. Passing tests do not prove that no possible defect exists. Older partial-window/import-order diagnostic output in fixtures is tracked separately from the empty production-preview browser console.

No GitHub checks, Actions, push or deployment are part of this local migration completion. Publication is a separate, explicitly authorized step.
