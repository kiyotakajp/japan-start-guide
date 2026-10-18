import type { Guide, GuideId, Localized } from './content';
import { l, type GuideReading, type ReferenceSection, type ReferenceSource } from './reference-model';

export const practicalIds = ['salary', 'tax-calendar', 'insurance-pension', 'attendance', 'changing-jobs', 'leaving-japan'] as const;
export type PracticalId = typeof practicalIds[number];
export const isPracticalId = (id: string): id is PracticalId => (practicalIds as readonly string[]).includes(id);
export const practicalChecked = '2026-10-15';
const s = (title: string, url: string): ReferenceSource => ({ title, url });
export const practicalSources = {
  payroll: s('NTA · Withholding tax, 2026', 'https://www.nta.go.jp/english/taxes/withholing/index.htm'),
  labour: s('MHLW · Foreign workers: labour conditions', 'https://www.mhlw.go.jp/content/001199834.pdf'),
  refund: s('NTA · Refund returns', 'https://www.nta.go.jp/english/taxes/individual/12009.htm'),
  residentTax: s('Shinjuku · Resident tax', 'https://www.foreign.city.shinjuku.lg.jp/en/kurashi/jyuminzei/'),
  declaration: s('Shinjuku · Income declaration', 'https://www.city.shinjuku.lg.jp/shinsei/shinsei_00022.html'),
  taxDeparture: s('NTA · Leaving Japan', 'https://www.nta.go.jp/english/taxes/individual/12004.htm'),
  pension: s('Japan Pension Service · Enrollment', 'https://www.nenkin.go.jp/international/english/japanese-system/nationalpension/np_enroll.html'),
  pensionJob: s('Japan Pension Service · Employment / retirement', 'https://www.nenkin.go.jp/international/english/scene/job/index.html'),
  employee: s('Japan Pension Service · Foreign employees', 'https://www.nenkin.go.jp/service/kounen/tekiyo/hihokensha1/gaikokujinkoyou.html'),
  student: s('Japan Pension Service · Student postponement', 'https://www.nenkin.go.jp/service/kokunen/menjo/20150514.html'),
  studentYear: s('Japan Pension Service · Annual student application', 'https://www.nenkin.go.jp/section/faq/kokunen/nonjapanesepeople/student.html'),
  exemption: s('Japan Pension Service · Exemption / postponement', 'https://www.nenkin.go.jp/international/english/japanese-system/nationalpension/np_exemption.html'),
  health: s('Shinjuku · National Health Insurance enrollment', 'https://www.city.shinjuku.lg.jp/shinsei/shinsei_00322.html'),
  healthProof: s('MHLW · Proof of health coverage', 'https://www.mhlw.go.jp/stf/newpage_50657.html'),
  continuation: s('Kyokai Kenpo · Voluntary continuation', 'https://www.kyoukaikenpo.or.jp/benefit/voluntary_continuation/index.html'),
  continuationTerms: s('Kyokai Kenpo · Eligibility and deadline', 'https://www.kyoukaikenpo.or.jp/g6/cat650/r315/'),
  attendance: s('JASSO · Study and part-time work', 'https://www.studyinjapan.go.jp/en/work-in-japan/part-time-jobs/'),
  residence: s('JASSO · Status of residence', 'https://studyinjapan.go.jp/en/life/residing-in-japan/'),
  notifications: s('ISA · Employer / school notifications', 'https://www.moj.go.jp/isa/applications/guide/shozokunikansuru.html'),
  noticeForm: s('ISA · Notification instructions', 'https://www.moj.go.jp/isa/content/001361043.pdf'),
  separation: s('MHLW · Employment separation documents', 'https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/koyou_roudou/koyou/jigyounushi/page06.html'),
  living: s('ISA · Living and working guidebook', 'https://www.moj.go.jp/isa/guidebook_all.html'),
  bank: s('FSA · Bank accounts for foreign residents', 'https://www.fsa.go.jp/en/user/livinginjapan.html'),
  withdrawal: s('Japan Pension Service · Lump-sum withdrawal', 'https://www.nenkin.go.jp/international/english/japanese-system/benefit/payment.html'),
  withdrawalForm: s('Japan Pension Service · Conditions and consequences', 'https://www.nenkin.go.jp/international/english/japanese-system/benefit/payment.files/A.pdf'),
};
export interface PracticalEntry {
  id: PracticalId; title: Localized; summary: Localized; topics: Localized;
  checked?: string;
  facts: GuideReading['facts']; sections: ReferenceSection[]; checklist: Localized[]; related: GuideId[];
}
export const row = (term: Localized, text: Localized) => ({ term, text });
export const fact = (value: Localized, label: Localized) => ({ value, label });
export const asPracticalReading = (e: PracticalEntry): GuideReading => ({ ...e, checked: e.checked ?? practicalChecked, intro: e.summary });
export const asPracticalGuide = (e: PracticalEntry): Guide => ({
  id: e.id, category: 'practical', image: `assets/images/guide/${e.id}-v3.webp`, checked: e.checked ?? practicalChecked,
  title: e.title, summary: e.summary, audience: l('Для учёбы, работы и жизни в Японии', 'For study, work and life in Japan', '留学・仕事・日本での生活に'),
  steps: e.checklist.map((text, i) => ({ title: l(`Шаг ${i + 1}`, `Step ${i + 1}`, `ステップ${i + 1}`), text })),
  detail: { title: l('Как использовать этот материал', 'Using this guide', 'このガイドの使い方'), text: l('Прочитай нужные разделы, заполни инструмент своими данными и сохрани выбранные дела. Даты в планировщике — твой план, а не подтверждение официального срока. Документы, My Number и банковские реквизиты сюда загружать не нужно.', 'Read the relevant sections, enter your own figures and save selected tasks. Planner dates are your plan, not confirmation of a statutory deadline. Do not upload documents, My Number or bank details.', '必要な解説を読み、自分の数値を入力し、選んだタスクを保存できます。計画の日付は法定期限の確認にはなりません。書類・マイナンバー・銀行情報のアップロードは不要です。') },
  caution: l('Общая информация, не индивидуальная налоговая, юридическая или страховая консультация. Правила и право на льготы зависят от твоей ситуации. Дата проверки указана выше; суммы, документы и сроки из личного уведомления имеют приоритет.', 'General information, not individual tax, legal or insurance advice. Rules and eligibility depend on your circumstances. The review date is above; use the amounts, documents and deadlines in your own official notice.', '一般情報であり個別の税務・法律・保険相談ではありません。条件や給付資格は状況によります。確認日は上記のとおりです。金額・書類・期限は本人宛ての正式な通知で確認してください。'),
  sources: [...new Map(e.sections.flatMap(x => x.sources).map(x => [x.url, x])).values()], related: e.related,
  action: { title: l('Мои дела', 'My tasks', 'やること'), href: 'account.html#tasks' },
});
