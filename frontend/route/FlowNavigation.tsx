import { z } from 'zod';

export const flowNavigationSchema = z.object({
  journey: z.boolean(), progress: z.string(), back: z.string(), restart: z.string(),
  steps: z.array(z.object({ title: z.string(), buttonTitle: z.string(), target: z.enum(['school', 'dates', 'study', 'work', 'housing', 'plan', '']) })).min(2).max(8),
  next: z.array(z.string()),
});
export const flowViewSchema = z.object({ current: z.number().int().nonnegative(), busy: z.boolean(), heading: z.string(), hint: z.string() });
export type FlowNavigationData = z.infer<typeof flowNavigationSchema>;
export type FlowView = z.infer<typeof flowViewSchema>;
interface Props { data: FlowNavigationData; view: FlowView; onNavigate: (index: number) => void }

export function FlowSteps({ data, view, onNavigate }: Props) {
  return <>{data.steps.map((step, index) => <button key={index} type="button" data-flow-step={index} data-flow-target={step.target}
    aria-current={index === view.current ? 'step' : undefined} aria-label={data.journey ? `${index + 1}. ${step.title}` : undefined}
    disabled={view.busy} onClick={() => { if (!view.busy) onNavigate(index); }}>
    {data.journey ? <><span className="flow-step-number" aria-hidden="true">{index + 1}</span><span className="flow-step-label">{step.title}</span></> : `${index + 1}. ${step.buttonTitle}`}
  </button>)}</>;
}
export function FlowControls({ data, view, onNavigate, onRestart }: Props & { onRestart: () => void }) {
  const last = data.steps.length - 1;
  return <><button type="button" className="flow-edit" hidden={view.current === last} disabled={view.busy} onClick={() => { if (!view.busy && view.current !== last) onRestart(); }}>{data.restart}</button>
    <button type="button" className="btn btn-secondary" data-flow-back hidden={view.current === 0} disabled={view.busy} onClick={() => { if (!view.busy && view.current > 0) onNavigate(view.current - 1); }}>{data.back}</button>
    <button type="button" className="btn btn-primary" data-flow-next hidden={view.current === last} disabled={view.busy} onClick={() => { if (!view.busy && view.current < last) onNavigate(view.current + 1); }}>{data.next[view.current] ?? ''}</button></>;
}
