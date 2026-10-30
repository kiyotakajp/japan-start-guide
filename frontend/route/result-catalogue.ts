import { z } from 'zod';
import { resultHref } from './ResultIntroduction';
import { catalogueUrl, studyPaths, normalize as normalizeNavigation } from './study-context';

const text = z.string(), schoolId = text.regex(/^(language|college|university)-\d+$/), title = z.union([text, z.object({ ru: text, en: text, jp: text })]);
const range = z.tuple([z.number().nonnegative().finite(), z.number().nonnegative().finite()]).refine(value => value[0] <= value[1], 'Inverted cost range').nullable();
const base = { title, href: text, range, city: z.boolean(), budget: z.boolean().nullable() };
const school = z.object({ ...base, kind: z.literal('school'), id: schoolId, type: z.enum(['language', 'college', 'university']), schoolName: text, campusCity: text, cityText: text, hasFees: z.boolean(), media: z.unknown().optional() });
const route = z.object({ ...base, kind: z.literal('route'), id: text.regex(/^[a-z0-9_-]{1,100}$/i), days: z.number().int().positive(), duration: z.boolean().nullable(), interest: z.boolean(), seasonal: z.boolean(), season: z.boolean().nullable() });
export const resultCatalogueSchema = z.object({ language: z.enum(['ru', 'en', 'jp']), city: text, anyCity: text, workTitle: text, canChoose: z.boolean(),
  navigation: z.object({ path: z.enum(studyPaths), teaching: z.enum(['any', 'japanese', 'english', 'both']), city: text, goal: z.enum(['work', 'move']).optional(), preparation: z.enum(['school', 'skip']).optional() }),
  selection: z.object({ mode: z.enum(['study', 'travel', 'work', 'move', 'unknown']), alternatives: z.boolean().default(false), items: z.array(z.discriminatedUnion('kind', [school, route])).max(3) }).refine(value => new Set(value.items.map(item => item.id)).size === value.items.length, 'Duplicate catalogue candidates'),
  copy: z.object({ title: text, alternative: text, note: text, none: text, work: text, move: text, open: text, city: text, otherCity: text, interest: text, days: text, long: text, fitsBudget: text, overBudget: text, unknown: text, travelCost: text, schoolCost: text, language: text, university: text, college: text }),
});
export type ResultCatalogueInput = z.infer<typeof resultCatalogueSchema>;
export const catalogueViewSchema = z.object({ folded: z.boolean().optional(), more: text.optional(), schoolLayout: z.boolean().optional(), selected: text.optional(), confirmed: z.boolean().optional(), busy: z.boolean().optional() }).strict();
export type CatalogueView = { folded: boolean; more: string; schoolLayout: boolean; selected: string; confirmed: boolean; busy: boolean };
export const catalogueComparisonSchema = z.object({ selected: z.array(schoolId).max(3), available: z.array(schoolId), label: text });
export type CatalogueComparison = z.infer<typeof catalogueComparisonSchema>;
const extra = {
  ru: { choose: 'Выбрать для расчёта', selected: 'Выбрано для расчёта ✓', photo: 'Фото школы · источник ↗', price: 'Стоимость уточняется', fees: 'Есть официальные тарифы', calculator: 'Выбери кампус, программу, срок и дату начала в расчёте ниже.', seasonNo: 'Сезон маршрута не совпадает с выбранным месяцем', seasonYes: 'Месяц соответствует сезону маршрута; погоду и природные события уточни отдельно', seasonUnknown: 'Сезонный маршрут: сначала уточни месяц поездки', days: 'дн.', studyEmpty: 'В выбранном городе нет вариантов для этого учебного пути в нашем каталоге. Измени город или выбери школу вручную в настройках ниже. Другой город автоматически не подставляется.', studyIntro: 'Варианты в выбранном городе и подходящем типе обучения. Это не рейтинг школ: при равных условиях порядок алфавитный. Стоимость, требования и набор уточняются отдельно. Выбери школу сам — в расчёт она попадёт только после твоего выбора.', travelIntro: 'Учитываем город, длительность и бюджет, затем интересы и сезонные ограничения. Это идеи поездки из каталога: цены и доступность на свои даты проверь перед бронированием.' },
  en: { choose: 'Use in my budget', selected: 'Selected for your budget ✓', photo: 'School photo · source ↗', price: 'Price to be confirmed', fees: 'Official fees available', calculator: 'Choose campus, programme, duration and start date in the calculator below.', seasonNo: "The route's season does not match your month", seasonYes: "Your month matches the route's season; check weather and natural events separately", seasonUnknown: 'Seasonal route: confirm your travel month first', days: 'days', studyEmpty: 'Our catalogue has no options for this study path in your city. Change the city or choose a school in the settings below. We do not substitute another city.', studyIntro: 'Options in your city and the suggested study category. This is not a school ranking; ties are alphabetical. Check fees, requirements and intake separately. You choose which school enters your budget.', travelIntro: 'We consider city, duration and budget, then interests and seasonal limits. These are catalogue trip ideas: confirm prices and availability for your dates before booking.' },
  jp: { choose: '費用計算に選ぶ', selected: '費用計算に選択済み ✓', photo: '学校写真・出典 ↗', price: '費用は要確認', fees: '公式料金データあり', calculator: '下の計算欄でキャンパス・コース・期間・開始月を選んでください。', seasonNo: '選択した月はこのルートの季節と一致しません', seasonYes: '選択月はルートの季節に合います。天候や自然の見頃は別途確認してください', seasonUnknown: '季節限定のルートです。まず旅行月を確認してください', days: '日', studyEmpty: 'この都市には希望の進路に合う候補がカタログにありません。都市を変更するか、下の設定で学校を選んでください。都市を自動変更することはありません。', studyIntro: '希望都市と提案された進路の候補です。学校ランキングではなく、同条件では名前順です。費用・入学条件・募集は別途確認してください。費用計算に使う学校はご自身で選択します。', travelIntro: '都市・日数・予算に加え、興味や季節の条件を考慮した旅行案です。予約前に旅行日の料金と空き状況を確認してください。' },
};
const mediaSchema = z.object({ src: text.regex(/^assets\/images\/schools\/[a-z0-9.-]+\.(?:webp|jpg|jpeg|png)$/i), alt: text, source: text, author: text.optional(), license: text.optional(), licenseUrl: text.optional() });
export interface CataloguePhoto { src: string; alt: string; source: string | null; credit: string; license: string | null; licenseUrl: string | null }
export interface CatalogueCard { id: string; title: string; meta: string; cost: string; convert: boolean; note: string; reasons: string[]; href: string | null; selectable: boolean; photo: CataloguePhoto | null }
export function presentResultCatalogue(data: ResultCatalogueInput) {
  const { copy: c, selection, language } = data, x = extra[language], locale = language === 'jp' ? 'ja-JP' : language === 'en' ? 'en-US' : 'ru-RU';
  const money = (value: number) => new Intl.NumberFormat(locale, { style: 'currency', currency: 'JPY', maximumFractionDigits: 0 }).format(value);
  const cards: CatalogueCard[] = selection.items.map(item => {
    const name = typeof item.title === 'string' ? item.title : item.title[language], fees = item.kind === 'school' && item.hasFees;
    const reasons = [data.city === 'any' ? data.anyCity : item.city ? c.city : c.otherCity];
    if (item.kind === 'route') { if (item.duration === false) reasons.push(c.long); if (item.interest) reasons.push(c.interest); if (item.seasonal) reasons.push(item.season === false ? x.seasonNo : item.season === true ? x.seasonYes : x.seasonUnknown); }
    if (item.budget !== null && !fees) reasons.push(item.budget ? c.fitsBudget : c.overBudget);
    let href = resultHref(item.href); if (href && item.kind === 'school' && /^move\.html(?:[?#]|$)/.test(href)) href = catalogueUrl(normalizeNavigation(data.navigation), item.id);
    const parsed = item.kind === 'school' ? mediaSchema.safeParse(item.media) : null;
    const media = parsed?.success ? parsed.data : null;
    const photo = media && item.kind === 'school' ? { src: media.src, alt: language === 'ru' ? media.alt : `${item.schoolName} · ${item.campusCity}`, source: resultHref(media.source, false), credit: media.author ? `${media.author} ↗` : x.photo, license: media.license ?? null, licenseUrl: media.licenseUrl ? resultHref(media.licenseUrl, false) : null } : null;
    return { id: item.id, title: name, meta: item.kind === 'school' ? `${c[item.type]} · ${item.cityText}` : `${c.days}: ${item.days} ${x.days}`, cost: fees ? x.fees : item.range ? `${money(item.range[0])}–${money(item.range[1])}` : x.price,
      note: fees ? x.calculator : item.range ? item.kind === 'route' ? c.travelCost : c.schoolCost : c.unknown,
      convert: !fees && item.range !== null, reasons, href, selectable: item.kind === 'school' && data.canChoose, photo };
  });
  const intro = selection.mode === 'study' ? cards.length ? x.studyIntro : x.studyEmpty : selection.mode === 'travel' && !selection.alternatives ? x.travelIntro : cards.length ? selection.alternatives ? c.none : c.note : selection.mode === 'work' ? c.work : selection.mode === 'move' ? c.move : '';
  return { title: selection.mode === 'work' ? data.workTitle : selection.alternatives ? c.alternative : c.title, intro, cards, open: c.open, choose: x.choose, selected: x.selected, currency: { ru: 'В другой валюте', en: 'In another currency', jp: '別の通貨で見る' }[language] };
}
export type ResultCatalogueData = ReturnType<typeof presentResultCatalogue>;
