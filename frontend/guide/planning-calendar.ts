import type { Localized } from './content';
import type { Language } from '../lib/i18n';
import { l } from './reference-model';
import { shiftDate, validDate } from './practical-calculations';

export type CalendarMode = 'study' | 'renewal';
export type DateKind = 'plan' | 'entered' | 'rule';
export interface CalendarStep { key: string; title: Localized; note: Localized; date: string; kind: DateKind }
export const dateKindLabels: Record<DateKind, Localized> = {
  plan: l('Ориентир подготовки', 'Planning suggestion', '準備の目安'),
  entered: l('Твоя дата', 'Your date', '入力した日付'),
  rule: l('Правило ISA · с условиями', 'ISA rule · conditional', '入管の条件付きルール'),
};
export function shiftMonths(value: string, months: number): string {
  if (!validDate(value) || !Number.isInteger(months)) return '';
  const d = new Date(`${value}T00:00:00Z`), day = d.getUTCDate();
  d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  const result = d.toISOString().slice(0, 10);
  return validDate(result) ? result : '';
}
export function calendarSteps(mode: CalendarMode, anchor: string, deadline: string, sixMonths: boolean): CalendarStep[] {
  if (!validDate(anchor)) return [];
  const step = (key: string, title: Localized, note: Localized, date: string, kind: DateKind = 'plan'): CalendarStep => ({ key, title, note, date, kind });
  const rows = mode === 'study' ? [
    step('research', l('Выбрать программы и оценить расходы', 'Shortlist programmes and costs', '学校候補と費用を整理'), l('Начальный ориентир: за 10 месяцев. Если времени меньше — выясни, открыт ли нужный набор.', 'Starting suggestion: 10 months ahead. If closer, check that your intake is still open.', '最初の目安は10か月前。近い場合は希望期の募集が続いているか確認。'), shiftMonths(anchor, -10)),
    step('requirements', l('Уточнить требования и даты набора', 'Confirm requirements and intake dates', '募集要件と日程を確認'), l('За 7 месяцев: запросить требования программы, экзамены, оплату и точный срок приёма. У школ разные графики.', 'Seven months ahead: check exams, fees and the actual application deadline. School schedules differ.', '7か月前の目安：試験・納付・実際の出願期限を確認。学校ごとに異なります。'), shiftMonths(anchor, -7)),
    step('packet', l('Подготовить пакет и план финансирования', 'Prepare documents and funding plan', '書類と資金計画を準備'), l('За 5 месяцев — только ориентир проверки готовности. Если дедлайн раньше, перенеси подготовку; не жди этой даты.', 'Five months ahead is only a readiness checkpoint. If the deadline is earlier, prepare earlier; do not wait.', '5か月前は準備確認の目安のみ。締切が早ければ前倒しし、この日まで待たないでください。'), shiftMonths(anchor, -5)),
    step('travel-check', l('Проверить COE, визу и подготовку к выезду', 'Check COE, visa and travel readiness', 'COE・ビザ・渡航準備の状況確認'), l('За месяц: проверить ход процедур и жильё. Это не обещание срока выдачи; не привязывай невозвратные покупки к прогнозу.', 'One month ahead: check procedures and housing. This is not an issuance estimate; avoid non-refundable commitments based on it.', '1か月前：手続と住居を確認。交付予定の保証ではなく、予測だけで返金不可の予約をしないでください。'), shiftMonths(anchor, -1)),
    ...(validDate(deadline) ? [step('school-deadline', l('Срок подачи в программу', 'Programme application deadline', '課程の出願期限'), l('Дата введена тобой. Сверь часовой пояс, время закрытия и способ подачи с правилами школы.', 'You entered this date. Check the school’s timezone, cut-off time and submission method.', '自分で入力した日付です。学校の時間帯・締切時刻・提出方法を確認。'), deadline, 'entered')] : []),
    step('start', l('Начало учёбы', 'Course begins', '授業開始'), l('Дата из твоего плана. Ориентация и заселение могут быть раньше.', 'From your plan. Orientation and move-in may be earlier.', '計画上の日付。オリエンテーションや入居は前の場合があります。'), anchor, 'entered'),
  ] : [
    step('prepare', l('Запросить список на продление', 'Request the extension checklist', '更新書類を確認'), l('За 4 месяца — запас на подготовку, не начало приёма заявления. Свяжись со школой / работодателем.', 'Four months ahead is preparation time, not the filing window. Contact your school / employer.', '4か月前は準備の目安であり受付開始日ではありません。学校・勤務先に連絡。'), shiftMonths(anchor, -4)),
    ...(sixMonths ? [step('window', l('Проверить открытие приёма заявления', 'Check the filing window', '申請受付時期を確認'), l('Для установленного срока пребывания 6 месяцев и более ISA указывает 3 месяца до окончания. Это начало окна, не крайний срок. Онлайн-подача имеет отдельные ограничения.', 'For a granted stay of at least six months, ISA specifies three months before expiry. This is the start, not the deadline. Online filing has separate restrictions.', '許可された在留期間が6か月以上の場合は満了3か月前から。開始の目安であり締切ではありません。オンライン申請には別の制限があります。'), shiftMonths(anchor, -3), 'rule')] : []),
    step('apply-plan', l('Проверить готовность и согласовать подачу', 'Check readiness and arrange filing', '準備状況と提出を確認'), l('За месяц — личный запас, не правовой дедлайн и не гарантия срока рассмотрения. Для короткого срока пребывания уточни окно в ISA.', 'One month ahead is a personal buffer, not a legal deadline or processing guarantee. Ask ISA about short stays.', '1か月前は個人の余裕期間で、法定期限・審査期間の保証ではありません。短期の在留期間は入管へ確認。'), shiftMonths(anchor, -1)),
    step('expiry', l('Истекает текущий срок пребывания', 'Current period of stay expires', '現在の在留期限'), l('Не жди последнего дня. Нужна фактическая подача в ISA по применимым правилам; запись в календаре ничего не продлевает. Если срок уже прошёл — сразу обратись в ISA.', 'Do not wait until the last day. Actual filing under ISA rules is needed; a calendar event extends nothing. If expired, contact ISA immediately.', '最終日まで待たず、入管の規則に従って実際に申請してください。予定登録では延長されません。期限後なら直ちに入管へ。'), anchor, 'entered'),
  ];
  return rows.filter(row => validDate(row.date)).sort((a, b) => a.date.localeCompare(b.date));
}
export interface CalendarExport { key: string; title: string; note: string; date: string }
const escapeIcs = (value: string) => value.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '');
// RFC 5545 folds at 75 octets, not 75 UTF-16 characters (Russian/Japanese titles).
export function foldCalendarLine(line: string) {
  let result = '', part = '', bytes = 0;
  for (const char of line) {
    const size = new TextEncoder().encode(char).length;
    if (bytes + size > 75) { result += `${part}\r\n`; part = ' '; bytes = 1; }
    part += char; bytes += size;
  }
  return result + part;
}
export function buildCalendar(scope: string, events: CalendarExport[], language: Language, now = new Date()): string | null {
  if (!/^[a-z0-9-]{1,70}$/.test(scope) || !events.length || events.length > 12 || events.some(e => !/^[a-z0-9-]{1,40}$/.test(e.key) || !validDate(e.date) || !shiftDate(e.date, 1) || !e.title.trim() || e.title.length > 200 || e.note.length > 1200) || new Set(events.map(e => e.key)).size !== events.length) return null;
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Japan Start Guide//Preparation//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${escapeIcs(l('План Японии', 'Japan plan', '日本への準備')[language])}`];
  for (const e of events) lines.push('BEGIN:VEVENT', `UID:${scope}-${e.key}@japan-start-guide`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${e.date.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${shiftDate(e.date, 1).replace(/-/g, '')}`, `SUMMARY:${escapeIcs(e.title)}`, `DESCRIPTION:${escapeIcs(e.note)}`, 'TRANSP:TRANSPARENT', 'END:VEVENT');
  return [...lines, 'END:VCALENDAR'].map(foldCalendarLine).join('\r\n') + '\r\n';
}
