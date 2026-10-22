import type { Language } from './languages';
import { useId } from 'react';

export interface EducationAnswers {
  goal?: string; workTarget?: string; studyTarget?: string; education?: string;
  educationBasis?: string; educationWorkTarget?: string;
}
export const educationCopy = {
  ru: {
    school9: 'Школа — 9 классов', school11: 'Школа — 11 классов', school12: 'Школа — 12 лет / полное среднее в другой стране',
    school: 'Школа — число классов пока не уточнено', college: 'Колледж / техникум',
    workTitle: 'Для работы по профессии нужно проверить квалификацию',
    work: 'Школьного аттестата обычно недостаточно. Проверяют подходящее высшее образование (не только в РФ или Японии), либо японское профессиональное образование с нужным титулом и связью с работой. Диплом колледжа вне Японии нельзя автоматически приравнять к этому основанию. Языковая школа сама по себе квалификацию не даёт.',
    choose: 'Можно добавить получение профессии в маршрут. Выбери следующий этап — сразу откроем учебные заведения, а работу сохраним как цель после учёбы. Планируемый диплом не станет уже полученным.',
    collegeAction: 'Выбрать колледж в Японии', universityAction: 'Выбрать университет',
    alternatives: 'У меня может быть другое основание',
    alternativeText: 'Например, документированный профильный стаж или определённые признанные IT-экзамены. Японский диплом 専門士 / 高度専門士 тоже проверяют отдельно. Условия зависят от обязанностей и статуса: здесь мы их не подтверждаем.',
    review: 'Продолжить с проверкой другого основания', reviewed: 'Другое основание ещё нужно проверить; право на работу не подтверждено.',
    nineTitle: '9 классов — ещё не завершённое среднее образование',
    nine: 'Для обычного поступления в японский университет или профессиональный колледж одного аттестата за 9 классов недостаточно. Сначала заверши полное среднее образование или получи другое признаваемое основание. Обычная языковая школа не заменяет недостающие классы.',
    admissionAlternative: 'Есть другое основание для поступления?',
    admissionText: 'У некоторых заведений есть индивидуальная проверка вступительной квалификации с 18 лет и другие признанные основания. Уточни их в приёмной комиссии; возраст и желание поступить сами по себе недостаточны.',
    admissionReview: 'Есть другое основание — проверю его у заведения', admissionReviewed: 'Поступление пока условное: выбранное заведение должно подтвердить другое основание.',
    elevenTitle: 'Проверь аттестат и требования программы',
    eleven: 'Общее правило — 12 лет школьного образования, но MEXT признаёт и определённые 11-летние программы. В списке есть российское полное среднее образование, завершённое с 6 октября 2009 года. Это не гарантия зачисления: проверь документ, язык и вступительные условия выбранной программы.',
    legacyTitle: 'Уточни, сколько классов закончено', legacy: 'Старый ответ «Школа / среднее» сохранён. Выбери 9, 11 или 12 лет выше — мы не считаем его автоматически аттестатом за 11 классов.',
    error: 'Выбери учебный путь или явно укажи другое основание для проверки.', nineError: 'Для этого учебного пути нужно полное среднее образование или другое признаваемое основание. 9 классов сами по себе недостаточны.',
    institutionTitle: 'Где хочешь получить профессию?', institutionHint: 'Выбери заведение и кампус для предварительного плана. Это не заявка и не проверка права на поступление.',
    institutionPending: 'Выбери учебное заведение для следующего этапа.', empty: 'В этом городе пока нет подходящих заведений. Выбери другой город.',
    change: 'Изменить тип учебного заведения', reviewDate: 'Условия сверены 22.10.2026. Решение принимают учебное заведение и ISA.',
  },
  en: {
    school9: 'School — 9 grades', school11: 'School — 11 grades', school12: 'School — 12 years / other completed upper secondary', school: 'School — years not clarified', college: 'Vocational college / technical school',
    workTitle: 'Check your qualification for professional work', work: 'School alone is usually insufficient. Relevant higher education, including outside Russia and Japan, or an eligible Japanese vocational diploma may qualify. An overseas vocational diploma is not automatically equivalent. Language school alone does not provide a professional qualification.',
    choose: 'Add professional education to your route. Choose the next stage to see institutions now; work stays your goal after study, not a qualification already held.', collegeAction: 'Choose a Japanese vocational college', universityAction: 'Choose a university',
    alternatives: 'I may have another qualifying basis', alternativeText: 'Documented relevant experience, designated IT examinations or an eligible Japanese vocational diploma may be relevant. Requirements depend on duties and residence status; this form does not verify them.', review: 'Continue with another basis to verify', reviewed: 'Another basis still needs verification. Work eligibility is not confirmed.',
    nineTitle: '9 grades are not completed upper-secondary education', nine: 'A 9-grade certificate alone is insufficient for ordinary admission to a Japanese university or professional college. Complete upper secondary or obtain another recognized qualification first. Ordinary language school does not replace missing school years.',
    admissionAlternative: 'Another admission qualification?', admissionText: 'Some institutions offer individual admission-qualification assessment from age 18, or accept other recognized qualifications. Ask admissions; age and intention alone are insufficient.', admissionReview: 'I have another basis — verify with admissions', admissionReviewed: 'Admission remains conditional on the institution confirming your other qualification.',
    elevenTitle: 'Check your certificate and programme requirements', eleven: 'The general rule is 12 school years, with designated 11-year exceptions. MEXT lists Russian completed upper secondary from 6 October 2009. This is not guaranteed admission: check the certificate, language and entrance requirements.',
    legacyTitle: 'Clarify completed school years', legacy: 'Your previous “School” answer is preserved. Choose 9, 11 or 12 years above; we do not silently treat it as 11.', error: 'Choose an education path or explicitly identify another basis to verify.', nineError: 'This study path requires completed upper secondary or another recognized basis. 9 grades alone are insufficient.',
    institutionTitle: 'Where would you study for a profession?', institutionHint: 'Choose an institution and campus for a preliminary plan, not an application or eligibility approval.', institutionPending: 'Choose an institution for your next stage.', empty: 'No matching institutions in this city yet. Choose another city.', change: 'Change institution type', reviewDate: 'Checked 22 October 2026. Institutions and ISA make the decisions.',
  },
  jp: {
    school9: '学校教育 — 9年修了', school11: '学校教育 — 11年修了', school12: '学校教育 — 12年・その他の後期中等教育修了', school: '学校教育 — 修了年数未確認', college: '職業学校・技術学校',
    workTitle: '専門職の就労に必要な資格を確認', work: '学校卒業だけでは通常不十分です。関連する大学教育（国は限定しません）や所定の日本の専門学校修了資格などを確認します。海外の職業学校卒業資格は自動的に同等とはなりません。日本語学校だけでは専門資格は取得できません。',
    choose: '専門教育を進路に追加できます。次の段階を選ぶと学校一覧が開き、留学後の就職を目標として保存します。予定の資格を取得済みとは扱いません。', collegeAction: '日本の専門学校を選ぶ', universityAction: '大学を選ぶ',
    alternatives: '別の根拠があるかもしれない', alternativeText: '証明可能な実務経験、指定されたIT試験、所定の専門士・高度専門士などが考えられます。業務と在留資格によって条件が異なり、この画面では認定しません。', review: '別の根拠を確認する前提で続ける', reviewed: '別の根拠は未確認です。就労資格の確認ではありません。',
    nineTitle: '9年の修了だけでは後期中等教育の修了になりません', nine: '日本の大学・専門学校への通常の入学には9年修了だけでは不十分です。後期中等教育を修了するか、別の認められる資格が必要です。通常の日本語学校は不足する学校教育年数を補いません。',
    admissionAlternative: '別の出願資格がありますか？', admissionText: '18歳以上の個別入学資格審査などを実施する学校もあります。入試窓口で確認してください。年齢や希望だけでは資格になりません。', admissionReview: '別の資格があるので学校に確認する', admissionReviewed: '別の資格を学校が認めるまで、出願可能とは確定しません。',
    elevenTitle: '修了証と課程の条件を確認', eleven: '原則12年の学校教育ですが、指定された11年課程も認められます。ロシアの後期中等教育は2009年10月6日以降の修了者が指定対象です。合格の保証ではありません。書類・言語・入試条件を確認してください。',
    legacyTitle: '学校教育の修了年数を確認', legacy: '以前の「学校」回答は保存されています。上で9・11・12年を選択してください。自動的に11年とは判断しません。', error: '進学先を選ぶか、確認する別の根拠を指定してください。', nineError: 'この進路には後期中等教育修了または別の認められる根拠が必要です。9年修了だけでは不十分です。',
    institutionTitle: 'どこで専門教育を受けたいですか？', institutionHint: '仮の計画に学校とキャンパスを選んでください。申込みや出願資格の承認ではありません。', institutionPending: '次の段階の学校を選んでください。', empty: 'この都市には該当する学校がまだありません。別の都市を選んでください。', change: '学校の種類を変更', reviewDate: '2026年10月22日確認。学校とISAが判断します。',
  },
} as const;
export function educationState(a: EducationAnswers) {
  const degree = a.goal === 'study' && a.studyTarget !== 'language';
  const work = a.goal === 'work' && a.workTarget === 'company' && !!a.education && !['bachelor', 'master'].includes(a.education);
  const kind = degree && a.education === 'school9' ? 'admission' : work ? 'work' : '';
  const token = kind ? `${kind}:${a.education}:${kind === 'work' ? a.workTarget : a.studyTarget}` : '';
  return { kind, token, blocked: !!token && a.educationBasis !== token };
}
export function educationNote(a: EducationAnswers, lang: Language): string {
  const c = educationCopy[lang], state = educationState(a);
  if (state.kind === 'work') return c.reviewed;
  if (a.education === 'school9') return state.kind === 'admission' && !state.blocked ? `${c.nine} ${c.admissionReviewed}` : c.nine;
  if (a.education === 'school11') return c.eleven;
  if (a.education === 'school') return c.legacy;
  return '';
}
export function EducationNotice({ answers: a, language: lang, onAction }: { answers: EducationAnswers; language: Language; onAction: (action: string) => void }) {
  const id = useId();
  const c = educationCopy[lang], state = educationState(a);
  const nine = a.education === 'school9', legacy = a.education === 'school';
  if (!state.kind && !nine && !legacy && a.education !== 'school11') return null;
  const error = state.blocked;
  return <section className={`education-notice${error ? ' route-language-required' : ''}`} aria-labelledby={`education-title-${id}`}>
    <h3 id={`education-title-${id}`}>{state.kind === 'work' ? c.workTitle : nine ? c.nineTitle : legacy ? c.legacyTitle : c.elevenTitle}</h3>
    <p>{state.kind === 'work' ? c.work : nine ? c.nine : legacy ? c.legacy : c.eleven}</p>
    {state.kind === 'work' && <>
      {nine && <p className="route-language-error">{c.nine}</p>}
      {legacy && <p>{c.legacy}</p>}
      <p>{c.choose}</p><div className="education-actions">{(['college', 'university'] as const).map(type => <button type="button" key={type} data-education-action={type} className="btn btn-primary" onClick={() => onAction(type)}>{type === 'college' ? c.collegeAction : c.universityAction}</button>)}</div>
    </>}
    {state.kind && <details className="education-alternative"><summary>{state.kind === 'work' ? c.alternatives : c.admissionAlternative}</summary><p>{state.kind === 'work' ? c.alternativeText : c.admissionText}</p>
      <button type="button" className="btn btn-secondary" data-education-action="review" onClick={() => onAction('review')}>{state.kind === 'work' ? c.review : c.admissionReview}</button>
    </details>}
    {state.kind && <p className={error ? 'route-language-error' : ''} role="status">{error ? state.kind === 'work' ? c.error : c.nineError : state.kind === 'work' ? c.reviewed : c.admissionReviewed}</p>}
    <div className="education-sources"><a href="https://www.jetro.go.jp/en/invest/setting_up/section2/page4.html" target="_blank" rel="noopener noreferrer">JETRO — {lang === 'ru' ? 'рабочие статусы' : lang === 'jp' ? '就労資格' : 'working statuses'} ↗</a><a href="https://www.mext.go.jp/a_menu/koutou/shikaku/1380756.htm" target="_blank" rel="noopener noreferrer">MEXT — {lang === 'ru' ? '11-летние программы' : lang === 'jp' ? '指定課程' : 'designated courses'} ↗</a><a href="https://www.studyinjapan.go.jp/en/planning/learn-about-schools/vocational-schools/" target="_blank" rel="noopener noreferrer">JASSO — {lang === 'ru' ? 'условия поступления' : lang === 'jp' ? '入学資格' : 'admission'} ↗</a></div>
    <small>{c.reviewDate}</small>
  </section>;
}
