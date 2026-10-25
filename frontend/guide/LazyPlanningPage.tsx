import { useCallback } from 'react';
import { usePreferences } from '../lib/i18n';
import { l } from './reference-model';
import { plannerTitles, type PlannerId } from './planning-documents';
import { PlanningLayout } from './PlanningLayout';
import { loadPlanningTool } from './planning-loaders';
import { DeferredGuideDetail } from './DeferredGuideDetail';

export function LazyPlanningPage({ id, load = loadPlanningTool }: { id: PlannerId; load?: typeof loadPlanningTool }) {
  const { language } = usePreferences();
  const request = useCallback(() => load(id), [id, load]);
  return <DeferredGuideDetail id={id} title={plannerTitles[id][language]} headingId="guide-planner-heading" load={request}>
    {({ Component, checked, HeadingArt }) => <PlanningLayout id={id} checked={checked} artwork={HeadingArt ? <HeadingArt caption={l('Больше возможностей в Японии', 'More possibilities in Japan', '日本で広がる可能性')[language]}/> : undefined}>
      <Component />
    </PlanningLayout>}
  </DeferredGuideDetail>;
}
