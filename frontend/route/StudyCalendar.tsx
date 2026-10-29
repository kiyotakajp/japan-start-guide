import { z } from 'zod';
import { resultHref } from './ResultIntroduction';

const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const calendarDuration = z.union([z.literal(12), z.literal(15), z.literal(18), z.literal(21), z.literal(24)]);
export const studyCalendarModelSchema = z.object({ end: month, april: month, gap: z.number().int().min(0).max(11), shorter: calendarDuration.nullable() });
export const studyCalendarSchema = z.object({
  language: z.enum(['ru', 'en', 'jp']), model: studyCalendarModelSchema.nullable(), source: z.string(),
  copy: z.object({ calendar: z.string(), finish: z.string(), intake: z.string(), gap: z.string(), months: z.string(), warning: z.string(), aligned: z.string(), deadlines: z.string(), shorter: z.string(), availability: z.string(), apply: z.string(), dates: z.string(), timetable: z.string() }),
});
export type StudyCalendarData = z.infer<typeof studyCalendarSchema>;

/** Presentation only. Period boundaries, intake gaps and alternatives come from the existing calendar model. */
export function StudyCalendar({ data, onDuration }: { data: StudyCalendarData; onDuration: (months: number) => void }) {
  const { model, copy: c, language } = data; if (!model) return null;
  const locale = language === 'jp' ? 'ja-JP' : language === 'en' ? 'en-US' : 'ru-RU';
  const date = (value: string) => new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long' }).format(new Date(`${value}-01T12:00:00`));
  const source = resultHref(data.source, false);
  return <><h4>{c.calendar}</h4><dl className="route-path-dates">
    {[[c.finish, date(model.end)], [c.intake, date(model.april)], [c.gap, `${model.gap} ${c.months}`]].map(([label, text], index) => <div key={index}><dt>{label}</dt><dd>{text}</dd></div>)}
    </dl><p>{model.gap ? c.warning : c.aligned}</p><p>{c.deadlines}</p>
    {model.shorter !== null && model.gap > 0 && <><p>{c.shorter}: {model.shorter} {c.months}. {c.availability}</p>
      <button type="button" className="btn btn-secondary" data-calendar-duration={model.shorter} onClick={event => {
        if (!event.currentTarget.disabled && !event.currentTarget.closest<HTMLFieldSetElement>('fieldset')?.disabled && model.shorter !== null) onDuration(model.shorter);
      }}>{c.apply} · {model.shorter} {c.months}</button></>}
    <details><summary>{c.finish}</summary><p>{c.dates}</p></details>
    {source ? <a href={source} target="_blank" rel="noopener noreferrer">{c.timetable}</a> : <span>{c.timetable}</span>}</>;
}

export const studyTimelineSchema = z.object({ title: z.string(), note: z.string(), stages: z.array(z.object({ title: z.string(), note: z.string() })).min(1).max(24) });
export type StudyTimelineData = z.infer<typeof studyTimelineSchema>;
export function StudyTimeline({ data }: { data: StudyTimelineData }) {
  return <><h3>{data.title}</h3><p>{data.note}</p><ol>{data.stages.map((stage, index) => <li key={index}><span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span><div><h4>{stage.title}</h4><p>{stage.note}</p></div></li>)}</ol></>;
}
