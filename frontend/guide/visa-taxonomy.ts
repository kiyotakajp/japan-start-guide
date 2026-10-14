import { l } from './reference-model';

export const visaGuideIds = ['visa-basics', 'visa-study-travel', 'visa-work', 'visa-family', 'visa-talent-business', 'visa-permanent', 'visa-documents', 'visa-renewal', 'visa-resident-rules'] as const;
export type VisaGuideId = typeof visaGuideIds[number];
export const visaTopics = {
  study: l('Учёба и поездки', 'Study & visits', '留学・短期滞在'),
  work: l('Работа и бизнес', 'Work & business', '仕事・事業'),
  family: l('Семья', 'Family', '家族'),
  permanent: l('ПМЖ и гражданство', 'Settlement & nationality', '永住・国籍'),
  documents: l('Документы и выбор статуса', 'Documents & status', '書類・資格選び'),
  procedures: l('Процедуры и сроки', 'Procedures & deadlines', '手続き・期限'),
};
export type VisaTopic = keyof typeof visaTopics;
export const isVisaTopic = (value: string): value is VisaTopic => Object.hasOwn(visaTopics, value);
export const visaHubHref = (topic: VisaTopic | 'all' = 'all') => `guide.html#visas${topic === 'all' ? '' : `/${topic}`}`;
export const visaHubCopy = {
  title: l('Визы и документы — по полочкам', 'Visas & documents, clearly organised', 'ビザと在留手続きを整理'),
  intro: l('Выбери свою ситуацию. Внутри — условия, документы, ограничения, порядок действий и ссылки на первоисточники.', 'Choose your situation for requirements, documents, restrictions, practical steps and primary sources.', '状況に合うテーマから、条件・書類・制限・手順と公式情報を確認できます。'),
  all: l('Все визовые темы', 'All visa topics', '在留テーマ一覧'),
  start: l('Не знаешь, с чего начать?', 'Not sure where to start?', '何から始める？'),
  basics: l('Разобраться в статусах', 'Understand residence statuses', '在留資格の違いを読む'),
  note: l('Справочник, не автоматическое одобрение визы. Дата проверки и источники указаны в каждой статье.', 'A reference, not automatic visa approval. Each article lists its review date and sources.', '許可を自動判定するものではありません。確認日と出典は各記事に掲載しています。'),
};
