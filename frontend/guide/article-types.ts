import type { Guide } from './content';
import type { GuideSaveStatus } from './useGuideSaves';

export type GuideArticleProps = { guide: Guide; status: GuideSaveStatus; onSave: () => void };
