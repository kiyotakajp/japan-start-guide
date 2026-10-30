import { catalogueViewSchema, catalogueComparisonSchema } from './result-catalogue';
import type { CatalogueView, CatalogueComparison, ResultCatalogueData } from './result-catalogue';
import type { ResultCatalogueProps } from './ResultCatalogue';

export interface ResultCatalogueActions { onChoose: (id: string) => void; busy: () => boolean }
export interface ResultCatalogueBinding {
  view: (value: unknown) => boolean; fold: (label: string) => boolean; lock: (busy: boolean) => boolean;
  comparison: (value: unknown, onToggle: (id: string, checked: boolean) => void) => boolean;
}
const bindings = new WeakMap<HTMLElement, ResultCatalogueBinding>(), retiredHosts = new WeakSet<HTMLElement>();
export const resultCatalogueFor = (host: Element | null) => host ? bindings.get(host as HTMLElement) ?? null : null;
export const resultCatalogueRetired = (host: HTMLElement) => retiredHosts.has(host);

/** Shared view lifecycle for the result cohort and the standalone compatibility API.
 * No matching, price/date calculation, answers or browser/account writes live here. */
export function bindResultCatalogue(host: HTMLElement, data: ResultCatalogueData, actions: ResultCatalogueActions, ports: { paint: () => void; live: () => boolean; busy: () => boolean }) {
  if (retiredHosts.has(host) || bindings.has(host)) throw Error('Catalogue target already used');
  let retired = false, view: CatalogueView = { folded: false, more: '', schoolLayout: false, selected: '', confirmed: false, busy: actions.busy() };
  let comparison: CatalogueComparison | null = null, toggle = (_id: string, _checked: boolean) => {};
  const live = () => !retired && host.isConnected && ports.live() && !host.closest('[inert],fieldset[disabled]');
  const busy = () => view.busy || actions.busy() || ports.busy();
  const onChoose = (id: string) => { if (live() && !busy() && data.cards.some(card => card.id === id && card.selectable)) actions.onChoose(id); };
  const onCompare = (id: string, checked: boolean) => {
    if (live() && !busy() && comparison?.available.includes(id) && data.cards.some(card => card.id === id && card.selectable) && (!checked || comparison.selected.includes(id) || comparison.selected.length < 3)) toggle(id, checked);
  };
  const binding: ResultCatalogueBinding = {
    view(value) { if (retired) return false; const patch = catalogueViewSchema.parse(value); view = { folded: patch.folded ?? view.folded, more: patch.more ?? view.more, schoolLayout: patch.schoolLayout ?? view.schoolLayout, selected: patch.selected ?? view.selected, confirmed: patch.confirmed ?? view.confirmed, busy: patch.busy ?? view.busy }; ports.paint(); return true; },
    fold(label) { return binding.view({ folded: true, more: label }); },
    lock(value) { return binding.view({ busy: value }); },
    comparison(value, callback) { if (retired) return false; comparison = catalogueComparisonSchema.parse(value); toggle = callback; ports.paint(); return true; },
  };
  bindings.set(host, binding);
  return {
    binding,
    snapshot(): ResultCatalogueProps { return { data, view: { ...view, busy: busy() }, comparison, onChoose, onCompare }; },
    retire() { retired = true; toggle = () => {}; comparison = null; retiredHosts.add(host); if (bindings.get(host) === binding) bindings.delete(host); },
  };
}
export type ResultCatalogueController = ReturnType<typeof bindResultCatalogue>;
