import type { createElement } from 'react';
import type { createPortal } from 'react-dom';
import type { joinTravelTree } from './view-tree';
import type { budgetText } from './budget-currency';
import type { Language } from '../lib/i18n';
import type { calculateTripBudget, tripDateRange, tripDay } from '../route/trip-budget-model';
import { record, list, text } from './projection';
import { availableTravelControl } from './controls';
import { calculatorCopyKeys, calculatorFields, calculatorDefaults, calculatorDraftKey, calculatorValidation, fixedCalculatorOptions } from './calculator-copy';
import type { CalculatorField, CalculatorValues } from './calculator-copy';
import { renderTripCalculator,renderTripCalculatorForm,renderTripCalculatorSummary } from './TripCalculator';
import {readTravelComposition} from './composition-contract';

interface Choice { id: string; label: string }
export interface TripCalculatorView {
  language: Language; copy: Record<typeof calculatorCopyKeys[number], string>;
  countries: (Choice & { cities: Choice[] })[]; arrivals: Choice[]; routes: (Choice & { days: number })[];
}
export interface TripCalculatorRuntime { joinTravelTree: typeof joinTravelTree; createElement: typeof createElement; createPortal: typeof createPortal; budgetText: typeof budgetText }
export interface TripCalculatorPorts {
  model: { calculate: (input: Record<string, unknown>) => ReturnType<typeof calculateTripBudget>; day: typeof tripDay; dateRange: typeof tripDateRange };
  build: () => void; route: (id: string) => void;
}
export interface TripCalculatorBinding { refresh: (packet: unknown) => boolean; selectRoute:(id:unknown,reveal?:boolean)=>boolean; save: () => boolean; snapshot: () => ReturnType<typeof calculateTripBudget> | null; active: () => boolean; retire: () => void }
export type YenRange = readonly [number, number] | null;
const amountIds = ['tripTotalRange','tripFlightRange','tripStayRange','tripFoodRange','tripTransportRange','tripActivitiesRange','tripExtrasRange','tripReserveRange'] as const;
/** Data and commands for the actual form, independent of DOM mounting targets. */
export interface CalculatorFormState {
  view: TripCalculatorView; values: CalculatorValues; initial: CalculatorValues; disabled: ReadonlySet<CalculatorField>; readOnly: ReadonlySet<CalculatorField>;
  invalidDates: boolean; invalidPeople: boolean;
  edit: (event: Event) => void; action: (kind: 'reset'|'build'|'route'|'submit', source: HTMLElement) => void;
  register: (id: CalculatorField, control: HTMLInputElement | HTMLSelectElement | null) => void;
}
export interface CalculatorSummaryState {
  view: TripCalculatorView;
  status: string; error: boolean; ranges: Record<typeof amountIds[number], YenRange>;
  perPerson: YenRange; perDay: YenRange; routeText: string; tips: boolean;
}
export interface CalculatorPresentation extends CalculatorFormState,CalculatorSummaryState {
  form: HTMLFormElement; amounts: ReadonlyMap<string, HTMLElement>; statusHost: HTMLElement; routeHost: HTMLElement; tipsHost: HTMLElement;
}
const bindings = new WeakMap<HTMLElement, TripCalculatorBinding>();
function identity(value: unknown): string { const id = text(value, 80); if (!/^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/.test(id)) throw Error('Invalid calculator identity'); return id; }
function choices(value: unknown): Choice[] {
  const values = list(value, value => { const item = record(value); return {id:identity(item.id),label:text(item.label,1000)}; }, 100);
  if (!values.length || new Set(values.map(item => item.id)).size !== values.length) throw Error('Invalid calculator choices'); return values;
}
export function readTripCalculator(raw: unknown): TripCalculatorView | null {
  try {
    const source = record(raw), copy = record(source.copy);
    if (source.language !== 'ru' && source.language !== 'en' && source.language !== 'jp') return null;
    const countries = list(source.countries, value => { const item = record(value); return {...choices([item])[0]!, cities:choices(item.cities)}; },100);
    const arrivals = choices(source.arrivals), routes = list(source.routes, value => { const item = record(value);
      if (!Number.isInteger(item.days) || typeof item.days !== 'number' || item.days < 1 || item.days > 60) throw Error('Invalid calculator duration');
      const choice = choices([item])[0]!; if (choice.id === 'custom') throw Error('Reserved calculator identity'); return {...choice, days:item.days}; },100);
    if (!countries.length || !countries.some(item => item.id === 'russia') || !arrivals.some(item => item.id === 'tokyo')
      || new Set(countries.map(item => item.id)).size !== countries.length || new Set(routes.map(item => item.id)).size !== routes.length) return null;
    return {language:source.language,countries,arrivals,routes,copy:Object.fromEntries(calculatorCopyKeys.map(key => [key,text(copy[key])])) as TripCalculatorView['copy']};
  } catch { return null; }
}

