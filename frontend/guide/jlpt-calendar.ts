import type { Language } from '../lib/i18n';
import type { Localized } from './content';
import { l, type ReferenceSource } from './reference-model';
import { shiftDate, validDate } from './practical-calculations';
import { buildCalendar } from './planning-calendar';

export const jlptChecked = '2026-10-18';
export const jlptSources = {
  worldwide: { title: 'JLPT · Test dates', url: 'https://www.jlpt.jp/e/' },
  japan: { title: 'JEES · December 2026', url: 'https://info.jees-jlpt.jp/info/2026-2jisshiannnai.html' },
  notices: { title: 'JEES · Application updates', url: 'https://info.jees-jlpt.jp/' },
  n1n2: { title: 'JEES · N1 / N2 closed early', url: 'https://info.jees-jlpt.jp/other/n1n2close.html' },
  centres: { title: 'JLPT · Overseas host institutions', url: 'https://www.jlpt.jp/e/application/overseas_list.html' },
} satisfies Record<string, ReferenceSource>;
export const jlptSessions = {
  '2026-12': l('Декабрь 2026 · 6 декабря', 'December 2026 · 6 December', '2026年12月・12月6日'),
  '2027-07': l('Июль 2027 · точный день не подтверждён', 'July 2027 · exact date unconfirmed', '2027年7月・日付未確認'),
  '2027-12': l('Декабрь 2027 · точный день не подтверждён', 'December 2027 · exact date unconfirmed', '2027年12月・日付未確認'),
  custom: l('Другая сессия · свои даты', 'Another session · enter dates', 'その他の回・日付を入力'),
};
export type JlptSession = keyof typeof jlptSessions;
export const jlptCountries = {
  jp: l('Япония', 'Japan', '日本'), ru: l('Россия', 'Russia', 'ロシア'), kz: l('Казахстан', 'Kazakhstan', 'カザフスタン'),
  uz: l('Узбекистан', 'Uzbekistan', 'ウズベキスタン'), kr: l('Южная Корея', 'South Korea', '韓国'), other: l('Другая страна / регион', 'Another country / region', 'その他の国・地域'),
};
export type JlptCountry = keyof typeof jlptCountries;
export interface JlptCentre { id: string; title: Localized; source: ReferenceSource }
const centre = (id: string, ru: string, en: string, jp: string, url: string): JlptCentre => ({ id, title: l(ru, en, jp), source: { title: en, url } });
export const jlptCentres: Record<JlptCountry, JlptCentre[]> = {
  jp: [centre('jees', 'JEES · место по экзаменационному ваучеру', 'JEES · venue on your voucher', 'JEES・会場は受験票で指定', jlptSources.japan.url)],
  ru: [centre('moscow', 'Москва · Литера', 'Moscow · Litera', 'モスクワ・Litera', 'https://jpfmw.ru/'), centre('vladivostok', 'Владивосток · комитет JLPT', 'Vladivostok · JLPT committee', 'ウラジオストク・実施委員会', 'https://www.vladivostok.ru.emb-japan.go.jp/'), centre('novosibirsk', 'Новосибирск · Сибирь–Хоккайдо', 'Novosibirsk · Sibir-Hokkaido', 'ノヴォシビルスク・シベリア北海道', 'https://www.sibirhokkaido.ru/')],
  kz: [centre('almaty', 'Алматы · KJC', 'Almaty · KJC', 'アルマトイ・KJC', 'https://www.kjc.kz/'), centre('astana', 'Астана · комитет JLPT', 'Astana · JLPT committee', 'アスタナ・実施委員会', 'https://www.kjc.kz/')],
  uz: [centre('tashkent', 'Ташкент · UJC', 'Tashkent · UJC', 'タシケント・UJC', 'https://ujc.uz/')],
  kr: [centre('seoul', 'Сеул · комитет JLPT', 'Seoul · JLPT committee', 'ソウル・実施委員会', 'https://www.jlpt.or.kr/'), centre('busan', 'Пусан · комитет JLPT', 'Busan · JLPT committee', '釜山・実施委員会', 'https://www.jlpt.or.kr/'), centre('jeju', 'Чеджу · комитет JLPT', 'Jeju · JLPT committee', '済州・実施委員会', 'https://www.jlpt.or.kr/')],
  other: [],
};
export const jlptKeys = ['registration', 'deadline', 'payment', 'voucher', 'exam', 'results', 'certificate'] as const;
export type JlptKey = typeof jlptKeys[number];
export type JlptKind = 'official' | 'window' | 'entered' | 'plan' | 'unknown';
export const jlptKindLabels: Record<JlptKind, Localized> = {
  official: l('Официальная дата', 'Official date', '公式日程'), window: l('Период от организатора', 'Organiser’s time window', '主催者の予定期間'),
  entered: l('Введено тобой', 'Entered by you', '自分で入力'), plan: l('Личный ориентир', 'Personal planning date', '個人の準備目安'), unknown: l('Дату нужно уточнить', 'Date needs checking', '日付要確認'),
};
export const jlptTitles: Record<JlptKey | 'practice' | 'packing', Localized> = {
  registration: l('Начало регистрации', 'Registration opens', '申込開始'), deadline: l('Окончание регистрации', 'Registration closes', '申込締切'),
  payment: l('Оплата экзамена', 'Pay the exam fee', '受験料の支払い'), voucher: l('Проверить ваучер и место сдачи', 'Check voucher and venue', '受験票・会場を確認'),
  exam: l('Экзамен JLPT', 'JLPT exam', 'JLPT試験'), results: l('Проверить результаты онлайн', 'Check online results', 'オンライン結果を確認'),
  certificate: l('Проверить выдачу сертификата', 'Check certificate delivery', '結果通知・認定書を確認'),
  practice: l('Пройти пробный тест', 'Take a practice test', '模擬試験を受ける'), packing: l('Подготовить документы и маршрут', 'Prepare documents and travel route', '持ち物・経路を準備'),
};
export interface JlptPlan {
  session: JlptSession; country: JlptCountry; centre: string; otherCountry: string; otherCentre: string;
  level: 'n1' | 'n2' | 'n3' | 'n4' | 'n5'; dates: Record<JlptKey, string>; verified: boolean; preparation: boolean;
}
export const emptyJlptDates = (): JlptPlan['dates'] => ({ registration: '', deadline: '', payment: '', voucher: '', exam: '', results: '', certificate: '' });
export const emptyJlptPlan = (): JlptPlan => ({ session: '2026-12', country: 'jp', centre: 'jees', otherCountry: '', otherCentre: '', level: 'n2', dates: emptyJlptDates(), verified: false, preparation: true });
export interface JlptEvent { key: JlptKey | 'practice' | 'packing'; date: string; title: Localized; note: Localized; kind: JlptKind; window?: Localized; source?: ReferenceSource; editable: boolean }
export function jlptExamDate(p: JlptPlan) { return p.session === '2026-12' ? '2026-12-06' : p.dates.exam; }
const textOkay = (s: string, max: number) => !!s.trim() && s.length <= max && !/[\x00-\x1f\x7f]/.test(s);
export function jlptError(p: JlptPlan): '' | 'place' | 'date' | 'order' | 'session' {
  if (!(p.session in jlptSessions) || !(p.country in jlptCountries) || !/^n[1-5]$/.test(p.level)) return 'session';
  if (p.country === 'other' && !textOkay(p.otherCountry, 40)) return 'place';
  if (p.country === 'jp' && p.centre !== 'jees') return 'place';
  if (p.centre === 'custom' ? !textOkay(p.otherCentre, 55) : !jlptCentres[p.country].some(c => c.id === p.centre)) return 'place';
  if (Object.values(p.dates).some(d => d && (!validDate(d) || d > '2099-12-31'))) return 'date';
  const exam = jlptExamDate(p);
  if (p.session === 'custom' && !exam) return 'date';
  if ((p.session === '2027-07' || p.session === '2027-12') && exam && !exam.startsWith(p.session)) return 'session';
  const rows = jlptEvents(p), date = (key: JlptKey) => rows.find(r => r.key === key)?.date || '';
  if (date('registration') && date('deadline') && date('registration') > date('deadline')) return 'order';
  if (date('registration') && date('payment') && date('payment') < date('registration')) return 'order';
  if (exam && (['registration','deadline','payment','voucher'] as const).some(k => date(k) && date(k) > exam)) return 'order';
  if (exam && (['results','certificate'] as const).some(k => date(k) && date(k) < exam)) return 'order';
  if (date('results') && date('certificate') && date('certificate') < date('results')) return 'order';
  return '';
}
export function jlptEvents(p: JlptPlan): JlptEvent[] {
  const japan = p.country === 'jp' && p.session === '2026-12';
  const notes: Record<JlptKey, Localized> = {
    registration: l('Проверь доступность уровня и правила подачи у своего организатора. Наличие даты не означает, что места ещё есть.', 'Check level availability and application rules with your organiser. A date does not mean places remain.', '主催者のレベル別受付状況・申込方法を確認。日程があっても空席があるとは限りません。'),
    deadline: l('Уточни время закрытия и местный часовой пояс. Приём может закончиться раньше из-за лимита мест.', 'Check the cut-off time and local timezone. Capacity limits can close applications early.', '締切時刻と現地時間帯を確認。定員により早期終了することがあります。'),
    payment: l('Впиши срок из своей заявки или инструкции центра. Не приравниваем его к закрытию регистрации; сохрани подтверждение оплаты.', 'Use the deadline in your application or centre instructions, not an assumed registration deadline. Keep payment confirmation.', '申込内容・主催者の案内にある納付期限を入力。申込締切と同一とは限りません。支払控えを保存。'),
    voucher: l('Проверь имя, уровень, адрес площадки, время входа и необходимые документы по ваучеру.', 'Check your name, level, venue address, admission time and required documents against the voucher.', '受験票で氏名・レベル・会場住所・入室時刻・必要書類を確認。'),
    exam: l('Календарь не регистрирует на экзамен. Время входа и правила бери из ваучера и инструкции своего центра.', 'A calendar entry does not register you for the exam. Use your voucher and centre instructions for admission time and rules.', '予定登録では受験申込になりません。入室時刻・注意事項は受験票と主催者の案内で確認。'),
    results: l('Проверь точную дату, способ входа и срок доступа у организатора. Месяц публикации не превращаем в выдуманный день.', 'Check the exact date, login method and access period with the organiser. A publication month is not an exact date.', '公開日時・閲覧方法・閲覧期限を主催者に確認。発表月から特定の日を推測しません。'),
    certificate: l('Уточни отправку или получение у центра. Не обещаем доставку в день публикации результатов.', 'Check mailing or collection with your centre. Online results do not mean same-day certificate delivery.', '発送・受取方法を主催者に確認。オンライン発表日と認定書到着日は同じとは限りません。'),
  };
  const rows = jlptKeys.map(key => ({ key, title: jlptTitles[key], date: p.dates[key], note: notes[key], kind: p.dates[key] ? 'entered' : 'unknown', editable: true } as JlptEvent));
  const set = (key: JlptKey, changes: Partial<JlptEvent>) => Object.assign(rows.find(r => r.key === key)!, changes);
  if (p.session === '2026-12') set('exam', { date: '2026-12-06', kind: 'official', editable: false, source: jlptSources.worldwide });
  if (japan) {
    set('registration', { date: '2026-08-24', kind: 'official', editable: false, source: jlptSources.japan });
    set('deadline', { date: '', kind: 'unknown', editable: false, source: jlptSources.notices, window: l('Приём уже закрыт', 'Applications closed', '受付終了'), note: l('JEES объявил завершение приёма 3 сентября. Для N3–N5 не подставляем прежний плановый срок 7 сентября как фактический.', 'JEES announced closure on 3 September. For N3–N5, the original 7 September deadline is not treated as the actual closure date.', 'JEESは9月3日に受付終了を告知。N3～N5の実際の締切を当初予定の9月7日と見なしません。') });
    if (p.level === 'n1' || p.level === 'n2') { set('deadline', { date: '2026-08-31', kind: 'official', source: jlptSources.n1n2, note: l('N1 и N2: закрытие 31 августа в 12:00 JST. Повторного набора нет.', 'N1/N2 closed on 31 August at 12:00 JST, with no reopening.', 'N1・N2は8月31日12:00（日本時間）締切。再募集なし。') }); delete rows.find(r => r.key === 'deadline')!.window; }
    set('voucher', { date: '2026-11-17', kind: 'official', editable: false, source: jlptSources.japan, note: l('Ваучер доступен в MyJLPT с 17 ноября; почтовая отправка — до 20 ноября. Точную площадку назначает JEES.', 'Voucher on MyJLPT from 17 November; mailing by 20 November. JEES assigns the actual venue.', '受験票は11月17日からMyJLPTで閲覧、11月20日までに発送。実際の会場はJEESが指定。') });
    for (const key of ['results','certificate'] as const) if (!p.dates[key]) set(key, { kind: 'window', source: jlptSources.japan, window: key === 'results' ? l('Конец января 2027 · день ещё не указан', 'Late January 2027 · exact day pending', '2027年1月下旬・日付未発表') : l('Конец февраля 2027 · отправка', 'Late February 2027 · mailing', '2027年2月下旬・発送') });
  }
  const exam = jlptExamDate(p);
  if (p.preparation && validDate(exam)) {
    const prep: JlptEvent[] = [ { key: 'practice', title: jlptTitles.practice, date: shiftDate(exam, -30), kind: 'plan', editable: false, note: l('Наш ориентир за 30 дней: выполнить вариант на время и разобрать ошибки. Это не срок организатора.', 'Our suggestion, 30 days before: a timed practice test and error review. Not an organiser’s deadline.', '30日前の個人的な目安：時間を計って解き、間違いを復習。主催者の期限ではありません。') }, { key: 'packing', title: jlptTitles.packing, date: shiftDate(exam, -1), kind: 'plan', editable: false, note: l('За день: сверить ваучер, документы, разрешённые принадлежности и дорогу. Не оставляй исправления данных на последний день.', 'The day before: check voucher, ID, allowed supplies and travel. Do not leave data corrections until then.', '前日に受験票・本人確認書類・許可された持ち物・経路を確認。登録内容の訂正は前日まで待たないこと。') }];
    for (const step of prep) if (validDate(step.date)) rows.splice(rows.findIndex(r => r.key === (step.key === 'practice' ? 'voucher' : 'exam')), 0, step);
  }
  return rows;
}
// Compact deterministic identity, independent of UI language and date edits.
function placeHash(value: string) { let hash = 14695981039346656037n; for (const b of new TextEncoder().encode(value.normalize('NFKC').trim().toLowerCase())) hash = BigInt.asUintN(64, (hash ^ BigInt(b)) * 1099511628211n); return hash.toString(16).padStart(16, '0'); }
export function jlptScope(p: JlptPlan) {
  const session = p.session === 'custom' ? `custom-${p.dates.exam}` : p.session;
  const place = p.centre === 'custom' ? `x${placeHash(`${p.otherCountry}|${p.otherCentre}`)}` : p.centre;
  return `jlpt-${session}-${p.country}-${place}-${p.level}`;
}
export function validJlptScope(scope: string) {
  const match = /^jlpt-(2026-12|2027-07|2027-12|custom-(\d{4}-\d{2}-\d{2}))-(jp|ru|kz|uz|kr|other)-([a-z0-9]{1,20})-n[1-5]$/.exec(scope);
  if (!match || (match[2] && (!validDate(match[2]) || match[2] > '2099-12-31'))) return false;
  const country = match[3] as JlptCountry, place = match[4]!;
  return /^x[0-9a-f]{16}$/.test(place) ? country !== 'jp' : jlptCentres[country].some(c => c.id === place);
}
export function jlptPlace(p: JlptPlan, language: Language) {
  return `${p.country === 'other' ? p.otherCountry.trim() : jlptCountries[p.country][language]} · ${p.centre === 'custom' ? p.otherCentre.trim() : jlptCentres[p.country].find(c => c.id === p.centre)?.title[language] || ''}`;
}
export function jlptTaskTitle(p: JlptPlan, row: JlptEvent, language: Language) {
  const place = p.country === 'other' ? p.otherCountry.trim() : jlptCountries[p.country][language];
  const city = p.centre === 'custom' ? p.otherCentre.trim() : jlptCentres[p.country].find(c => c.id === p.centre)?.title[language] || '';
  const kind = jlptKindLabels[row.kind][language];
  return `JLPT ${p.level.toUpperCase()} · ${p.session === 'custom' ? p.dates.exam : p.session} · ${place.slice(0,28)} · ${city.slice(0,40)} · ${kind}: ${row.title[language]}`;
}
export function exportJlpt(p: JlptPlan, rows: JlptEvent[], language: Language, now = new Date()) {
  if (jlptError(p) || !p.verified) return null;
  return buildCalendar(jlptScope(p), rows.filter(r => validDate(r.date)).map(r => ({ key: r.key, date: r.date, title: jlptTaskTitle(p, r, language).slice(0,200), note: `${r.note[language]}\n${jlptPlace(p,language)}\n${l('Событие на весь день — не время экзамена или закрытия. Точное местное время проверь у центра. Это не регистрация; напоминания настрой в своём календаре.', 'All-day planning event, not an exam or closing time. Check the exact local time with your centre. This is not registration; set reminders in your calendar.', '終日予定であり試験開始・締切時刻ではありません。現地の正確な時刻を主催者に確認。受験申込にはなりません。通知はカレンダーで設定。')[language]}${r.source ? `\n${r.source.url}` : ''}` })), language, now);
}
