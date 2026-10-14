import type { Localized } from './content';

export const l = (ru: string, en: string, jp: string): Localized => ({ ru, en, jp });
export const same = (text: string): Localized => l(text, text, text);
export interface ReferenceSource { title: string; url: string }
export interface ReferenceSection {
  id: string;
  title: Localized;
  lead?: Localized;
  rows?: { term: Localized; text: Localized }[];
  table?: { headers: Localized[]; rows: Localized[][] };
  example?: Localized;
  sources: ReferenceSource[];
}
export interface GuideReading {
  checked?: string;
  intro: Localized;
  topics: Localized;
  facts: { value: Localized; label: Localized }[];
  sections: ReferenceSection[];
  checklist: Localized[];
}
// Review date is editorial, never the visitor's clock or a build timestamp.
export const referenceChecked = '2026-10-05';
const source = (title: string, url: string): ReferenceSource => ({ title, url });
export const sources = {
  schools: source('JASSO · Japanese language institutes', 'https://www.studyinjapan.go.jp/en/planning/learn-about-schools/japanese-language-schools/'),
  universities: source('JASSO · Universities', 'https://www.studyinjapan.go.jp/en/planning/learn-about-schools/universities/'),
  colleges: source('JASSO · Professional training colleges', 'https://www.studyinjapan.go.jp/en/planning/learn-about-schools/vocational-schools/'),
  timeline: source('JASSO · Application timeline', 'https://www.studyinjapan.go.jp/en/planning/flow-chart/schedule.html'),
  fees: source('JASSO · Academic fees', 'https://www.studyinjapan.go.jp/en/planning/academic-fees/'),
  immigration: source('JASSO · Immigration procedures', 'https://www.studyinjapan.go.jp/en/planning/immigration-procedures/'),
  visa: source('MOFA · Student visa', 'https://www.mofa.go.jp/j_info/visit/visa/long/visa6.html'),
  levels: source('JLPT · Levels', 'https://www.jlpt.jp/e/about/levelsummary.html'),
  scores: source('JLPT · Pass marks', 'https://www.jlpt.jp/e/guideline/results.html'),
  timing: source('JLPT · Test sections', 'https://www.jlpt.jp/e/guideline/testsections.html'),
  jlptFaq: source('JLPT · FAQ', 'https://www.jlpt.jp/e/faq/'),
  jees: source('JEES · JLPT in Japan, 2026', 'https://info.jees-jlpt.jp/other/2026jisshi.html'),
  eju: source('JASSO · EJU subjects', 'https://www.jasso.go.jp/en/ryugaku/eju/examinee/procedure/subject.html'),
  exams: source('JASSO · Entrance examinations', 'https://www.studyinjapan.go.jp/en/planning/examination/'),
  insurance: source('JASSO · Medical insurance', 'https://www.studyinjapan.go.jp/en/life/insurance/'),
  pension: source('Japan Pension Service · Enrollment', 'https://www.nenkin.go.jp/international/english/japanese-system/nationalpension/np_enroll.html'),
  studentPension: source('Japan Pension Service · Student payment postponement', 'https://www.nenkin.go.jp/international/english/japanese-system/nationalpension/np_exemption.html'),
  housing: source('JASSO · Accommodation', 'https://www.studyinjapan.go.jp/en/life/accomodation/'),
  bank: source('FSA · Bank accounts for foreign residents (PDF)', 'https://www.fsa.go.jp/en/user/03.english_2024.pdf'),
  living: source('ISA · Living and Working Guidebook', 'https://www.moj.go.jp/isa/guidebook_all.html'),
  jobs: source('JASSO · Employment in Japan', 'https://www.studyinjapan.go.jp/en/work-in-japan/employment/'),
  jobGuide: source('JASSO · Job hunting guide', 'https://www.jasso.go.jp/en/ryugaku/after_study_j/job/guide.html'),
  partTime: source('JASSO · Student part-time work', 'https://www.studyinjapan.go.jp/en/work-in-japan/part-time-jobs/'),
  terms: source('MHLW · Employment terminology', 'https://www.mhlw.go.jp/yougosyu/english/index.html'),
  cv: source('Hello Work · Application documents', 'https://www.hellowork.mhlw.go.jp/member/career_doc01.html'),
  labour: source('MHLW · Foreign workers handbook (PDF)', 'https://www.mhlw.go.jp/content/11200000/001648839.pdf'),
  overtime: source('MHLW · Fixed overtime pay', 'https://www.check-roudou.mhlw.go.jp/qa/roudousya/chingin/q11.html'),
  help: source('MHLW · Multilingual labour advice', 'https://www.check-roudou.mhlw.go.jp/foreign_workers/'),
};
