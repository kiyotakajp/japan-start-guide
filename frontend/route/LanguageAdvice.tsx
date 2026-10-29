import { z } from 'zod';

const action = z.enum(['school', 'skip', 'english']);
export type PreparationAction = z.infer<typeof action>;
const source = z.object({ title: z.string(), url: z.string().url().refine(value => { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password; }) });
export const languageAdviceSchema = z.object({
  kind: z.enum(['hidden', 'target', 'required', 'optional']), disabled: z.boolean(), title: z.string().nullable(),
  target: z.object({ title: z.string(), note: z.string() }).nullable(), warning: z.string().nullable(),
  explanation: z.string().nullable(), lead: z.string().nullable(), details: z.array(z.string()), detailsLabel: z.string(),
  actions: z.array(z.object({ value: action, title: z.string(), primary: z.boolean(), pressed: z.boolean().nullable() })),
  status: z.string().nullable(), links: z.array(source),
}).refine(data => data.kind !== 'required' || !data.actions.some(item => item.value === 'skip'), 'Required preparation cannot offer a bypass');
export type LanguageAdviceData = z.infer<typeof languageAdviceSchema>;
export function LanguageAdvice({ data, onChoose }: { data: LanguageAdviceData; onChoose: (value: PreparationAction) => void }) {
  if (data.kind === 'hidden') return null;
  const target = data.target && <div className="route-study-language-target" data-study-language-target="N1"><strong>{data.target.title}</strong><p>{data.target.note}</p></div>;
  if (data.kind === 'target') return target;
  const links = <>{data.links.map(link => <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer">{link.title}</a>)}</>;
  const controls = <div className="route-path-actions">{data.actions.map(item =>
    <button key={item.value} type="button" className={`btn ${item.primary ? 'btn-primary' : 'btn-secondary'}`} data-language-path={item.value} disabled={data.disabled}
      aria-pressed={item.pressed ?? undefined} aria-describedby={data.warning && item.value === 'school' ? 'routeLanguageRequirement' : undefined} onClick={() => { if (!data.disabled) onChoose(item.value); }}>{item.title}</button>
  )}</div>;
  return <>
    {data.title && <h3>{data.title}</h3>}
    {data.warning && <p id="routeLanguageRequirement" className="route-language-error" role="status">{data.warning}</p>}
    {target}
    {data.explanation && <p>{data.explanation}</p>}
    {data.lead && <p>{data.lead}</p>}
    {data.kind === 'optional' && <details className="flow-details"><summary>{data.detailsLabel}</summary>{data.details.map((text, i) => <p key={i}>{text}</p>)}<div className="route-path-sources">{links}</div></details>}
    {controls}
    {data.status && <p className="route-path-status">{data.status}</p>}
    {data.kind === 'required' && links}
  </>;
}
