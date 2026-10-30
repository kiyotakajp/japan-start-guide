import { createPortal } from 'react-dom';
import { z } from 'zod';
import { ResultHeading, ResultFacts, ResultReasons, ResultSource, resultIntroductionSchema } from './ResultIntroduction';
import type { ResultIntroductionData } from './ResultIntroduction';
import { SaveControls, saveControlsSchema } from './SaveControls';
import type { SaveControlsData } from './SaveControls';
import type { SaveFeedbackState } from './save-feedback';
import { ResultStudyOptions } from './ResultStudyOptions';
import type { ResultStudyOptionsActions } from './ResultStudyOptions';
import type { ResultStudyOptionsData } from './result-study-options';

export const resultShellSchema = z.object({ introduction: resultIntroductionSchema, save: saveControlsSchema })
  .refine(data => data.introduction.language === data.save.language, 'Result and save controls must use one language');
export interface ResultIntroductionSlots { heading: HTMLElement; facts: HTMLElement; reasons: HTMLElement; source: HTMLElement }
export interface ResultSaveView { host: HTMLElement; data: SaveControlsData; state: SaveFeedbackState; onSave: () => void; onRestart: () => void }
export interface ResultStudyOptionsView extends ResultStudyOptionsActions { host: HTMLElement; data: ResultStudyOptionsData; disabled: boolean }

/** One render tree; native layout/print code may move whole portal targets only. */
export function ResultShell({ introduction, slots, save, options = null }: { introduction: ResultIntroductionData | null; slots: ResultIntroductionSlots | null; save: ResultSaveView | null; options?: ResultStudyOptionsView | null }) {
  return <>
    {introduction && slots && <>
      {createPortal(<ResultHeading data={introduction} />, slots.heading, 'heading')}
      {createPortal(<ResultFacts facts={introduction.facts} language={introduction.language} />, slots.facts, 'facts')}
      {createPortal(<ResultReasons data={introduction} />, slots.reasons, 'reasons')}
      {createPortal(<ResultSource data={introduction} />, slots.source, 'source')}
    </>}
    {save && createPortal(<SaveControls state={save.state} data={save.data} onSave={save.onSave} onRestart={save.onRestart} />, save.host, 'save')}
    {options && createPortal(<ResultStudyOptions data={options.data} disabled={options.disabled} onChoose={options.onChoose} onJapanese={options.onJapanese} />, options.host, 'study-options')}
  </>;
}
