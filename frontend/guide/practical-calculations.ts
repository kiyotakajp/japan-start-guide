export const salaryKeys = ['gross', 'insurance', 'incomeTax', 'residentTax', 'other', 'expenses'] as const;
export type SalaryValues = Record<typeof salaryKeys[number], string>;
export const emptySalary = (): SalaryValues => ({ gross: '', insurance: '', incomeTax: '', residentTax: '', other: '', expenses: '' });
export const sampleSalary: SalaryValues = { gross: '300000', insurance: '45000', incomeTax: '6000', residentTax: '12000', other: '2000', expenses: '160000' };
export function numberInput(value: string, max: number, whole = false): number | null {
  if (!/^\d+(?:\.\d+)?$/.test(value.trim())) return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 && n <= max && (!whole || Number.isInteger(n)) ? n : null;
}
export function salaryResult(values: SalaryValues) {
  const parsed = salaryKeys.map(k => numberInput(values[k], 100_000_000, true));
  if (parsed.some(v => v === null)) return null;
  const [gross, insurance, incomeTax, residentTax, other, expenses] = parsed as number[];
  const deductions = insurance! + incomeTax! + residentTax! + other!;
  if (deductions > gross!) return null;
  return { gross: gross!, deductions, net: gross! - deductions, expenses: expenses!, remaining: gross! - deductions - expenses! };
}
export interface AttendanceValues { total: string; missed: string; target: string }
export const emptyAttendance = (): AttendanceValues => ({ total: '', missed: '', target: '' });
export function attendanceResult(v: AttendanceValues) {
  const total = numberInput(v.total, 100_000), missed = numberInput(v.missed, 100_000), target = numberInput(v.target, 100);
  if (total === null || total === 0 || missed === null || missed > total || target === null || target === 0) return null;
  const attended = total - missed, percentage = attended / total * 100;
  return { attended, total, percentage, target, belowTarget: percentage < target };
}
export function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '2000-01-01' || value > '2100-12-31') return false;
  const d = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === value;
}
export function localDay(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
export function shiftDate(value: string, days: number) {
  if (!validDate(value) || !Number.isInteger(days)) return '';
  const d = new Date(`${value}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + days);
  const result = d.toISOString().slice(0, 10);
  return validDate(result) ? result : '';
}
export function daysBetween(from: string, to: string) {
  return validDate(from) && validDate(to) ? Math.round((Date.parse(to) - Date.parse(from)) / 86400000) : null;
}
export function snapshotValues(value: unknown, kind: 'salary' | 'attendance'): SalaryValues | AttendanceValues | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const keys = kind === 'salary' ? salaryKeys : ['total', 'missed', 'target'];
  const data = value as Record<string, unknown>;
  if (!keys.every(key => typeof data[key] === 'string' && (data[key] as string).length <= 16)) return null;
  if (kind === 'salary') {
    const v = Object.fromEntries(keys.map(k => [k, data[k]])) as SalaryValues;
    return salaryResult(v) ? v : null;
  }
  const v = Object.fromEntries(keys.map(k => [k, data[k]])) as unknown as AttendanceValues;
  return attendanceResult(v) ? v : null;
}
