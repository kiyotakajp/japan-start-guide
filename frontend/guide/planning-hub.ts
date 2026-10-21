import type { Localized } from './content';
import type { PlannerId } from './planning-documents';
import { l } from './reference-model';

export const planningPreviewCount = 6;
export const planningMobilePreviewCount = 3;
export const toolThemes = {
  documents: l('Документы', 'Documents', '書類'),
  study: l('Учёба', 'Study', '学習'),
  life: l('Жизнь в Японии', 'Life in Japan', '日本の暮らし'),
  work: l('Работа и деньги', 'Work & money', '仕事とお金'),
} as const;
export const toolKinds = {
  checklist: l('Чек-лист', 'Checklist', 'チェックリスト'),
  calendar: l('Календарь', 'Calendar', 'カレンダー'),
  guide: l('Инструкция', 'How-to', '手順ガイド'),
  comparison: l('Сравнение', 'Comparison', '比較'),
  practice: l('Практика', 'Practice', '練習'),
  calculator: l('Калькулятор', 'Calculator', '計算ツール'),
  journal: l('Журнал', 'Journal', '記録'),
} as const;
type ToolPreview = { theme: keyof typeof toolThemes; kind: keyof typeof toolKinds; description: Localized; action: Localized };
export const toolPreviews: Record<PlannerId, ToolPreview> = {
  'documents-helper': { theme: 'documents', kind: 'checklist', description: l('Список документов под твою ситуацию.', 'A document checklist for your situation.', '自分の手続きに合う書類を整理。'), action: l('Собрать список', 'Build a checklist', 'リストを作る') },
  'preparation-calendar': { theme: 'documents', kind: 'calendar', description: l('От важной даты — к понятному плану.', 'Turn an important date into a clear plan.', '大切な日から準備を逆算。'), action: l('Наметить сроки', 'Plan the dates', '日程を決める') },
  'urgent-help': { theme: 'life', kind: 'guide', description: l('Первые действия и нужные контакты.', 'First steps and the right contacts.', '最初にすることと相談先。'), action: l('Найти решение', 'Find the next step', '対処法を見る') },
  'after-school': { theme: 'study', kind: 'comparison', description: l('Колледж, вуз или работа: сравни пути.', 'Compare college, university and work.', '専門学校・大学・就職を比較。'), action: l('Сравнить варианты', 'Compare options', '進路を比べる') },
  'everyday-japanese': { theme: 'study', kind: 'practice', description: l('Фразы для банка, врача и собеседования.', 'Useful phrases for everyday situations.', '銀行・病院・面接で使う表現。'), action: l('Начать практику', 'Start practicing', '練習を始める') },
  'work-problems': { theme: 'work', kind: 'guide', description: l('Зарплата, переработки и увольнение.', 'Unpaid wages, overtime and job loss.', '未払い・残業・離職時の対応。'), action: l('Разобрать ситуацию', 'Review your situation', '状況を整理する') },
  'hsp-calculator': { theme: 'documents', kind: 'calculator', description: l('Предварительные баллы и подтверждения.', 'Estimate points and supporting evidence.', '点数の目安と証明資料を確認。'), action: l('Рассчитать баллы', 'Estimate points', '点数を計算') },
  scholarships: { theme: 'study', kind: 'comparison', description: l('Поддержка учёбы: условия и подготовка.', 'Study support, eligibility and preparation.', '学費支援の条件と準備。'), action: l('Посмотреть поддержку', 'Explore support', '支援制度を見る') },
  'study-funding': { theme: 'documents', kind: 'checklist', description: l('Спонсор, доход и подтверждение средств.', 'Sponsor, income and proof of funds.', '支弁者・収入・資金の証明。'), action: l('Подготовить документы', 'Prepare documents', '資料を準備') },
  'rental-help': { theme: 'life', kind: 'guide', description: l('Договор, депозит и спорные ситуации.', 'Contracts, deposits and rental disputes.', '賃貸契約・敷金・トラブル。'), action: l('Разобраться с арендой', 'Understand renting', '賃貸を確認') },
  'student-work': { theme: 'work', kind: 'journal', description: l('Смены, часы и базовая оплата в одном месте.', 'Track shifts, hours and basic pay.', 'シフト・時間・基本給を記録。'), action: l('Открыть журнал', 'Open the journal', '記録を開く') },
  'jlpt-calendar': { theme: 'study', kind: 'calendar', description: l('Регистрация, экзамен и результаты.', 'Registration, exam and results.', '申込・試験・結果の日程。'), action: l('Спланировать экзамен', 'Plan your exam', '受験予定を立てる') },
  'family-life': { theme: 'life', kind: 'guide', description: l('Дети, документы и семейные расходы.', 'Children, documents and family costs.', '子ども・手続き・家族の費用。'), action: l('Открыть семейный план', 'Explore family steps', '家族の準備を見る') },
  'arrival-apps': { theme: 'life', kind: 'guide', description: l('Полезные приложения и ИИ-перевод.', 'Useful apps and AI translation.', '生活アプリとAI翻訳。'), action: l('Выбрать приложения', 'Explore the apps', 'アプリを選ぶ') },
  'income-abroad': { theme: 'work', kind: 'guide', description: l('Зарубежные выплаты, донаты и налоги.', 'Overseas payments, tips and taxes.', '海外収入・投げ銭・税金。'), action: l('Разобраться с доходом', 'Understand your income', '収入を整理する') },
  'japanese-letters': { theme: 'documents', kind: 'guide', description: l('Что пришло в конверте и что делать дальше.', 'Understand your letter and the next step.', '届いた書類の意味と次の行動。'), action: l('Разобрать письмо', 'Understand a letter', '書類を確認する') },
  'pension-help': { theme: 'life', kind: 'guide', description: l('Освобождение, отсрочка и заполнение бланков.', 'Payment relief and application field guides.', '免除・猶予と申請書の書き方。'), action: l('Разобраться с пенсией', 'Understand pension relief', '年金の手続きを確認') },
};
