import type { Language } from './languages';
import { educationCopy, educationNote } from './education';

export type ProfileField = 'age' | 'education' | 'experience' | 'companions' | 'travelStyle';
export interface ProfileAnswers {
  goal?: string; age?: string; education?: string; experience?: string; companions?: string;
  travelStyle?: string; tripDays?: number | null; tripDaysUnknown?: boolean; studyTarget?: string; workTarget?: string; educationBasis?: string;
}
export const isProfileField = (name: string): name is ProfileField => ['age', 'education', 'experience', 'companions', 'travelStyle'].includes(name);
export const profileCopy = {
  ru: {
    questions: {
      age: ['Твоя возрастная группа?', 'Можно не указывать. Возраст не используется как автоматический запрет на учёбу или работу.'],
      education: ['Какое образование уже есть?', 'Выбери завершённое образование. Если ещё учишься или диплом не подходит под список, есть отдельные варианты. Это не проверка права на поступление.'],
      experience: ['Есть ли опыт работы?', 'Укажи примерную общую длительность. Специальность и подтверждающие документы здесь не проверяются. Можно уточнить позже.'],
      companions: ['С кем планируешь ехать?', 'Можно решить позже. Для учёбы и работы суммы — на одного человека; для общего бюджета путешествия понадобится число участников.'],
      travelStyle: ['Что хочется увидеть в поездке?', 'Можно выбрать тему или сначала посмотреть разные идеи.'],
      tripDays: ['На сколько дней хочется поехать?', 'Примерно тоже подойдёт. Пока не знаешь — пропусти: покажем идеи, но не будем придумывать длительность и полную стоимость.'],
    },
    unknown: 'Пока не знаю', ageSkip: 'Не хочу указывать', other: 'Другое образование', studying: 'Ещё учусь / пока не окончил(а)', educationSkip: 'Уточню позже', experienceSkip: 'Уточню стаж позже', experienceShort: 'Меньше 3 лет',
    undecidedTrip: 'Сначала посмотреть разные идеи',
    notes: { education: 'Образование пока не сопоставлено с требованиями. Сначала уточни, какой документ у тебя есть и принимает ли его выбранная программа; автоматически считать тебя выпускником школы или вуза нельзя.', experience: 'Стаж не указан — это не значит, что опыта нет. При поиске работы проверь свой опыт и возможность его подтвердить.', companions: 'Состав поездки пока не определён. Семейный или групповой бюджет не считаем как бюджет одного человека.', duration: 'Длительность поездки пока неизвестна. Идеи маршрутов можно посмотреть сейчас, а итоговую стоимость — после уточнения дней и остальных расходов.', interest: 'Тема поездки пока открыта: показываем разные идеи, не выдавая одну из них за выбранную тобой.' },
    chooseTitle: 'Колледж или университет — можно решить позже', chooseText: 'Не будем выбирать тип учебного заведения за тебя по неполному ответу об образовании. Посмотри оба варианта или сохрани этот предварительный план.',
    college: 'Посмотреть колледжи', university: 'Посмотреть университеты', map: 'Сравнить варианты на карте', documents: 'Уточнить документы и условия поступления', costs: 'Проверить стоимость выбранной программы',
    daysPending: 'Укажи число дней или точные даты, когда определишься. Пока длительность неизвестна, итоговую стоимость поездки не рассчитываем.',
    unknownWork: 'Образование пока не уточнено. Сравни рабочие пути по будущим обязанностям; мы не рекомендуем конкретный статус только на основании пропущенного ответа.',
  },
  en: {
    questions: {
      age: ['Which age group are you in?', 'You can skip this. Age is not used to automatically rule out study or work.'],
      education: ['What education have you completed?', 'Choose completed education. There are separate options if you are still studying or your qualification does not fit the list. This is not an admission check.'],
      experience: ['Do you have work experience?', 'Give an approximate total duration. We do not verify your field or documents here. You can clarify later.'],
      companions: ['Who are you going with?', 'You can decide later. Study and work estimates are per person; a group travel budget needs the number of travelers.'],
      travelStyle: ['What would you like to explore?', 'Choose an interest or browse different ideas first.'],
      tripDays: ['How many days would you like to visit?', 'An estimate is fine. You can skip this: we will show ideas without inventing a duration or whole-trip price.'],
    },
    unknown: 'Not sure yet', ageSkip: 'Prefer not to say', other: 'Another qualification', studying: 'Still studying / not graduated yet', educationSkip: 'Clarify later', experienceSkip: 'Clarify my experience later', experienceShort: 'Less than 3 years',
    undecidedTrip: 'Explore different ideas first',
    notes: { education: 'Your education has not been matched to the requirements. Identify your qualification and whether the programme accepts it; we cannot assume school or university graduation.', experience: 'Experience is unspecified, not necessarily absent. Check your work history and the evidence you can provide.', companions: 'Your travel party is undecided. A family or group budget is not treated as a single-person budget.', duration: 'Trip duration is unknown. Explore route ideas now; a whole-trip estimate needs the duration and remaining costs.', interest: 'Your interests are still open: we show different ideas without presenting one as your chosen theme.' },
    chooseTitle: 'College or university — decide later', chooseText: 'We will not choose an institution category from incomplete education details. Explore both options or save this preliminary plan.',
    college: 'Explore vocational colleges', university: 'Explore universities', map: 'Compare options on the map', documents: 'Check qualifications and admission requirements', costs: 'Confirm the chosen programme’s cost',
    daysPending: 'Enter a duration or exact dates when you decide. We do not calculate a whole-trip cost while the duration is unknown.',
    unknownWork: 'Your education is not specified. Compare work routes by their actual duties; we do not recommend a particular status from a skipped answer.',
  },
  jp: {
    questions: {
      age: ['年齢層を教えてください', '回答しなくても進めます。年齢だけで留学や就職を自動的に除外しません。'],
      education: ['修了した教育課程は？', '修了した課程を選んでください。在学中や一覧にない資格には別の選択肢があります。出願資格の確認ではありません。'],
      experience: ['職歴はありますか？', 'おおよその通算期間を選んでください。分野や証明書類は確認しません。後で確認できます。'],
      companions: ['誰と来日しますか？', '後で決めても大丈夫です。留学・就職の費用は1人分です。旅行全員分の予算には人数が必要です。'],
      travelStyle: ['旅で何を楽しみたいですか？', 'テーマを選ぶか、まずいろいろな案を見られます。'],
      tripDays: ['何日間の旅行を考えていますか？', 'おおよそでも未定でも進めます。日数や総費用を勝手に決めずに旅行案を表示します。'],
    },
    unknown: 'まだ決めていない', ageSkip: '回答しない', other: 'その他の学歴・資格', studying: '在学中・まだ修了していない', educationSkip: '後で確認する', experienceSkip: '職歴は後で確認する', experienceShort: '3年未満',
    undecidedTrip: 'まずいろいろな案を見る',
    notes: { education: '学歴と条件の照合はまだです。修了資格と希望課程が認める書類を確認しましょう。高校・大学を修了したとは自動判断しません。', experience: '職歴は未入力であり、未経験という意味ではありません。経歴と証明できる書類を確認しましょう。', companions: '同行者は未定です。家族・グループ全体の費用を1人分と同じには扱いません。', duration: '旅行日数は未定です。今はルート案を確認でき、総費用には日数と他の費用の確認が必要です。', interest: '旅のテーマは未定です。いろいろな案を提示しますが、希望を勝手に確定しません。' },
    chooseTitle: '専門学校か大学かは後で決められます', chooseText: '不十分な学歴情報から進路を決めません。両方を確認するか、この仮のプランを保存できます。',
    college: '専門学校を見る', university: '大学を見る', map: '地図で選択肢を比較', documents: '資格と出願条件を確認', costs: '希望課程の費用を確認',
    daysPending: '決まったら日数か日付を入力してください。日数が未定の間は旅行総費用を計算しません。',
    unknownWork: '学歴は未確認です。実際の業務から就労ルートを比較しましょう。未回答だけで特定の在留資格を勧めません。',
  },
} as const;

