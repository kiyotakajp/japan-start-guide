import { useState } from 'react';
import { flushSync } from 'react-dom';
import { z } from 'zod';

export const sectorIds = ['care', 'cleaning', 'accommodation', 'food', 'linen', 'construction', 'manufacturing', 'shipbuilding', 'autorepair', 'foodproduction', 'wood', 'aviation', 'driving', 'rail', 'warehouse', 'agriculture', 'fishery', 'forestry', 'recycling'] as const;
const sectorSchema = z.object({
  id: z.enum(sectorIds), title: z.string(), example: z.string(), flag: z.string().nullable(),
  paragraphs: z.array(z.object({ text: z.string(), caution: z.boolean() })),
  url: z.string().url().refine(value => { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password; }),
});
export const sectorChoiceSchema = z.object({
  intro: z.string(), unknown: z.string(), selected: z.string(), reviewed: z.string(), choose: z.string(), official: z.string(),
  groups: z.array(z.object({ id: z.enum(['group-0', 'group-1', 'group-2', 'group-3']), title: z.string(), items: z.array(sectorSchema) })).max(4),
}).superRefine((data, context) => {
  const groups = data.groups.map(group => group.id), ids = data.groups.flatMap(group => group.items.map(item => item.id));
  if (new Set(groups).size !== groups.length || new Set(ids).size !== ids.length) context.addIssue({ code: 'custom', message: 'Duplicate SSW group or field' });
});
export type SectorChoiceData = z.infer<typeof sectorChoiceSchema>;
export function WorkSectorPicker({ data, value, disabled, onChoose }: { data: SectorChoiceData; value: string; disabled: boolean; onChoose: (value: string) => void }) {
  const selectedGroup = data.groups.find(group => group.items.some(item => item.id === value));
  const selected = selectedGroup?.items.find(item => item.id === value);
  const [inspection, setInspection] = useState<{ value: string; group: string | null; cards: Record<string, string | null> }>({ value, group: selectedGroup?.id ?? null, cards: selectedGroup && selected ? { [selectedGroup.id]: selected.id } : {} });
  if (inspection.value !== value) setInspection(selectedGroup && selected ? { ...inspection, value, group: selectedGroup.id, cards: { ...inspection.cards, [selectedGroup.id]: selected.id } } : { ...inspection, value });
  const inspectGroup = (id: string, open: boolean) => flushSync(() => setInspection(old => open ? old.group === id ? old : { ...old, group: id } : old.group === id ? { ...old, group: null } : old));
  const inspectCard = (group: string, id: string, open: boolean) => flushSync(() => setInspection(old => {
    if (open && old.cards[group] !== id) return { ...old, cards: { ...old.cards, [group]: id } };
    if (!open && old.cards[group] === id) return { ...old, cards: { ...old.cards, [group]: null } };
    return old;
  }));
  const choose = (id: string) => { if (!disabled) onChoose(id); };
  return <>
    <p className="work-explorer-intro">{data.intro}</p>
    <div className="work-undecided"><button type="button" className="quiz-option" data-quiz-value="undecided" aria-pressed={value === 'undecided'} disabled={disabled} onClick={() => choose('undecided')}>{data.unknown}</button></div>
    <p className="work-current-choice" data-work-selection="" role="status" hidden={!selected}>{selected ? `${data.selected}: ${selected.title}` : ''}</p>
    <p className="work-reviewed">{data.reviewed}</p>
    <div className="work-field-groups">{data.groups.map(group => <details key={group.id} className="work-field-group" data-work-option={group.id} data-selected="false" open={inspection.group === group.id} onToggle={event => {
      if (event.target === event.currentTarget) inspectGroup(group.id, event.currentTarget.open);
    }}>
      <summary>{group.title} · {group.items.length}</summary><div className="work-field-list">{group.items.map(item => <details key={item.id} className="work-explorer-card" data-work-option={item.id} data-selected={value === item.id} open={inspection.cards[group.id] === item.id} onToggle={event => {
        if (event.target === event.currentTarget) inspectCard(group.id, item.id, event.currentTarget.open);
      }}>
        <summary><strong>{item.title}</strong><span>{item.example}</span>{item.flag && <small className="work-field-flag">{item.flag}</small>}</summary>
        <div className="work-explorer-body">{item.paragraphs.map((paragraph, index) => <p key={index} className={paragraph.caution ? 'work-caution' : undefined}>{paragraph.text}</p>)}
          <a href={item.url} target="_blank" rel="noopener noreferrer">{data.official}</a>
          <button type="button" className="quiz-option" data-quiz-value={item.id} aria-pressed={value === item.id} disabled={disabled} onClick={() => choose(item.id)}>{data.choose}</button>
        </div>
      </details>)}</div>
    </details>)}</div>
  </>;
}
