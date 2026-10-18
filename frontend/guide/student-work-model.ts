// All timestamps are Japan wall-clock minutes, independent of the browser timezone.
export const studentWorkChecked = '2026-10-18';
export const journalKey = 'jsg.student-work.v1';
export const maxShifts = 60;
export interface Interval { start: string; end: string }
export interface Shift extends Interval { id: string; employer: string; rate: string; kind: 'actual' | 'planned'; breaks: Interval[] }
export interface Journal { version: 1; shifts: Shift[]; permission: boolean; holiday: boolean; from: string; to: string }
export const emptyJournal = (): Journal => ({ version: 1, shifts: [], permission: false, holiday: false, from: '', to: '' });
export type WorkError = 'format' | 'employer' | 'time' | 'rate' | 'breaks' | 'overlap' | 'limit' | 'holiday';
const dayMinutes = 1440;
export function stamp(value: string): number {
  if (!/^20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return NaN;
  const [y, m, d, h, min] = value.split(/[-T:]/).map(Number) as [number, number, number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d, h, min));
  return date.toISOString().slice(0, 16) === value ? date.getTime() / 60000 : NaN;
}
export const dateStamp = (value: string) => stamp(`${value}T00:00`);
export const dateString = (minutes: number) => new Date(minutes * 60000).toISOString().slice(0, 10);
export function japanToday() { return new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10); }
export function weekStart(value: string): number {
  const n = dateStamp(value);
  return Number.isFinite(n) ? n - ((new Date(n * 60000).getUTCDay() + 6) % 7) * dayMinutes : NaN;
}
export function shiftError(shift: Shift, others: Shift[] = []): WorkError | '' {
  if (!shift.employer.trim() || shift.employer.length > 50 || /[\x00-\x1f]/.test(shift.employer)) return 'employer';
  const start = stamp(shift.start), end = stamp(shift.end);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || end - start > dayMinutes) return 'time';
  if (shift.rate !== '' && (!/^\d{1,6}$/.test(shift.rate) || +shift.rate < 1 || +shift.rate > 100000)) return 'rate';
  if (shift.breaks.length > 3) return 'breaks';
  const rest = shift.breaks.map(x => [stamp(x.start), stamp(x.end)] as const).sort((a, b) => a[0] - b[0]);
  if (rest.some(([a, b], i) => !Number.isFinite(a) || !Number.isFinite(b) || a < start || b > end || b <= a || (i > 0 && a < rest[i - 1]![1]))) return 'breaks';
  if (rest.reduce((sum, [a, b]) => sum + b - a, 0) >= end - start) return 'breaks';
  // Even a break cannot be booked as another concurrent shift.
  if (others.some(x => x.id !== shift.id && start < stamp(x.end) && end > stamp(x.start))) return 'overlap';
  return '';
}
const object = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const fields = (x: Record<string, unknown>, keys: string[]) => Object.keys(x).every(k => keys.includes(k)) && keys.every(k => Object.hasOwn(x, k));
function isInterval(x: unknown): x is Interval {
  return object(x) && fields(x, ['start', 'end']) && typeof x.start === 'string' && typeof x.end === 'string';
}
export function holidayValid(j: Journal): boolean { return Number.isFinite(dateStamp(j.from)) && Number.isFinite(dateStamp(j.to)) && j.to >= j.from; }
export function parseJournal(input: unknown): { journal: Journal; error: '' } | { journal: null; error: WorkError } {
  if (!object(input) || !fields(input, ['version', 'shifts', 'permission', 'holiday', 'from', 'to']) || input.version !== 1 || !Array.isArray(input.shifts) || typeof input.permission !== 'boolean' || typeof input.holiday !== 'boolean' || typeof input.from !== 'string' || typeof input.to !== 'string') return { journal: null, error: 'format' };
  if (input.shifts.length > maxShifts) return { journal: null, error: 'limit' };
  const shifts: Shift[] = [];
  for (const x of input.shifts) {
    if (!object(x) || !fields(x, ['id', 'employer', 'start', 'end', 'rate', 'kind', 'breaks']) || typeof x.id !== 'string' || !/^[a-zA-Z0-9-]{1,64}$/.test(x.id) || shifts.some(s => s.id === x.id) || typeof x.employer !== 'string' || typeof x.start !== 'string' || typeof x.end !== 'string' || typeof x.rate !== 'string' || !['actual', 'planned'].includes(String(x.kind)) || !Array.isArray(x.breaks) || !x.breaks.every(isInterval)) return { journal: null, error: 'format' };
    const shift: Shift = { id: x.id, employer: x.employer.trim(), start: x.start, end: x.end, rate: x.rate, kind: x.kind as Shift['kind'], breaks: x.breaks.map(b => ({ start: b.start, end: b.end })) };
    const error = shiftError(shift, shifts);
    if (error) return { journal: null, error };
    shifts.push(shift);
  }
  const journal: Journal = { version: 1, shifts, permission: input.permission, holiday: input.holiday, from: input.from, to: input.to };
  if ((journal.from && !Number.isFinite(dateStamp(journal.from))) || (journal.to && !Number.isFinite(dateStamp(journal.to))) || (journal.holiday && !holidayValid(journal))) return { journal: null, error: 'holiday' };
  return { journal, error: '' };
}
export function segments(shift: Shift): [number, number][] {
  const result: [number, number][] = [];
  let cursor = stamp(shift.start);
  for (const b of [...shift.breaks].sort((a, b) => a.start.localeCompare(b.start))) {
    if (stamp(b.start) > cursor) result.push([cursor, stamp(b.start)]);
    cursor = stamp(b.end);
  }
  if (cursor < stamp(shift.end)) result.push([cursor, stamp(shift.end)]);
  return result;
}
export const workMinutes = (shift: Shift) => segments(shift).reduce((sum, [a, b]) => sum + b - a, 0);
export function minutesWithin(shift: Shift, start: number, end: number) {
  return segments(shift).reduce((sum, [a, b]) => sum + Math.max(0, Math.min(b, end) - Math.max(a, start)), 0);
}
export function holidayDay(j: Journal, day: number) { return j.holiday && holidayValid(j) && day >= dateStamp(j.from) && day <= dateStamp(j.to); }
export function weekReport(j: Journal, anchor: string) {
  const start = weekStart(anchor), end = start + 7 * dayMinutes;
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = start + i * dayMinutes;
    const actual = j.shifts.filter(s => s.kind === 'actual').reduce((n, s) => n + minutesWithin(s, day, day + dayMinutes), 0);
    const planned = j.shifts.filter(s => s.kind === 'planned').reduce((n, s) => n + minutesWithin(s, day, day + dayMinutes), 0);
    return { date: dateString(day), actual, planned, holiday: holidayDay(j, day) };
  });
  const included = j.shifts.filter(s => minutesWithin(s, start, end) > 0);
  const sum = (kind: Shift['kind']) => included.filter(s => s.kind === kind).reduce((n, s) => n + minutesWithin(s, start, end), 0);
  const pay = (kind: Shift['kind']) => included.filter(s => s.kind === kind && s.rate !== '').reduce((n, s) => n + minutesWithin(s, start, end) * +s.rate / 60, 0);
  const employers = [...new Set(included.map(s => s.employer))].map(name => ({ name, minutes: included.filter(s => s.employer === name).reduce((n, s) => n + minutesWithin(s, start, end), 0) }));
  // A conservative planning warning across the displayed week's edges, NOT a legal definition of a week.
  let rolling = 0, mixed = false;
  for (let day = start - 6 * dayMinutes; day < end; day += dayMinutes) {
    const total = j.shifts.reduce((n, s) => n + minutesWithin(s, day, day + 7 * dayMinutes), 0);
    const holidays = Array.from({ length: 7 }, (_, i) => holidayDay(j, day + i * dayMinutes)).filter(Boolean).length;
    if (!holidays) rolling = Math.max(rolling, total);
    if (holidays > 0 && holidays < 7 && total > 0) mixed = true;
  }
  const holidayExceeded = days.some(d => d.holiday && d.actual + d.planned > 480) || included.some(s => holidayDay(j, dateStamp(s.start.slice(0, 10))) && workMinutes(s) > 480);
  const shortBreak = included.some(s => {
    const work = workMinutes(s), rest = stamp(s.end) - stamp(s.start) - work;
    return (work > 480 && rest < 60) || (work > 360 && rest < 45);
  });
  return { start: dateString(start), end: dateString(end - dayMinutes), days, actual: sum('actual'), planned: sum('planned'), actualPay: pay('actual'), plannedPay: pay('planned'), missingRate: included.filter(s => !s.rate).length, employers, rolling, mixed, holidayExceeded, shortBreak };
}
