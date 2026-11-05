import { workGuideSchema,workGuideParts } from './work-guide';
import type { WorkGuideActions, WorkGuideData, WorkGuidePatch, WorkGuideSlots, WorkGuideView } from './work-guide';

export interface WorkGuidePorts { paint: () => void; live: () => boolean; busy: () => boolean }
const anchors = new Set(['#work-requirements', '#work-other', '#work-search', '#work-documents', '#work-offer', '#work-more']);
let nextGuideKey = 0;
const bindings = new WeakMap<HTMLElement, WorkGuideBinding>();

/** One lifetime per movable target. The shared result supplies rendering and saving. */
export function bindWorkGuide(host: HTMLElement, owner: HTMLElement, initial: WorkGuideData, actions: WorkGuideActions, ports: WorkGuidePorts) {
  let data = initial, retired = false,suppressSteps=false;
  const key = `work-guide:${++nextGuideKey}`;
  // The initial frame supplies only refs; ResultShell's synchronous first
  // commit populates every slot and prepare() verifies them before returning.
  const slots={} as WorkGuideSlots;
  const attach=Object.fromEntries(workGuideParts.map(key=>[key,(node:HTMLElement|null)=>{if(node)slots[key]=node;else delete slots[key];}])) as WorkGuideView['attach'];
  const attached = () => !retired && ports.live() && host.isConnected && owner.contains(host);
  const editable = () => {
    if (!attached() || !actions.editable() || ports.busy() || host.closest('[inert],.flow-off,fieldset[disabled]')) return false;
    // The existing work-plan proxy may edit its native choice while another
    // screen is visible. That screen's visibility is not a lock on the model.
    // Explicitly hidden guide/ancestor targets, in contrast, remain retired UI.
    for (let ancestor: HTMLElement | null = host; ancestor; ancestor = ancestor.parentElement) {
      if (ancestor.hidden && !ancestor.classList.contains('work-plan-screen')) return false;
    }
    return true;
  };
  const onChange = (patch: WorkGuidePatch) => {
    if (!editable()) return;
    if ('workTarget' in patch) {
      if (!data.paths.items.some(item => item.id === patch.workTarget && !data.excludeTargets.includes(item.id))) return;
      // A retained button cannot carry a stale sector from another selected path.
      actions.onChange({ workTarget: patch.workTarget, workSector: patch.workTarget === data.value.workTarget ? data.value.workSector : 'undecided' });
    } else if (data.value.workTarget === 'ssw' && !data.externalSectorPicker && data.sectorOptions.some(([id]) => id === patch.workSector)) {
      const control = slots.requirements?.querySelector<HTMLSelectElement>('[data-work-sector]');
      if (!control || control.disabled || control.closest('fieldset[disabled]')) return;
      actions.onChange({ workSector: patch.workSector });
    }
  };
  const navigate = (event: Event) => {
    const view = host.ownerDocument.defaultView;
    if (!view || !attached() || event.defaultPrevented || !(event.target instanceof view.Element)) return;
    if (event instanceof view.MouseEvent && (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
    const link = event.target.closest('a'), hash = link?.getAttribute('href');
    if (!hash || !anchors.has(hash) || !owner.contains(link)) return;
    const target = Object.values(slots).find(target => target&&'#' + target.id === hash);
    if (!target || !owner.contains(target)) return;
    event.preventDefault();
    if (target.tagName === 'DETAILS') (target as HTMLDetailsElement).open = true;
    (target.querySelector<HTMLElement>('summary') ?? target).focus();
    target.scrollIntoView({ block: 'start', behavior: 'auto' });
  };
  owner.addEventListener('click', navigate);
  const binding = {
    prepare(){if(workGuideParts.some(key=>!slots[key]))throw Error('Work guide JSX targets were not committed');},
    snapshot(): WorkGuideView { return { key, host, slots, attach,data, disabled: retired || !actions.editable() || ports.busy(),suppressed:suppressSteps?['steps']:[], onChange }; },
    inWorkPlan(value:boolean){if(retired||suppressSteps===value)return false;suppressSteps=value;ports.paint();return true;},
    update(value: unknown) {
      if (!attached()) return false;
      const next = workGuideSchema.parse(value);
      if (next.language !== data.language) throw Error('Work guide language changed without replacing the cohort');
      data = next; ports.paint(); return true;
    },
    searchCity(text: string) { if (!attached()) return false; data = { ...data, searchCity: text }; ports.paint(); return true; },
    retire() {
      if (retired) return; retired = true; owner.removeEventListener('click', navigate);
      // Compatibility consumers can adopt whole JSX targets without using the
      // work-plan controller. Return only these recorded nodes before React's
      // parent-child teardown, including the detached unused steps section.
      for(const key of workGuideParts){const target=slots[key];if(target&&target.parentNode!==host)host.append(target);}
      if (bindings.get(host) === binding) bindings.delete(host);
    },
  };
  bindings.set(host, binding); return binding;
}
export type WorkGuideBinding = ReturnType<typeof bindWorkGuide>;
export function workGuideFor(host: HTMLElement) { return bindings.get(host); }
