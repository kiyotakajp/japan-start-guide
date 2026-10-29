import { z } from 'zod';
import type { SaveFeedbackState } from './save-feedback';

export const saveControlsSchema = z.object({
  language: z.enum(['ru', 'en', 'jp']),
  copy: z.object({ saveAccount: z.string(), restart: z.string(), login: z.string(), localSaved: z.string(), saving: z.string(), saveFailed: z.string(), accountSaved: z.string() }),
  success: z.object({ career: z.string(), work: z.string(), travel: z.string() }),
});
export type SaveControlsData = z.infer<typeof saveControlsSchema>;
export const sidebarSaveSchema = z.object({ save: z.string(), saving: z.string(), saved: z.string() });
type SidebarCopy = z.infer<typeof sidebarSaveSchema>;
const extra = {
  ru: { guest: 'План пока только в этом браузере. Войди — вернём тебя к нему, чтобы завершить сохранение в кабинет.', partial: 'Сам маршрут сохранён в кабинете, но задачи добавлены не полностью. Нажми «Сохранить» ещё раз, чтобы повторить запись. План на устройстве не изменён.', open: 'Перейти к моему маршруту в кабинете →', study: 'Учебный план, расчёт и шесть этапов добавлены в кабинет.' },
  en: { guest: 'Your plan is still only in this browser. Sign in and we will bring you back to finish saving it to your account.', partial: "The route is saved to your account, but not all tasks were added. Press Save again to retry. Your device's plan is unchanged.", open: 'Open my route in the account →', study: 'Study plan, budget and six stages saved to your account.' },
  jp: { guest: 'プランはまだこのブラウザーにのみ保存されています。ログイン後、このプランに戻ってアカウントへの保存を完了できます。', partial: 'ルートはアカウントに保存されましたが、タスクの保存は完了していません。保存ボタンで再試行できます。この端末のプランは変更されていません。', open: 'アカウントでマイルートを見る →', study: '留学プラン、費用計算、6つのステップを保存しました。' },
};
const storageCopy = {
  ru: 'Не удалось подтвердить сохранение в этом браузере. План открыт; сохрани его в кабинет перед закрытием.',
  en: 'Saving in this browser could not be confirmed. Your plan is open; save it to your account before closing.',
  jp: 'このブラウザーへの保存を確認できませんでした。プランは開いたままです。閉じる前にアカウントへ保存してください。',
};
export function saveControlView(state: SaveFeedbackState, data: SaveControlsData) {
  const c = data.copy, e = extra[data.language], busy = state.phase === 'saving', saved = state.phase === 'saved';
  const success = { general: c.accountSaved, study: e.study, ...data.success };
  const messages = { local: c.localSaved, storage: storageCopy[data.language], saving: c.saving, saved: success[state.kind], login: e.guest, failed: c.saveFailed, partial: e.partial };
  // Links are constructed from enumerated goals, never supplied URLs or HTML.
  const href = saved && state.goal ? `account.html?route=${encodeURIComponent(state.goal)}#overview` : state.phase === 'login' ? 'account.html?continue=route' : 'account.html#saved';
  return { busy, saved, disabled: busy || saved, message: state.notice ?? messages[state.phase], href, linkHidden: !saved && state.phase !== 'login', linkLabel: saved ? e.open : c.login };
}
interface Props { state: SaveFeedbackState; data: SaveControlsData; onSave: () => void; onRestart: () => void }
export function SaveControls({ state, data, onSave, onRestart }: Props) {
  const view = saveControlView(state, data);
  return <><button className="btn btn-primary" type="button" data-save-route disabled={view.disabled} onClick={() => { if (!view.disabled) onSave(); }}>{data.copy.saveAccount}</button>
    <button className="btn btn-secondary" type="button" data-restart-route disabled={view.busy} onClick={() => { if (!view.busy) onRestart(); }}>{data.copy.restart}</button>
    <a className="route-login-link" href={view.href} hidden={view.linkHidden} data-route-saved={view.saved ? 'true' : undefined}>{view.linkLabel}</a>
    <p className="route-save-status" role="status" aria-live="polite" aria-atomic="true">{view.message}</p></>;
}
export function SidebarSaveControls({ state, data, copy, onSave }: Omit<Props, 'onRestart'> & { copy: SidebarCopy }) {
  const view = saveControlView(state, data);
  return <><button className="btn btn-secondary next-save" type="button" data-next-save disabled={view.disabled} onClick={() => { if (!view.disabled) onSave(); }}>
    <svg className="next-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4V3Z" /></svg>
    <span>{view.busy ? copy.saving : view.saved ? copy.saved : copy.save}</span></button>
    <p className="next-save-status" role="status" aria-live="polite" aria-atomic="true">{view.message}</p>
    <a className="next-login" href={view.href} hidden={view.linkHidden}>{view.linkLabel}</a></>;
}
