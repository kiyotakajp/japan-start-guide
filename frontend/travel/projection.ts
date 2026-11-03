/** Shared bounded readers for detached travel presentation packets, never saved models. */
export function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Expected travel record');
  return value as Record<string, unknown>;
}
export function text(value: unknown, limit = 12000): string {
  if (typeof value !== 'string' || value.length > limit) throw Error('Expected travel text');
  return value;
}
export function list<T>(value: unknown, read: (value: unknown, index: number) => T, limit = 100): T[] {
  if (!Array.isArray(value) || value.length > limit) throw Error('Expected travel list');
  return value.map(read);
}
