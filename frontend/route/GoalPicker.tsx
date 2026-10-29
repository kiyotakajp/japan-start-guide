import { useState } from 'react';
import { z } from 'zod';

export const goals = ['study', 'work', 'move', 'travel'] as const;
export type Goal = typeof goals[number];
export const goalCopySchema = z.object({
  goalLegend: z.string(), goalStudy: z.string(), goalStudyHint: z.string(), goalWork: z.string(), goalWorkHint: z.string(),
  goalMove: z.string(), goalMoveHint: z.string(), goalTravel: z.string(), goalTravelHint: z.string(),
});
export type GoalCopy = z.infer<typeof goalCopySchema>;
const copyKeys = {
  study: ['goalStudy', 'goalStudyHint'], work: ['goalWork', 'goalWorkHint'],
  move: ['goalMove', 'goalMoveHint'], travel: ['goalTravel', 'goalTravelHint'],
} as const;
export function GoalPicker({ value, copy, disabled = false, describedBy }: { value: string; copy: GoalCopy; disabled?: boolean; describedBy?: string }) {
  const requested = goals.find(goal => goal === value) ?? '';
  const [selection, setSelection] = useState({ external: requested, chosen: requested });
  // The native form is still the saved-answer model. A user click updates React
  // before the browser's original change event reaches that host. A restore or
  // explicit host edit is synchronized only when its incoming value changes.
  if (selection.external !== requested) setSelection({ external: requested, chosen: requested });
  return <>
    <legend className="site-sr-only">{copy.goalLegend}</legend>
    {goals.map(goal => <label key={goal} className={`route-choice route-goal-card route-goal-card--${goal}`}>
      <input type="radio" name="goal" value={goal} required disabled={disabled} aria-describedby={describedBy || undefined} checked={selection.chosen === goal} onChange={event => {
        if (!disabled && event.currentTarget.checked) setSelection(old => ({ ...old, chosen: goal }));
      }} />
      <span className="route-goal-surface"><span className="route-goal-art" aria-hidden="true">
        <img src={`assets/images/route-goals/${goal}-v1.webp`} width="768" height="512" alt="" decoding="async" /><span className="route-goal-indicator" />
      </span><span className="route-goal-copy"><strong>{copy[copyKeys[goal][0]]}</strong><small>{copy[copyKeys[goal][1]]}</small></span></span>
    </label>)}
  </>;
}
