import type { Language } from '../lib/i18n';
import { availableTravelControl } from './controls';

export const mapFeedbackKeys = ['loading', 'error', 'retry', 'fit', 'note', 'sources', 'licence'] as const;
export interface MapFeedbackView { language: Language; loading: boolean; failed: boolean; copy: Record<typeof mapFeedbackKeys[number], string> }
export interface MapFeedbackTargets { status: HTMLElement; fit: HTMLElement; note: HTMLElement; sources: HTMLElement; licence: HTMLElement }
export interface MapFeedbackPorts { retry: () => void; fit: () => void }
export interface MapFeedbackBinding { refresh: (raw: unknown) => boolean; active: () => boolean; retire: () => void }
export interface MapFeedbackPresentation { view: MapFeedbackView; targets: MapFeedbackTargets; retry: (source: HTMLElement) => void }
export function readMapFeedback(raw: unknown): MapFeedbackView | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as Record<string, unknown>, copy = value.copy as Record<string, unknown> | undefined;
  if (!['ru', 'en', 'jp'].some(language => language === value.language) || typeof value.loading !== 'boolean' || typeof value.failed !== 'boolean'
    || !copy || mapFeedbackKeys.some(key => typeof copy[key] !== 'string' || (copy[key] as string).length > 12000)) return null;
  return { language: value.language as Language, loading: value.loading, failed: value.failed,
    copy: Object.fromEntries(mapFeedbackKeys.map(key => [key, copy[key]])) as MapFeedbackView['copy'] };
}
// Native hosts retain their identities. React owns their contents; this adapter owns only visibility/events.
export function bindMapFeedback(root: HTMLElement, targets: MapFeedbackTargets, raw: unknown, ports: MapFeedbackPorts,
  live: () => boolean, present: (state: MapFeedbackPresentation | null) => void): MapFeedbackBinding | null {
  let current = readMapFeedback(raw), disposed = false;
  const scope = root.closest('.map-section'), hosts = { ...targets }, nodes = Object.values(hosts);
  if (!current || !scope || !ports || (['fit', 'retry'] as const).some(key => typeof ports[key] !== 'function')
    || nodes.length !== 5 || new Set(nodes).size !== 5 || nodes.some(node => !node?.isConnected || !scope.contains(node) || root.contains(node) || node.contains(root))
    || nodes.some(node => nodes.some(other => node !== other && node.contains(other)))) return null;
  const active = () => !disposed && live() && scope.contains(root) && nodes.every(node => node.isConnected && scope.contains(node));
  const enabled = (source: HTMLElement) => active() && availableTravelControl(source);
  const fit = () => { if (enabled(hosts.fit)) ports.fit(); };
  const retry = (source: HTMLElement) => { if (current?.failed && !current.loading && hosts.status.contains(source) && enabled(source)) ports.retry(); };
  function paint() { hosts.status.hidden = !(current!.loading || current!.failed); present({ view: current!, targets: hosts, retry }); }
  for (const node of nodes) { node.textContent = ''; node.dataset.summaryRoot = ''; }
  hosts.fit.addEventListener('click', fit); paint();
  return {
    active,
    refresh(raw) { if (!active()) return false; const next = readMapFeedback(raw); if (!next) return false; current = next; paint(); return true; },
    retire() { if (disposed) return; disposed = true; hosts.fit.removeEventListener('click', fit); hosts.status.hidden = true; present(null); },
  };
}
