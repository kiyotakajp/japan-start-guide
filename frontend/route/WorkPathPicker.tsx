import { useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { z } from 'zod';
import type { Language } from './languages';

export const workPathId = z.enum(['company', 'ssw', 'transfer', 'hsp', 'baito']);
export type WorkPathId = z.infer<typeof workPathId>;
const link = z.object({ title: z.string(), url: z.string().url().refine(value => new URL(value).protocol === 'https:') });
export const workChoiceSchema = z.object({
  intro: z.string(), lead: z.string(), unknown: z.string(), unknownHint: z.string(), selected: z.string(),
  choose: z.string(), requirements: z.string(), terms: z.string(), glossary: z.array(z.string()), glossarySources: z.array(link),
  items: z.array(z.object({
    id: workPathId, title: z.string(), short: z.string(),
    blocks: z.array(z.object({ key: z.enum(['audience', 'example', 'start', 'caution']), title: z.string(), text: z.string() })),
    requirements: z.array(z.string()), sources: z.array(link),
  })),
});
export type WorkChoiceData = z.infer<typeof workChoiceSchema>;
type Props = { data: WorkChoiceData; language: Language; value: string; compact: boolean; disabled: boolean; onChoose: (value: string) => void };
const copy = {
  ru: { choice: 'Твой выбор', edit: 'Изменить', help: 'Покажем отличия путей и поможем выбрать, исходя из твоей ситуации.' },
  en: { choice: 'Your choice', edit: 'Change', help: 'Compare the routes and find a starting point for your situation.' },
  jp: { choice: '選んだルート', edit: '変更', help: 'ルートの違いを比べ、今の状況に合う出発点を探しましょう。' },
} satisfies Record<Language, { choice: string; edit: string; help: string }>;
const shapes = {
  company: 'M8 7V4h8v3M3 7h18v13H3V7Zm0 5c6 3 12 3 18 0M10 13v3h4v-3',
  ssw: 'M3 21V11l6 3V9l6 3V4h4l2 17H3Zm3-3h1m4 0h1m4 0h1M16 7h3',
  transfer: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8 0a3 3 0 1 0 0-6M2 21v-3a6 6 0 0 1 12 0v3H2Zm15-7a5 5 0 0 1 5 5v2h-5',
  hsp: 'M3 21h18M5 21V13h3v8m3 0V8h3v13m3 0V3h3v18',
  baito: 'm2 9 10-5 10 5-10 5L2 9Zm4 2v6c4 3 8 3 12 0v-6M22 9v8',
  spark: 'm10 3 2.5 6.5L19 12l-6.5 2.5L10 21l-2.5-6.5L1 12l6.5-2.5L10 3Zm9-2v6m-3-3h6',
  audience: 'M5 21V8l7-5 7 5v13H5Zm4-4a3 3 0 0 1 6 0M12 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4',
  example: 'M8 16h8m-7 3h6m-5 3h4M8 16c0-3-3-3-3-7a7 7 0 0 1 14 0c0 4-3 4-3 7M12 5v5l3 2',
  start: 'M12 3a9 9 0 1 0 9 9M12 3v9l6 3M17 3l4 4m-4 0 4-4',
  caution: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v2m0 3v5',
  edit: 'm4 16 12-12 4 4L8 20l-5 1 1-5Zm10-10 4 4',
};
function Icon({ kind, className = 'work-path-icon' }: { kind: keyof typeof shapes; className?: string }) {
  return <span className={className} aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={shapes[kind]} /></svg></span>;
}
function Links({ values }: { values: WorkChoiceData['glossarySources'] }) {
  return <>{values.map(value => <a key={value.url} href={value.url} target="_blank" rel="noopener noreferrer">{value.title}</a>)}</>;
}
function Glossary({ data }: { data: WorkChoiceData }) {
  return <details className="work-glossary"><summary>{data.terms}</summary>{data.glossary.map((line, i) => <p key={i}>{line}</p>)}<Links values={data.glossarySources} /></details>;
}

/** React owns all children. The legacy host only supplies a value and receives explicit choices. */
export function WorkPathPicker({ data, language, value, compact, disabled, onChoose }: Props) {
  const selected = data.items.find(item => item.id === value);
  const [inspection, setInspection] = useState<{ value: string; open: string | null }>({ value, open: selected?.id ?? null });
  // Reset only for a changed answer, never merely for a translation or a host render.
  if (inspection.value !== value) setInspection({ value, open: selected?.id ?? null });
  const summaries = useRef(new Map<string, HTMLElement>()), help = useRef<HTMLButtonElement>(null);
  const [focusRequest, setFocusRequest] = useState<{ id: string | null } | null>(null);
  useLayoutEffect(() => {
    if (!focusRequest) return;
    // Native toggle events may arrive after a quick close → Change click. Reconcile
    // the actual disclosure here too, even if React's previous open prop was true.
    for (const [id, summary] of summaries.current) {
      const disclosure = summary.parentElement;
      if (disclosure instanceof HTMLDetailsElement) disclosure.open = id === focusRequest.id;
    }
    const target = (focusRequest.id ? summaries.current.get(focusRequest.id) : null) ?? help.current;
    target?.focus({ preventScroll: true }); target?.scrollIntoView({ block: 'center', behavior: 'auto' });
  }, [focusRequest]);
  const c = copy[language];
  const choose = (id: string) => { if (!disabled) onChoose(id); };
  // Native <details> changes before React's batched event. Reconcile immediately
  // so opening another route never leaves two cards open in the legacy host.
  const inspect = (id: string, open: boolean) => flushSync(() => setInspection(old => open ? old.open === id ? old : { ...old, open: id } : old.open === id ? { ...old, open: null } : old));
  return <>
    <h3>{data.intro}</h3><p className="work-explorer-intro">{data.lead}</p>
    <div className="work-undecided"><button ref={help} type="button" className="quiz-option" data-quiz-value="undecided" aria-pressed={value === 'undecided'} disabled={disabled} onClick={() => choose('undecided')}>
      {compact ? data.unknown : <><Icon kind="spark" /><span className="work-help-copy"><strong>{data.unknown}</strong><small>{c.help}</small></span></>}
    </button><p>{data.unknownHint}</p></div>
    <p className="work-current-choice" data-work-selection="" role="status" hidden={!selected}>
      {selected && (compact ? `${data.selected}: ${selected.title}` : <><span>{data.selected}:</span><strong>{selected.title}</strong></>)}
    </p>
    <div className="work-explorer-paths">{data.items.map(item => <details key={item.id} className="work-explorer-card" data-work-option={item.id} data-selected={item.id === value} open={inspection.open === item.id}
      onToggle={event => inspect(item.id, event.currentTarget.open)}>
      <summary ref={element => { if (element) summaries.current.set(item.id, element); else summaries.current.delete(item.id); }}><strong>{item.title}</strong><span>{item.short}</span>{!compact && <Icon kind={item.id} />}</summary>
      <div className="work-explorer-body">{item.blocks.map(block => <div key={block.key} className="work-explanation">{!compact && <Icon kind={block.key} className="work-detail-icon" />}<h4>{block.title}</h4><p>{block.text}</p></div>)}
        <details className="work-mini-requirements"><summary>{data.requirements}</summary>{item.requirements.map((line, i) => <p key={i}>{line}</p>)}<div className="work-links"><Links values={item.sources} /></div>
          {!compact && (selected?.id ?? 'company') === item.id && <Glossary data={data} />}
        </details>
        <button type="button" className="quiz-option" data-quiz-value={item.id} aria-pressed={item.id === value} disabled={disabled} onClick={() => choose(item.id)}>{data.choose}</button>
      </div>
    </details>)}</div>
    {compact ? <Glossary data={data} /> : <section className="work-choice-summary">
      <strong className="work-choice-caption"><Icon kind="spark" />{c.choice}</strong>
      <div className="work-choice-detail"><Icon kind={selected?.id ?? 'spark'} /><strong>{selected?.title ?? data.unknown}</strong><small>{selected?.short ?? c.help}</small></div>
      <button type="button" className="work-choice-edit" disabled={disabled} onClick={() => { setInspection({ value, open: selected?.id ?? null }); setFocusRequest({ id: selected?.id ?? null }); }}><Icon kind="edit" className="work-edit-icon" />{c.edit}</button>
    </section>}
  </>;
}
