import type { Guide, GuideId, Localized } from './content';
import { l, type GuideReading, type ReferenceSource, type ReferenceSection } from './reference-model';
import type { VisaGuideId, VisaTopic } from './visa-taxonomy';

export const visaChecked = '2026-10-14';
const s = (title: string, url: string): ReferenceSource => ({ title, url });
export const visaSources = {
  statuses: s('ISA · Перечень статусов пребывания', 'https://www.moj.go.jp/isa/content/001425123.pdf'),
  overview: s('MOFA · Work or long-term stay', 'https://www.mofa.go.jp/j_info/visit/visa/long/index.html'),
  faq: s('MOFA · Visa FAQ', 'https://www.mofa.go.jp/j_info/visit/visa/faq.html'),
  student: s('MOFA · Student', 'https://www.mofa.go.jp/j_info/visit/visa/long/visa6.html'),
  tourist: s('Посольство Японии · Документы на визу', 'https://www.ru.emb-japan.go.jp/itpr_ru/documents.html'),
  russiaFaq: s('Посольство Японии · Визовые вопросы', 'https://www.ru.emb-japan.go.jp/itpr_ru/FAQ.html'),
  forms: s('Посольство Японии · Бланки документов', 'https://www.ru.emb-japan.go.jp/itpr_ru/template.html'),
  culture: s('MOFA · Cultural activities', 'https://www.mofa.go.jp/j_info/visit/visa/long/visa5.html'),
  training: s('MOFA · Training', 'https://www.mofa.go.jp/j_info/visit/visa/long/visa8.html'),
  engineer: s('ISA · 技術・人文知識・国際業務', 'https://www.moj.go.jp/isa/applications/status/gijinkoku.html'),
  comparison: s('ISA · 技人国 / 特定技能', 'https://www.moj.go.jp/isa/content/001452975.pdf'),
  ssw: s('ISA · Specified Skilled Worker', 'https://www.ssw.go.jp/en/about/visa/'),
  transfer: s('MOFA · Intra-company transferee', 'https://www.mofa.go.jp/j_info/visit/visa/long/visa2.html'),
  business: s('ISA · Business Manager: revised requirements', 'https://www.moj.go.jp/isa/applications/resources/10_00237.html'),
  businessRules: s('ISA · Business Manager: requirements (PDF)', 'https://www.moj.go.jp/isa/content/001448584.pdf'),
  hsp: s('ISA · Highly skilled professionals Q&A', 'https://www.moj.go.jp/isa/applications/resources/newimmiact_3_qa.html'),
  jfind: s('MOFA · J-Find', 'https://www.mofa.go.jp/ca/fna/page22e_001037.html'),
  nomad: s('MOFA · Digital Nomad', 'https://www.mofa.go.jp/ca/fna/pagewe_000001_00046.html'),
  dependent: s('MOFA · Dependent', 'https://www.mofa.go.jp/j_info/visit/visa/long/visa9.html'),
  spouse: s('ISA · 日本人の配偶者等', 'https://www.moj.go.jp/isa/applications/status/spouseorchildofjapanese.html'),
  prSpouse: s('MOFA · Spouse of permanent resident', 'https://www.mofa.go.jp/j_info/visit/visa/long/visa11.html'),
  longTerm: s('MOFA · Long-term resident', 'https://www.mofa.go.jp/j_info/visit/visa/long/visa12.html'),
  immigrationFaq: s('ISA · Immigration and residence Q&A', 'https://www.moj.go.jp/isa/immigration/faq/kanri_qa.html'),
  pr: s('ISA · Permanent residence guidelines, 01.10.2026', 'https://www.moj.go.jp/isa/10_00279.html'),
  prApply: s('ISA · Permanent residence application', 'https://www.moj.go.jp/isa/applications/procedures/16-4.html'),
  nationality: s('MOJ · Nationality Q&A', 'https://www.moj.go.jp/EN/MINJI/minji78.html'),
  coe: s('ISA · Certificate of Eligibility', 'https://www.moj.go.jp/isa/applications/procedures/16-1.html'),
  extension: s('ISA · Extension of period of stay', 'https://www.moj.go.jp/isa/applications/procedures/16-3.html'),
  change: s('ISA · Change of status', 'https://www.moj.go.jp/isa/applications/procedures/16-2.html'),
  fees: s('ISA · Fees from 01.10.2026', 'https://www.moj.go.jp/isa/28_00123.html'),
  onlineFees: s('ISA · Online payments from 01.10.2026', 'https://www.moj.go.jp/isa/11_00107.html'),
  online: s('ISA · Online residence applications', 'https://www.moj.go.jp/isa/applications/online/onlineshinsei.html'),
  partTime: s('ISA · Permission for other activities', 'https://www.moj.go.jp/isa/applications/procedures/16-8.html'),
  studentWork: s('JASSO · Part-time work', 'https://www.studyinjapan.go.jp/en/work-in-japan/part-time-jobs/'),
  reentry: s('ISA · Entry and re-entry procedures', 'https://www.moj.go.jp/isa/immigration/index.html'),
  resident: s('ISA · Entry/residence procedures guidebook', 'https://www.moj.go.jp/isa/content/001450885.pdf'),
  pending: s('ISA · Special period during an application', 'https://www.moj.go.jp/isa/applications/procedures/tokureikikan_00001.html'),
  graduate: s('ISA · Graduate employment routes', 'https://www.moj.go.jp/isa/publications/materials/10_00015.html'),
  graduateFlow: s('ISA · Graduate route comparison', 'https://www.moj.go.jp/isa/content/001353744.pdf'),
  graduateFortySix: s('ISA · Designated Activities No. 46', 'https://www.moj.go.jp/isa/applications/status/designatedactivities11.html'),
  notifications: s('ISA · Employer/school notifications', 'https://www.moj.go.jp/isa/applications/guide/shozokunikansuru.html'),
  specialReentry: s('ISA · Special re-entry permission', 'https://www.moj.go.jp/isa/immigration/procedures/minashisainyukoku_00001.html'),
  lostCard: s('ISA · Residence card questions', 'https://www.moj.go.jp/isa/publications/faq/newimmiact_4_q-and-a_page2.html'),
};

