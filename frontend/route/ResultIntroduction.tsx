import { z } from 'zod';
import type { Language } from './languages';

export const factKeys = ['date', 'city', 'budget', 'context'] as const;
const fact = z.object({ label: z.string(), value: z.string() });
export const resultFactsSchema = z.object({ date: fact, city: fact, budget: fact, context: fact });
export const resultFactPatchSchema = z.object({ date: z.string().optional(), city: z.string().optional(), budget: z.string().optional(), context: z.string().optional() }).strict();
export type ResultFactPatch = z.infer<typeof resultFactPatchSchema>;
export const resultIntroductionSchema = z.object({
  language: z.enum(['ru', 'en', 'jp']),
  copy: z.object({ resultKicker: z.string(), scoreLabel: z.string(), scoreHint: z.string(), why: z.string(), nextActions: z.string(), source: z.string() }),
  recommendation: z.object({ title: z.string(), summary: z.string(), reasons: z.array(z.string()), actions: z.array(z.tuple([z.string(), z.string()])) }),
  facts: resultFactsSchema,
  source: z.tuple([z.string(), z.string()]),
});
export type ResultIntroductionData = z.infer<typeof resultIntroductionSchema>;

/** Allow existing local .html routes/anchors and credential-free HTTPS sources, never executable schemes. */
export function resultHref(value: string, local = true): string | null {
  if (!value || /[\s\\\u0000-\u001f\u007f]/.test(value)) return null;
  if (local && (/^[a-z][a-z0-9-]*\.html(?:[?#].*)?$/i.test(value) || /^#[a-z][a-z0-9_-]*$/i.test(value))) return value;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

// Four independent roots keep their existing layout/print hosts movable by the legacy flow.
// Only these components own the hosts' children; no HTML strings or price/date formulas.
export function ResultHeading({ data }: { data: ResultIntroductionData }) {
  const { copy: c, recommendation: rec } = data;
  return <><div><span className="route-result-kicker">{c.resultKicker}</span><h2>{rec.title}</h2><p className="route-result-summary">{rec.summary}</p></div>
    <div className="route-score"><span>{c.scoreLabel}</span><strong>3 / 3</strong><progress className="route-score-progress" max={100} value={100} aria-label={c.scoreLabel} /><small>{c.scoreHint}</small></div></>;
}
export function ResultFacts({ facts, language }: { facts: ResultIntroductionData['facts']; language: Language }) {
  return <>{factKeys.map(key => {
    const item = facts[key];
    return <div key={key} className="route-fact" data-result-fact={key}><span>{item.label}</span><strong>{item.value}</strong>
      {key === 'budget' && /[¥￥円]|\bJPY\b/.test(item.value) && <button type="button" className="visitor-price" onClick={event => {
        window.dispatchEvent(new CustomEvent('jsg:convert-yen', { detail: { text: item.value, trigger: event.currentTarget } }));
      }}>{{ ru: 'В другой валюте', en: 'In another currency', jp: '他の通貨で' }[language]}</button>}
    </div>;
  })}</>;
}
export function ResultReasons({ data }: { data: ResultIntroductionData }) {
  const { copy: c, recommendation: rec } = data;
  return <><section className="route-reasons"><h3>{c.why}</h3><ul>{rec.reasons.map((reason, index) => <li key={index}>{reason}</li>)}</ul></section>
    <section className="route-next"><h3>{c.nextActions}</h3><ol>{rec.actions.map(([title, rawHref], index) => {
      const href = resultHref(rawHref);
      return <li key={index}>{href ? <a href={href}><span>{title}</span><b aria-hidden="true">→</b></a> : <span>{title}</span>}</li>;
    })}</ol></section></>;
}
export function ResultSource({ data }: { data: ResultIntroductionData }) {
  const [label, rawHref] = data.source, href = resultHref(rawHref, false);
  return <>{data.copy.source}{' '}{href ? <a href={href} target="_blank" rel="noopener noreferrer">{label} ↗</a> : label}</>;
}
