import type { Language } from './languages';

export const resetCopy = {
  ru: { title: 'Начать маршрут заново?', text: 'Выбранные школы, расчёт и следующие этапы текущего черновика будут сброшены. Ранее сохранённый маршрут в кабинете останется.', cancel: 'Продолжить текущий маршрут', confirm: 'Да, начать заново', unavailable: 'Не удалось открыть подтверждение сброса. Текущий план не изменён.' },
  en: { title: 'Start a new route?', text: 'Schools, costs and next stages in this draft will be reset. A previously saved account route will remain.', cancel: 'Keep my current route', confirm: 'Yes, start again', unavailable: 'The reset confirmation could not be opened. Your current plan is unchanged.' },
  jp: { title: '最初から作り直しますか？', text: 'この下書きの学校・費用・次の段階はリセットされます。アカウントに保存済みのルートは残ります。', cancel: '現在のルートを続ける', confirm: 'はい、作り直す', unavailable: 'リセットの確認画面を開けませんでした。現在のプランは変更されていません。' },
};
export function ResetDialog({ language, busy, onDismiss, onConfirm }: { language: Language; busy: boolean; onDismiss: () => void; onConfirm: () => void }) {
  const c = resetCopy[language];
  return <dialog className="route-reset-dialog" aria-labelledby="route-reset-title" aria-describedby="route-reset-text" onClose={onDismiss} onCancel={event => { event.preventDefault(); onDismiss(); }}>
    <h2 id="route-reset-title">{c.title}</h2><p id="route-reset-text">{c.text}</p>
    <button type="button" className="btn btn-primary" data-cancel-reset autoFocus onClick={onDismiss}>{c.cancel}</button>
    <button type="button" className="btn btn-secondary" data-confirm-reset disabled={busy} onClick={() => { if (!busy) onConfirm(); }}>{c.confirm}</button>
  </dialog>;
}