export interface VisaEntry {
  id: VisaGuideId; topic: VisaTopic; title: Localized; summary: Localized;
  facts: GuideReading['facts']; sections: ReferenceSection[]; checklist: Localized[];
  topics: Localized; related: GuideId[]; detail: Guide['detail'];
}
export const row = (term: Localized, text: Localized) => ({ term, text });
export const fact = (value: Localized, label: Localized) => ({ value, label });
export function asVisaGuide(entry: VisaEntry): Guide {
  return {
    id: entry.id, category: 'visa', visaTopic: entry.topic,
    image: `assets/images/guide/${entry.id}-v3.webp`, checked: visaChecked,
    title: entry.title, summary: entry.summary,
    audience: l('Для планирования поездки и жизни в Японии', 'For planning travel and life in Japan', '渡航と日本での生活を計画する方へ'),
    steps: entry.checklist.map((text, index) => ({ title: l(`Шаг ${index + 1}`, `Step ${index + 1}`, `ステップ${index + 1}`), text })),
    detail: entry.detail,
    caution: l('Общая справочная информация, не индивидуальная юридическая консультация. Решение принимает компетентное ведомство. Правила зависят от гражданства, деятельности и истории пребывания; перед подачей проверь актуальную редакцию. Паспорт и персональные документы на этот сайт не загружай.', 'General information, not individual legal advice. The competent authority decides applications. Rules depend on nationality, activities and residence history; check the latest requirements before filing. Do not upload passports or personal documents to this site.', '一般情報であり個別の法律相談ではありません。許可は担当機関が判断します。国籍・活動・在留歴によって条件が異なるため、申請時の最新要件を確認してください。このサイトに旅券や個人書類を送らないでください。'),
    sources: [...new Map(entry.sections.flatMap(section => section.sources).map(source => [source.url, source])).values()],
    related: entry.related,
    action: { title: l('К визовым темам', 'Browse visa topics', '在留テーマへ'), href: `guide.html#visas/${entry.topic}` },
  };
}
export const asVisaReading = (entry: VisaEntry): GuideReading => ({ checked: visaChecked, intro: entry.summary, topics: entry.topics, facts: entry.facts, sections: entry.sections, checklist: entry.checklist });
