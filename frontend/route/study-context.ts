// Public navigation preferences only. Never put answers, budgets or account data in URLs.
export const studyCities = ['Sapporo', 'Sendai', 'Tokyo', 'Yokohama', 'Tsukuba', 'Nagano', 'Kanazawa', 'Nagoya', 'Okazaki', 'Kyoto', 'Osaka', 'Kobe', 'Nara', 'Hiroshima', 'Higashihiroshima', 'Fukuoka', 'Beppu', 'Kumamoto', 'Kagoshima', 'Okinawa'] as const;
export const studyPaths = ['all', 'language', 'language-university', 'language-college', 'study-work', 'university', 'college'] as const;
export type StudyPath = typeof studyPaths[number];
export type StudyTeaching = 'any' | 'japanese' | 'english' | 'both';
export interface StudyContext {
  path: StudyPath; teaching: StudyTeaching; city: string;
  goal?: 'work' | 'move'; preparation?: 'school' | 'skip';
}
const member = <T extends string>(values: readonly T[], value: unknown, fallback: T): T => values.find(item => item === value) ?? fallback;
export function normalize(input: unknown = {}): StudyContext {
  const v = input && typeof input === 'object' ? input as Record<string, unknown> : {};
  return {
    path: member(studyPaths, v.path, 'all'), teaching: member(['any', 'japanese', 'english', 'both'], v.teaching, 'any'),
    city: studyCities.find(city => city.toLowerCase() === String(v.city ?? '').toLowerCase())?.toLowerCase() ?? 'any',
    ...(v.goal === 'work' || v.goal === 'move' ? { goal: v.goal } : {}),
    ...(v.path === 'all' && (v.preparation === 'school' || v.preparation === 'skip') ? { preparation: v.preparation } : {}),
  };
}
export function read(search: string): StudyContext | null {
  const q = new URLSearchParams(search);
  const path = q.get('path') ?? q.get('mapPath');
  if (!studyPaths.some(value => value === path)) return null;
  const city = q.get('city') ?? q.get('mapCity');
  if (city && city !== 'any' && !studyCities.some(value => value.toLowerCase() === city.toLowerCase())) return null;
  return normalize({ path, city: q.get('city') ?? q.get('mapCity'), teaching: q.get('teaching') ?? q.get('mapTeaching'), goal: q.get('goal'), preparation: q.get('preparation') });
}
export function fromAnswers(a: { goal?: string; studyTarget?: string; studyTeaching?: string; languagePath?: string; city?: string; studyPlan?: { city?: string } }): StudyContext {
  const target = a.studyTarget;
  const path = target === 'language' ? 'language' : a.languagePath === 'school' && (target === 'university' || target === 'college') ? `language-${target}` : target === 'university' || target === 'college' ? target : 'all';
  return normalize({ path, teaching: a.studyTeaching, goal: a.goal, preparation: a.languagePath, city: a.studyPlan ? a.studyPlan.city : a.city });
}
export function answers(input: StudyContext) {
  const c = normalize(input);
  return { goal: c.goal ?? 'study', city: c.city, studyTeaching: c.teaching,
    studyTarget: c.path.includes('university') ? 'university' : c.path.includes('college') ? 'college' : c.path === 'language' ? 'language' : 'undecided',
    languagePath: c.path.startsWith('language') || c.path === 'study-work' ? 'school' : c.path === 'college' || c.path === 'university' ? 'skip' : c.preparation ?? '',
  };
}
export function params(input: StudyContext): URLSearchParams {
  const c = normalize(input), q = new URLSearchParams({ path: c.path, teaching: c.teaching });
  if (c.city !== 'any') q.set('city', c.city);
  if (c.goal) q.set('goal', c.goal);
  if (c.preparation) q.set('preparation', c.preparation);
  return q;
}
export const mapUrl = (c: StudyContext) => `/map.html?${params(c)}`;
export function catalogueUrl(c: StudyContext, school?: string) {
  const q = params(c);
  if (school && /^(language|university|college)-\d+$/.test(school)) q.set('school', school);
  return `/move.html?${q}#study`;
}
export function routeUrl(c: StudyContext, school?: string, campus?: string) {
  const q = params(c);
  // Keep the existing validated school/campus handoff; no invented campus for "any city".
  if (school && /^(language|university|college)-\d+$/.test(school)) {
    q.set('quickSchool', school); q.set('quickMonths', '12');
    const city = studyCities.find(value => value.toLowerCase() === campus?.toLowerCase());
    q.set('quickCity', city ?? '');
  }
  return `/personal-route.html?${q}#routeApp`;
}
export const hasJapanese = (type: string, level: string) => type === 'language' || /Обучение на японском|Японская программа|японский и английский треки/.test(level) || (type === 'college' && /N2\/N1/.test(level));
export const languageFirst = (type: string, path: string) => type === 'language' && ['language-university', 'language-college', 'study-work'].includes(path);
export const labels = {
  ru: { map: 'На карту с этими условиями →', route: 'Продолжить маршрут →', japanese: 'На японском', both: 'Оба языка', first: 'Это подготовка в языковой школе. Выбранный язык относится к следующей программе.', all: 'Пока знакомлюсь', language: 'Языковая школа', 'language-university': 'Языковая школа → вуз', 'language-college': 'Языковая школа → колледж', 'study-work': 'Учёба → работа', university: 'Университет', college: 'Колледж' },
  en: { map: 'Map with these preferences →', route: 'Continue my route →', japanese: 'In Japanese', both: 'Both languages', first: 'This is Japanese-language preparation. Your teaching-language preference applies to the next programme.', all: 'Exploring', language: 'Language school', 'language-university': 'Language school → university', 'language-college': 'Language school → college', 'study-work': 'Study → work', university: 'University', college: 'College' },
  jp: { map: 'この条件で地図を見る →', route: 'ルートを続ける →', japanese: '日本語', both: '両方を検討', first: 'これは日本語学校での準備です。選択した授業言語は次の課程に適用されます。', all: '検討中', language: '日本語学校', 'language-university': '日本語学校 → 大学', 'language-college': '日本語学校 → 専門学校', 'study-work': '留学 → 就職', university: '大学', college: '専門学校' },
};