export function bindTripCalculator(root: HTMLElement, raw: unknown, ports: TripCalculatorPorts, runtime: TripCalculatorRuntime): TripCalculatorBinding | null {
  const previous = bindings.get(root); if (previous) return previous.active() && previous.refresh(raw) ? previous : null;
  let view = readTripCalculator(raw);
  const win = root.ownerDocument.defaultView, doc = root.ownerDocument;
  if (!view || !win || !root.isConnected || !ports || !ports.model || [ports.model.calculate,ports.model.day,ports.model.dateRange,ports.build,ports.route].some(value => typeof value !== 'function')) return null;
  const form = root.querySelector<HTMLFormElement>('#tripBudgetForm'), tipsHost = root.querySelector<HTMLElement>('#tripBudgetTips'), routeHost = root.querySelector<HTMLElement>('#tripSummaryRoute'), oldStatus = root.querySelector<HTMLElement>('#tripBudgetStatus');
  if (!form || !tipsHost || !routeHost || !oldStatus || !root.querySelector('#tripResult')) return null;
  const amounts = new Map<string,HTMLElement>();
  for (const id of [...amountIds,'tripRouteRange']) { const target = root.querySelector<HTMLElement>(`#${id}`); if (!target && id !== 'tripRouteRange') return null; if (target) amounts.set(id,target); }
  const controls = new Map<CalculatorField, HTMLInputElement|HTMLSelectElement>();
  for (const id of calculatorFields) { const control = doc.getElementById(id); if (!(control instanceof win.HTMLInputElement || control instanceof win.HTMLSelectElement) || !form.contains(control)) return null; controls.set(id,control); }
  const disabled = new Set(calculatorFields.filter(id => controls.get(id)!.disabled)), readOnly = new Set(calculatorFields.filter(id => controls.get(id) instanceof win.HTMLInputElement && (controls.get(id) as HTMLInputElement).readOnly));
  const focused = doc.activeElement, focusId = calculatorFields.find(id => controls.get(id) === focused);
  // A user/autofill may already have edited the unowned fallback while modules
  // were loading. Those visible choices take precedence over an older v1 draft.
  const edited=new Set(calculatorFields.filter(id=>{const control=controls.get(id)!;
    return control instanceof win.HTMLInputElement?control.validity.badInput||control.value!==control.defaultValue
      :control.value!==((Array.from(control.options).find(option=>option.defaultSelected)??control.options[0])?.value??'');
  }));
  let values = {...calculatorDefaults,...Object.fromEntries(calculatorFields.map(id => [id,controls.get(id)!.value]))};
  values.tripOriginCountry ||= 'russia'; values.tripArrivalCity ||= 'tokyo'; values.tripRouteSelect ||= 'custom';
  let current: ReturnType<typeof calculateTripBudget> | null = null, draftStatus = form.dataset.draftStatus, badStart = false, badEnd = false;
  const inputBad = (id: CalculatorField) => controls.get(id) instanceof win.HTMLInputElement && controls.get(id)!.validity.badInput;
  badStart = inputBad('tripStartDate'); badEnd = inputBad('tripEndDate');
  const options = (id: CalculatorField): string[] => id === 'tripOriginCountry' ? view!.countries.map(item => item.id)
    : id === 'tripOriginCity' ? (view!.countries.find(item => item.id === values.tripOriginCountry)?.cities ?? []).map(item => item.id)
    : id === 'tripArrivalCity' ? view!.arrivals.map(item => item.id) : id === 'tripRouteSelect' ? ['custom',...view!.routes.map(item => item.id)]
    : id in fixedCalculatorOptions ? fixedCalculatorOptions[id as keyof typeof fixedCalculatorOptions].map(item => item[0]) : [];
  function normalizeChoices() {
    for (const id of calculatorFields) { const choices = options(id); if (choices.length && !choices.includes(values[id])) values[id] = id === 'tripOriginCountry' ? 'russia' : choices[0]!; }
  }
  normalizeChoices();
  // The saved v1 envelope, per-field limits and country-before-city restoration
  // remain compatible. Invalid storage is never removed merely by opening a page.
  try {
    const raw = win.localStorage.getItem(calculatorDraftKey);
    if (raw) {
      let draft: Record<string,unknown>;
      try { if (raw.length > 4096) throw Error('Oversized trip draft'); const envelope = record(JSON.parse(raw)); if (envelope.version !== 1) throw Error('Unknown trip draft'); draft = record(envelope.fields); }
      catch { draftStatus = 'invalid'; draft = {}; }
      if (draftStatus !== 'invalid') {
        let ignored = false;
        for (const id of calculatorFields) {
          if(edited.has(id))continue;
          const value = draft[id], choices = options(id), isDate = id === 'tripStartDate' || id === 'tripEndDate';
          if (typeof value !== 'string' || value.length > 80 || !(choices.length ? choices.includes(value) : isDate ? value === '' || /^\d{4}-\d{2}-\d{2}$/.test(value) : value === '' || /^-?\d+(\.\d+)?$/.test(value))) { ignored = true; continue; }
          if (isDate || id === 'tripTravelers') { const probe = doc.createElement('input'); probe.type = isDate ? 'date' : 'number'; probe.value = value; values[id] = probe.value; if (probe.value !== value) ignored = true; }
          else values[id] = value;
        }
        draftStatus = ignored ? 'invalid' : 'restored'; normalizeChoices();
      }
    }
  } catch { draftStatus = 'unavailable'; }
  const initial = {...values};let statusHost=oldStatus.parentElement!;
  const dispose = () => {
    form.removeEventListener('change', edit, true); form.removeEventListener('input', edit, true); form.removeEventListener('submit', submit);
  };
  const content=readTravelComposition(doc)?.join('calculator',form,dispose),owner=content?.owner??runtime.joinTravelTree(form,dispose);
  if (!owner) return null;
  const active = () => owner.active() && root.isConnected && root.contains(form) && root.contains(statusHost) && root.contains(tipsHost) && root.contains(routeHost) && [...amounts.values()].every(target => root.contains(target));
  form.dataset.travelCalculatorOwned = ''; form.dataset.summaryRoot = ''; form.replaceChildren();
  for (const target of [...amounts.values(),tipsHost,routeHost]) { target.replaceChildren(); if(!content)target.dataset.summaryRoot = ''; }
  routeHost.removeAttribute('data-i18n');
  if(!content){statusHost=doc.createElement('span');statusHost.style.display='contents';oldStatus.before(statusHost);}oldStatus.remove();
  const available = (source: HTMLElement) => active() && form.contains(source) && availableTravelControl(source) && !(source instanceof win.HTMLInputElement && source.readOnly);
  function capture() {
    for (const id of calculatorFields) {
      const control = controls.get(id);
      if (!(control instanceof win!.HTMLInputElement || control instanceof win!.HTMLSelectElement) || !form!.contains(control)) return false;
      values[id] = control.value;
    }
    badStart = inputBad('tripStartDate'); badEnd = inputBad('tripEndDate'); return true;
  }
  const notify = (name: string) => win.dispatchEvent(new win.Event(name));
  function setDraft(status: string) { draftStatus = status; form!.dataset.draftStatus = status; notify('jsg:trip-draft-updated'); }
  function save() {
    if (!active() || !capture()) return false;
    try { win!.localStorage.setItem(calculatorDraftKey,JSON.stringify({version:1,fields:{...values}})); setDraft('saved'); return true; }
    catch { setDraft('unavailable'); return false; }
  }
  function render() {
    if (!active()) return false;
    const v = view!, c = calculatorValidation(v.language), start = values.tripStartDate, end = values.tripEndDate, people = Number(values.tripTravelers);
    const partial = Boolean(start) !== Boolean(end), badDate = Boolean(start && end && end < start);
    const route = v.routes.find(item => item.id === values.tripRouteSelect), routeDays = route?.days ?? 7;
    const actualDays = start && end ? ports.model.dateRange(start,end) : null, days = start && end ? actualDays ?? 1 : routeDays;
    const badPeople = values.tripTravelers === '' || !Number.isInteger(people) || people < 1 || people > 8;
    const outOfRange = days > 60 || Boolean(start && ports.model.day(start) === null || end && ports.model.day(end) === null);
    const error = outOfRange ? c.range : badDate || badStart || badEnd ? c.dates : partial ? c.partial : badPeople ? c.people : '';
    const status = error || (!start ? c.example.replaceAll('{days}',String(days)) : routeDays !== days ? c.mismatch.replaceAll('{days}',String(routeDays)).replaceAll('{actual}',String(days)) : '');
    current = error ? null : ports.model.calculate({days,start,end,travelers:people,routeId:values.tripRouteSelect,country:values.tripOriginCountry,origin:values.tripOriginCity,arrival:values.tripArrivalCity,city:values.tripArrivalCity,housing:values.tripAccommodation,style:values.tripTravelStyle,transport:values.tripTransportMode,reserve:Number(values.tripReserveSelect),extra:0});
    const range = (key: string): YenRange => { const line = current?.lines.find(item => item.key === key); return line && typeof line.low === 'number' && typeof line.high === 'number' && Number.isFinite(line.low) && Number.isFinite(line.high) && line.low >= 0 && line.high >= line.low ? [line.low,line.high] : null; };
    const total: YenRange = current && current.totalLow !== null && current.total !== null ? [current.totalLow,current.total] : null;
    const ranges = {tripTotalRange:total,tripFlightRange:range('flight'),tripStayRange:range('stay'),tripFoodRange:range('food'),tripTransportRange:range('transport'),tripActivitiesRange:range('activities'),tripExtrasRange:range('extras'),tripReserveRange:range('reserve')};
    const perPerson: YenRange = total ? [Math.round(total[0]/people),Math.round(total[1]/people)] : null;
    const perDay: YenRange = perPerson ? [Math.round(perPerson[0]/Math.max(days,1)),Math.round(perPerson[1]/Math.max(days,1))] : null;
    form!.dataset.draftStatus = draftStatus ?? '';
    const presentation:CalculatorPresentation={view:v,values:{...values},initial,disabled,readOnly,invalidDates:badDate||partial||badStart||badEnd||outOfRange,invalidPeople:badPeople,status,error:Boolean(error),ranges,perPerson,perDay,
      routeText:error?'':`${route?.label ?? v.copy.tripRouteCustom} · ${days} ${v.copy.tripDaysUnit} · ${people} ${v.copy.tripPeopleUnit}`,tips:!error,form:form!,amounts,statusHost,routeHost:routeHost!,tipsHost:tipsHost!,edit,action,
      register(id,control) { if (control) controls.set(id,control); else controls.delete(id); }};
    if(content){if(!content.render(currency=>({form:renderTripCalculatorForm(runtime,presentation,currency),summary:renderTripCalculatorSummary(runtime,presentation,currency)})))return false;}
    else owner!.render(renderTripCalculator(runtime,presentation));
    notify('jsg:trip-budget-updated'); return true;
  }
  const seen = new WeakSet<Event>();
  function edit(event: Event) {
    const target = event.target;
    if (seen.has(event) || !(target instanceof win!.HTMLElement) || !available(target)) return;
    const id = calculatorFields.find(id => id === target.id); if (!id || controls.get(id) !== target) return;
    seen.add(event); if (!capture()) return;
    if (target.id === 'tripOriginCountry') values.tripOriginCity = options('tripOriginCity')[0] ?? '';
    normalizeChoices();
    // Controlled selects are rendered before serialization, including dependent cities.
    render(); save();
  }
  function action(kind: 'reset'|'build'|'route'|'submit', source: HTMLElement) {
    if (!available(source)) return;
    if (kind === 'build') { ports.build(); return; }
    if (kind === 'route') { if (capture()) ports.route(values.tripRouteSelect); return; }
    if (kind === 'reset') {
      if (!capture()) return;
      values = {...calculatorDefaults}; normalizeChoices(); badStart = badEnd = false;
      // Uncontrolled native date/number nodes retain identity for the currency
      // view and raw browser editing. Reset only this form's three inputs.
      for (const id of ['tripStartDate','tripEndDate','tripTravelers'] as const) controls.get(id)!.value = values[id];
      try { win!.localStorage.removeItem(calculatorDraftKey); setDraft('cleared'); } catch { setDraft('unavailable'); }
      render(); controls.get('tripOriginCountry')?.focus({preventScroll:true}); return;
    }
    save(); render();
    const target = root.querySelector<HTMLElement>('[aria-invalid="true"]') ?? root.querySelector<HTMLElement>('#tripResult');
    target?.focus({preventScroll:true}); target?.scrollIntoView?.({behavior:win!.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});
  }
  function submit(event: Event) { event.preventDefault(); action('submit',form!); }
  const binding: TripCalculatorBinding = {active,retire:owner.retire,save,snapshot:()=>active() && current ? JSON.parse(JSON.stringify(current)) as ReturnType<typeof calculateTripBudget> : null,
    selectRoute(id,reveal=false){if(!active()||typeof id!=='string'||!view!.routes.some(route=>route.id===id)||!capture())return false;values.tripRouteSelect=id;normalizeChoices();if(!render())return false;save();
      if(reveal){const details=root.querySelector<HTMLDetailsElement>('#tripBudgetDetails');if(details)details.open=true;root.scrollIntoView?.({behavior:win!.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});controls.get('tripRouteSelect')?.focus({preventScroll:true});}return true;},
    refresh(raw) { if (!active()) return false; const next = readTripCalculator(raw); if (!next || !capture()) return false; view = next; normalizeChoices(); return render(); }};
  bindings.set(root,binding); form.addEventListener('change',edit,true); form.addEventListener('input',edit,true); form.addEventListener('submit',submit);
  render(); if (focusId) doc.getElementById(focusId)?.focus({preventScroll:true});
  return binding;
}
export function unmountTripCalculator(root: HTMLElement | null) { if (root) bindings.get(root)?.retire(); }
