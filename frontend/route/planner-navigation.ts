import { z } from 'zod';

const index = z.number().int().nonnegative();
const pagesSchema = z.object({ school: index, dates: index, study: index.optional(), work: index.optional(), housing: index.optional(), plan: index }).strict();
export type PlannerPages = z.infer<typeof pagesSchema>;

/** Owns only the current index and mount generation; existing models/native fields own eligibility. */
export function createPlannerNavigation() {
  let current: number | null = null, count = 0, generation = 0;
  let pages: Readonly<PlannerPages> | null = null;
  const active = (token: number) => token === generation && current !== null;
  const valid = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < count;
  return {
    configure(size: number, value: unknown, selected: boolean): number {
      const next = pagesSchema.parse(value);
      if (!Number.isInteger(size) || size < 2 || size > 8 || next.school !== 0 || next.dates !== 1 || next.plan !== size - 1 || Object.values(next).some(value => value !== undefined && value >= size)) throw new Error('Invalid planner navigation');
      count = size; pages = Object.freeze(next); generation++;
      current = !selected ? 0 : current !== null && valid(current) ? current : 1;
      return generation;
    },
    current: () => current,
    active,
    canMove: (value: unknown, token: number) => active(token) && valid(value),
    move(value: unknown, token: number): boolean { if (!active(token) || !valid(value)) return false; current = value; return true; },
    page(name: string): number | null { return pages && Object.hasOwn(pages, name) ? pages[name as keyof PlannerPages] ?? null : null; },
    reset() { generation++; current = null; count = 0; pages = null; },
  };
}
