import { useEffect, useRef, useState } from 'react';
import { usePreferences } from '../lib/i18n';
import { l } from './reference-model';
import { initialHsp, type HspAnswers } from './hsp-model';
import { hspEvidenceTasks, hspSnapshotValues, loadHspSnapshot, saveHspEvidence, saveHspSnapshot } from './hsp-account';
import { HspIcon } from './HspVisuals';
import type { ToolResult } from './practical-api';

type Status = ToolResult | 'loaded' | 'tasks';
export function HspAccountActions({ answers, onRestore, onBusy }: { answers: HspAnswers; onRestore: (value: HspAnswers) => void; onBusy: (value: boolean) => void }) {
  const { language } = usePreferences();
  const text = (ru: string, en: string, jp: string) => l(ru, en, jp)[language];
  const [busy, setBusy] = useState(false);
  const [confirmLoad, setConfirmLoad] = useState(false);
  const [message, setMessage] = useState<{ status: Status; fingerprint: string; date?: string } | null>(null);
  const pending = useRef<AbortController | null>(null);
  const fingerprint = JSON.stringify(answers);
  const valid = !!hspSnapshotValues(answers), documents = hspEvidenceTasks(answers, language).length;

  async function run(action: 'save' | 'load' | 'tasks') {
    if (pending.current) return;
    const controller = new AbortController(); pending.current = controller;
    setBusy(true); onBusy(true); setMessage(null); setConfirmLoad(false);
    try {
      if (action === 'load') {
        const response = await loadHspSnapshot(controller.signal);
        if (controller.signal.aborted) return;
        if (response.snapshot) {
          onRestore(response.snapshot.values);
          setMessage({ status: 'loaded', fingerprint: JSON.stringify(response.snapshot.values), date: response.snapshot.savedAt });
          // A restore link is a one-time read, never a trigger for saving.
          const url = new URL(window.location.href); url.searchParams.delete('restore');
          window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
        } else setMessage({ status: response.status, fingerprint });
      } else {
        const status = action === 'save' ? await saveHspSnapshot(answers, language, controller.signal) : await saveHspEvidence(answers, language, controller.signal);
        if (!controller.signal.aborted) setMessage({ status: status === 'saved' && action === 'tasks' ? 'tasks' : status, fingerprint });
      }
    } finally {
      if (!controller.signal.aborted && pending.current === controller) {
        pending.current = null; setBusy(false); onBusy(false);
      }
    }
  }
  useEffect(() => {
    // Only an explicit link from the account requests restoration. Ordinary visits make no requests.
    if (new URLSearchParams(window.location.search).get('restore') === 'hsp') void run('load');
    return () => { pending.current?.abort(); pending.current = null; };
    // Initial navigation only; subsequent edits/language changes must never reload the form.
  }, []);

  const status = message?.fingerprint === fingerprint ? message.status : null;
  const messages = {
    saved: text('Расчёт сохранён в «Сохранено». Следующее сохранение обновит эту же запись.', 'Calculation saved in Saved items. Saving again updates the same entry.', '「保存済み」に保存しました。次回保存時は同じ項目を更新します。'),
    tasks: text('Подтверждения добавлены в «Мои дела». Существующие дела, сроки и отметки не изменены.', 'Evidence tasks added to My tasks. Existing tasks, dates and completion are unchanged.', '証明資料を「タスク」に追加しました。既存の項目・期限・完了状態は変更していません。'),
    loaded: text('Ответы загружены, баллы пересчитаны. Можно изменить данные и сохранить обновление.', 'Answers loaded and points recalculated. Edit and save to update.', '回答を読み込み、点数を再計算しました。編集して再保存できます。'),
    login: text('Войди в кабинет и повтори действие. Текущие ответы остаются на этой странице.', 'Sign in and retry. Your current answers stay on this page.', 'ログインして再試行してください。現在の回答はこのページに残ります。'),
    failed: text('Не удалось завершить действие. Ответы не сброшены. Проверь соединение и попробуй ещё раз.', 'Could not complete the action. Answers were not reset. Check your connection and retry.', '処理を完了できませんでした。回答は消去していません。接続を確認して再試行してください。'),
    limit: text('В «Сохранено» закончилось место. Удали ненужную запись и повтори сохранение.', 'Saved items is full. Remove an unused entry and save again.', '保存件数が上限です。不要な項目を削除して再保存してください。'),
    empty: text('Сохранённого расчёта HSP пока нет.', 'No saved HSP calculation yet.', '保存済みのHSP計算はまだありません。'),
  };
  return <section className="planning-panel hsp-account no-print" aria-labelledby="hsp-account-title" aria-busy={busy}>
    <h2 id="hsp-account-title" className="hsp-panel-title"><HspIcon name="document"/>{text('Продолжить в кабинете', 'Continue in your account', 'マイページで続ける')}</h2>
    <p className="planning-note">{text('По кнопке сохраним возраст, доход, опыт и выбранные основания в твоём аккаунте. Один расчёт HSP: новое сохранение заменит предыдущий. Файлы документов не загружаются.', 'The save button stores age, income, experience and selected criteria in your account. One HSP calculation: saving replaces the previous snapshot. No document files are uploaded.', '保存ボタンで年齢・年収・経験・選択した根拠をアカウントに保存します。HSP計算は1件で、再保存すると前回分を置き換えます。書類ファイルはアップロードしません。')}</p>
    <div className="hsp-account-buttons">
      <button type="button" className="btn" disabled={busy || !valid} onClick={() => void run('save')}>{text('Сохранить / обновить расчёт', 'Save / update calculation', '計算を保存・更新')}</button>
      <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => fingerprint === JSON.stringify(initialHsp()) ? void run('load') : setConfirmLoad(true)}>{text('Загрузить сохранённый', 'Load saved calculation', '保存した計算を読み込む')}</button>
      <button type="button" className="btn btn-secondary" disabled={busy || !valid || !documents} onClick={() => void run('tasks')}>{text(`Подтверждения в «Мои дела» · ${documents}`, `Evidence to My tasks · ${documents}`, `証明資料をタスクへ · ${documents}`)}</button>
    </div>
    {!valid && <p className="planning-note">{text('Заполни основные поля, чтобы сохранить расчёт и список подтверждений.', 'Complete the main fields to save the calculation and evidence tasks.', '基本項目を入力すると、計算と証明資料タスクを保存できます。')}</p>}
    <p className="planning-note">{text('Дела добавляются отдельно, без дублей. Если поменяешь основания, уже добавленные дела останутся — ненужные можно удалить в кабинете.', 'Tasks are added separately, without duplicates. Changing criteria keeps previously added tasks; remove unneeded ones in your account.', 'タスクは重複せず別途追加します。根拠を変更しても追加済みのタスクは残ります。不要なものはマイページで削除できます。')}</p>
    {confirmLoad && <div className="hsp-load-confirm"><p>{text('Загрузка заменит текущие ответы сохранёнными. Продолжить?', 'Loading replaces your current answers with the saved ones. Continue?', '現在の回答を保存済みの回答で置き換えます。続けますか？')}</p><div className="hsp-account-buttons"><button type="button" className="btn" disabled={busy} onClick={() => void run('load')}>{text('Заменить текущие ответы', 'Replace current answers', '現在の回答を置き換える')}</button><button type="button" className="btn btn-secondary" onClick={() => setConfirmLoad(false)}>{text('Отмена', 'Cancel', 'キャンセル')}</button></div></div>}
    <div role="status" aria-live="polite" className="hsp-account-message">{busy ? text('Подожди…', 'Working…', '処理中…') : status && <><p>{messages[status]}</p>{status === 'loaded' && message?.date && <p>{text('Сохранено:', 'Saved:', '保存日時：')} {new Date(message.date).toLocaleString(language === 'jp' ? 'ja-JP' : language === 'ru' ? 'ru-RU' : 'en-US')}</p>}</>}</div>
    <div className="hsp-account-links"><a href="account.html#saved" target="_blank" rel="noopener noreferrer">{text('Сохранено в кабинете', 'Saved items', '保存済み')} ↗</a><a href="account.html#tasks" target="_blank" rel="noopener noreferrer">{text('Мои дела', 'My tasks', 'タスク')} ↗</a></div>
  </section>;
}
