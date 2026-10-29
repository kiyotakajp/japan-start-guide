import { z } from 'zod';
import { questionIds } from './questionnaire';

/** A presentation of the existing navigation snapshot, never a second questionnaire state. */
export const quizFrameSchema = z.object({
  question: z.enum(questionIds), position: z.number().int().min(1).max(questionIds.length),
  total: z.number().int().min(1).max(questionIds.length), title: z.string(), hint: z.string(), goal: z.string(), disabled: z.boolean(),
  copy: z.object({ question: z.string(), of: z.string(), back: z.string(), next: z.string(), build: z.string(), resume: z.string() }),
}).refine(data => data.position <= data.total, { message: 'Question position exceeds the sequence' });
export type QuizFrameData = z.infer<typeof quizFrameSchema>;

export function QuizProgress({ data }: { data: QuizFrameData }) {
  const text = `${data.copy.question} ${data.position} ${data.copy.of} ${data.total}`;
  return <><div className="route-progress-copy"><span id="routeProgressText">{text}</span><strong id="routeProgressName">{data.question === 'goal' ? '' : data.goal}</strong></div>
    <div className="route-progress" role="progressbar" aria-valuemin={1} aria-valuemax={data.total} aria-valuenow={data.position} aria-labelledby="routeProgressText">
      <span id="routeProgressBar" data-step={data.position} data-quiz-total={data.total} />
    </div><span className="work-progress-percent" aria-hidden="true" hidden={data.question !== 'workTarget'}>{Math.round(data.position / data.total * 100)}%</span></>;
}

export function QuizHeading({ data }: { data: QuizFrameData }) {
  return <><span aria-hidden="true">{String(data.position).padStart(2, '0')}</span><div>
    <h2 id={`quiz-question-${data.question}`} tabIndex={-1}>{data.title}</h2><p id={`quiz-hint-${data.question}`}>{data.hint}</p>
  </div></>;
}

export function QuizActions({ data, onNext, onBack }: { data: QuizFrameData; onNext: () => void; onBack: () => void }) {
  return <><button className="btn btn-secondary" id="routeBack" type="button" hidden={data.position === 1} disabled={data.disabled} onClick={event => {
    if (!data.disabled && data.position > 1 && !event.currentTarget.closest<HTMLFieldSetElement>('fieldset')?.disabled) onBack();
  }}>{data.copy.back}</button><button className="btn btn-primary" id="routeNext" type="button" disabled={data.disabled} onClick={event => {
    if (!data.disabled && !event.currentTarget.closest<HTMLFieldSetElement>('fieldset')?.disabled) onNext();
  }}>{data.position === data.total ? data.copy.build : data.copy.next}</button></>;
}
