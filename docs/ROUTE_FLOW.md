# Progressive personal route (2026-09-07)

The existing questionnaire and financial models are unchanged. `route-flow.js`
organizes the completed study/preparation route into three screens:

1. School: city, full school picker, catalogue suggestions and optional comparison.
2. Dates and tuition: duration, start, programme, reference price, official quote
   availability and progression-calendar warnings. Detailed tariffs are expandable.
3. My plan: whole-stay budget, explicit missing-cost warning, optional expense and
   savings editing, full preparation checklist, save and print.

The original goal remains authoritative. Work/move without language preparation
and travel keep their original actions, with only secondary reasons collapsed.
Language changes retain the current screen and data; restarting clears screen state.
Screen changes never write to an account. Existing explicit Save still does that.

No school or invalid course dates block advancing and focus the relevant field.
Unknown expense fields do not become zero-cost complete budgets. Critical price
scope, reference-edition, course availability and academic-calendar warnings remain
visible on the relevant screen. Before print, details open temporarily so the complete
plan prints; their original state is restored afterwards.

Automated tests cover navigation, selection, city regeneration, CSS visibility,
language changes, saved data, printing and restarting into a travel route.
