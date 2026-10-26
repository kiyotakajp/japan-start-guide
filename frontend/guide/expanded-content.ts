import type { Language } from '../lib/i18n';
import type { GuideId, Localized } from './content';
import type { GuideReading } from './reference-model';
import { studyReading } from './study-reference';
import { lifeReading } from './life-reference';
import { workReading } from './work-reference';
import { moneyReading } from './money-guide';
import { visaReading } from './visa-content';
import { practicalReading } from './practical-content';
import { everydayReading } from './everyday-content';

export const guideReading: Record<GuideId, GuideReading> = { ...studyReading, ...lifeReading, ...workReading, 'money-from-russia': moneyReading, ...visaReading, ...practicalReading, ...everydayReading };

// Shared inventory keeps search and translation-completeness checks in sync.
export function readingFields(reading: GuideReading): Localized[] {
  return [reading.intro, reading.topics, ...reading.facts.flatMap(fact => [fact.value, fact.label]),
    ...reading.sections.flatMap(section => [section.title, ...(section.lead ? [section.lead] : []),
      ...(section.rows?.flatMap(row => [row.term, row.text]) ?? []),
      ...(section.table ? [...section.table.headers, ...section.table.rows.flat()] : []),
      ...(section.example ? [section.example] : [])]), ...reading.checklist];
}
export const readingSearchText = (id: GuideId, language: Language) => readingFields(guideReading[id]).map(field => field[language]).join(' ');

export const readingCopy = {
  ru: { overview: 'Главное по теме', contents: 'В этом справочнике', source: 'Основание', example: 'Разбор на примере', next: 'Что делать дальше', checklist: 'Проверь себя', checklistNote: 'Это ориентир подготовки, а не автоматическая проверка права на поступление, работу или въезд.', read: 'Открыть справочник', sections: 'раздела с ответами', documents: 'Файлы для заполнения' },
  en: { overview: 'The essentials', contents: 'In this reference', source: 'Source', example: 'Worked example', next: 'What to do next', checklist: 'Review checklist', checklistNote: 'Preparation guidance, not an automatic assessment of admission, work or entry eligibility.', read: 'Open reference', sections: 'answer sections', documents: 'Editable documents' },
  jp: { overview: 'このテーマの要点', contents: 'このガイドの内容', source: '出典', example: '具体例', next: '次にすること', checklist: '理解を確認', checklistNote: '準備の目安であり、入学・就労・入国資格の自動判定ではありません。', read: '詳しく読む', sections: 'つの解説', documents: '記入用ファイル' },
} as const;