export function profileOptions(name: string, lang: Language, base: readonly (readonly [string, string])[] | undefined) {
  if (!isProfileField(name) || !base) return undefined;
  const c = profileCopy[lang];
  const e = educationCopy[lang];
  const existing = base.flatMap(([id, label]): [string, string][] => name === 'education' && id === 'school'
    ? [['school9', e.school9], ['school11', e.school11], ['school12', e.school12], ['school', e.school]]
    : [[id, name === 'education' && id === 'college' ? e.college : name === 'experience' && id === 'up2' ? c.experienceShort : label]]);
  const extra: [string, string][] = name === 'education' ? [['studying', c.studying], ['other', c.other], ['unknown', c.educationSkip]]
    : [[name === 'travelStyle' ? 'any' : 'unknown', name === 'age' ? c.ageSkip : name === 'experience' ? c.experienceSkip : name === 'travelStyle' ? c.undecidedTrip : c.unknown]];
  return [...existing, ...extra];
}
export function profileQuestion(name: string, lang: Language) {
  return isProfileField(name) || name === 'tripDays' ? profileCopy[lang].questions[name] : undefined;
}
export const educationUnspecified = (value: string | undefined) => ['unknown', 'other', 'studying'].includes(value ?? '');
export const needsStudyChoice = (a: ProfileAnswers, languagePreparation: boolean) => a.goal === 'study' && educationUnspecified(a.education) && !languagePreparation && !['language', 'college', 'university'].includes(a.studyTarget ?? '');
export function profileNotes(a: ProfileAnswers, lang: Language): string[] {
  const c = profileCopy[lang];
  return [
    a.goal !== 'travel' ? educationNote(a, lang) : '',
    a.goal !== 'travel' && educationUnspecified(a.education) ? c.notes.education : '',
    ['work', 'move'].includes(a.goal ?? '') && a.experience === 'unknown' ? c.notes.experience : '',
    a.companions === 'unknown' ? c.notes.companions : '',
    a.goal === 'travel' && a.tripDaysUnknown ? c.notes.duration : '',
    a.goal === 'travel' && a.travelStyle === 'any' ? c.notes.interest : '',
  ].filter(Boolean);
}
