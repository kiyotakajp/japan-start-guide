import { z } from 'zod';

export const plannerShellSchema = z.object({ language: z.enum(['ru', 'en', 'jp']),
  intro: z.object({ eyebrow: z.string(), title: z.string(), text: z.string(), privacy: z.string() }),
  validation: z.string(), login: z.string(), failed: z.string(),
});
export type PlannerShellData = z.infer<typeof plannerShellSchema>;
export type PlannerNotice = { kind: 'validation' | 'login' | 'failed' | 'timeout' } | { kind: 'text'; text: string };
export const plannerShellCopy = {
  ru: { loading: 'Готовим анкету…', saved: 'Открываем сохранённый маршрут… Можно не ждать и продолжить с местным черновиком.', local: 'Продолжить с черновиком на этом устройстве', timeout: 'Загрузка сохранённого маршрута заняла слишком много времени. Открыт черновик на этом устройстве; ответы не потеряны. Сохранённый маршрут можно открыть позже из кабинета.', storage: 'Браузер не даёт изменить локальные данные. Анкета работает, но сохранение и сброс черновика на этом устройстве не подтверждены. Сохрани маршрут в кабинет перед закрытием.' },
  en: { loading: 'Preparing your questionnaire…', saved: 'Opening your saved route… You can continue with the draft on this device without waiting.', local: 'Continue with the draft on this device', timeout: 'Loading the saved route took too long. The draft on this device is open; your answers are preserved. You can open the saved route from your account later.', storage: 'Browser storage is unavailable. The questionnaire works, but saving or resetting this device\'s draft cannot be confirmed. Save your route to your account before closing.' },
  jp: { loading: '質問を準備しています…', saved: '保存済みルートを開いています… 待たずに、この端末の下書きを続けることもできます。', local: 'この端末の下書きを続ける', timeout: '保存済みルートの読み込みに時間がかかっています。この端末の下書きを開きました。回答は保持されています。保存済みルートは後でマイページから開けます。', storage: 'ブラウザの保存領域を利用できません。質問には回答できますが、この端末の下書きの保存・リセットは確認できません。閉じる前にマイページへ保存してください。' },
} as const;
export function PlannerIntroduction({ data }: { data: PlannerShellData }) {
  return <><div><p className="ui-eyebrow">{data.intro.eyebrow}</p><h1>{data.intro.title}</h1><p>{data.intro.text}</p></div><p className="route-privacy">{data.intro.privacy}</p></>;
}
export function PlannerStartup({ language, pending, onContinue }: { language: PlannerShellData['language']; pending: boolean; onContinue: () => void }) {
  const c = plannerShellCopy[language];
  return <><p role="status" data-route-startup-status>{pending ? c.saved : c.loading}</p><button type="button" className="btn btn-secondary" data-route-start-local hidden={!pending} onClick={() => { if (pending) onContinue(); }}>{c.local}</button></>;
}
export function PlannerError({ data, notice }: { data: PlannerShellData; notice: PlannerNotice | null }) {
  if (!notice) return null;
  if (notice.kind === 'login') return <a href="account.html#saved">{data.login}</a>;
  return <>{notice.kind === 'text' ? notice.text : notice.kind === 'timeout' ? plannerShellCopy[data.language].timeout : data[notice.kind]}</>;
}
