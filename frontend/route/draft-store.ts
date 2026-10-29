import { formValues } from './answers';
import type { FormValues } from './answers';

export const draftKey = 'jsgPersonalRouteDraftV1';
export const resultKey = 'jsgPersonalRouteResultV1';
interface RouteStorage { getItem: (key: string) => string | null; setItem: (key: string, value: string) => void; removeItem: (key: string) => void }
/** Parse failures do not erase or rewrite the original record. No auth data belongs here. */
export function createRouteStore(storage: () => RouteStorage, unavailable: () => void) {
  return Object.freeze({
    read(key: string): unknown {
      let value: string | null;
      try { value = storage().getItem(key); } catch { unavailable(); return null; }
      try { return JSON.parse(value ?? 'null') as unknown; } catch { return null; }
    },
    write(key: string, value: unknown): boolean {
      try { const json = JSON.stringify(value); if (json === undefined) throw new TypeError('Expected JSON value'); storage().setItem(key, json); return true; }
      catch { unavailable(); return false; }
    },
    remove(key: string): boolean { try { storage().removeItem(key); return true; } catch { unavailable(); return false; } },
  });
}
export function captureDraft(form: HTMLFormElement, question: string): FormValues & { __question: string } { return { ...formValues(form), __question: question }; }
/** Restore scalar form values only, never model objects, files or collection methods. */
export function restoreForm(form: HTMLFormElement, value: unknown): boolean {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  for (const [name, saved] of Object.entries(value)) {
    if (['__proto__', 'constructor', 'prototype'].includes(name) || saved !== null && !['string', 'number', 'boolean'].includes(typeof saved)) continue;
    const field = form.elements.namedItem(name);
    if (!field) continue;
    if (field instanceof RadioNodeList) {
      for (const radio of field) if (radio instanceof HTMLInputElement && radio.type === 'radio') radio.checked = radio.value === saved;
    } else if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement) {
      if (field instanceof HTMLInputElement && field.type === 'file') continue;
      field.value = saved === null ? '' : String(saved);
    }
  }
  return true;
}
