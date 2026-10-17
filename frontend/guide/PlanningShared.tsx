import { useState } from 'react';
import { usePreferences } from '../lib/i18n';
import { l, type ReferenceSource } from './reference-model';
import type { Localized } from './content';
import { savePlannerTasks, type ToolResult } from './practical-api';
export function SourceLinks({ items }: { items: ReferenceSource[] }) {
  return <div className="planning-sources">{items.map(s => <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{s.title} ↗</a>)}</div>;
}
export function SaveMessage({ status, documents = false }: { status: ToolResult | ''; documents?: boolean }) {
  const { language } = usePreferences();
  const messages = {
    saved: l('Добавлено в «Мои дела». Уже существующие задачи и их отметки не изменены.', 'Added to My tasks. Existing tasks and completion marks were preserved.', '「やること」に追加しました。既存の項目・完了状態は変更していません。'),
    login: l('Войди в кабинет, чтобы добавить дела. До перехода можно распечатать этот список.', 'Sign in to add tasks. You can print this list before leaving.', '項目を追加するにはログインしてください。移動前に印刷もできます。'),
    failed: l('Не удалось подтвердить сохранение. Попробуй ещё раз — повтор не создаст дубликаты.', 'Could not confirm saving. Retry safely without duplicating tasks.', '保存を確認できませんでした。再試行しても重複登録されません。'),
    limit: l('Не удалось добавить дела: проверь доступное место в кабинете.', 'Could not add tasks: check account capacity.', '追加できませんでした。マイページの保存上限を確認してください。'),
    empty: l('Нет выбранных дел.', 'No tasks selected.', '項目が選ばれていません。'),
  };
  const savedDocuments = l('Добавлено в общие документы. Отметки видны в разделе «Документы» и прогрессе «Все дела». Уже существующие задачи и их отметки не изменены.', 'Added to shared documents. Marks appear in Documents and All tasks progress. Existing tasks and completion marks were preserved.', '共通の書類に追加しました。「書類」と「すべてのタスク」の進捗に反映されます。既存の項目・完了状態は変更していません。');
  return <p className="planning-status no-print" role="status" aria-live="polite">{status && <>{documents && status === 'saved' ? savedDocuments[language] : messages[status][language]} <a href={documents ? 'account.html?documents=general#documents' : 'account.html#tasks'}>{documents ? l('Мои документы', 'My documents', '書類')[language] : l('Мои дела', 'My tasks', 'やること')[language]} →</a></>}</p>;
}
export function PrintButton() {
  const { language } = usePreferences();
  return <button type="button" className="btn btn-secondary no-print" onClick={() => window.print()}>{l('Печать / сохранить PDF', 'Print / save PDF', '印刷・PDF保存')[language]}</button>;
}

export interface ActionItem { key: string; title: Localized }
export function ActionChecklist({ scope, title, items }: { scope: string; title: Localized; items: ActionItem[] }) {
  const { language } = usePreferences();
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [status, setStatus] = useState<ToolResult | ''>('');
  const [busy, setBusy] = useState(false);
  async function save() {
    if (busy) return;
    setBusy(true); setStatus('');
    try { setStatus(await savePlannerTasks(scope, items.map(x => ({ key: x.key, title: `${title[language]}: ${x.title[language]}`, dueDate: '', completed: !!done[x.key] })))); }
    finally { setBusy(false); }
  }
  return <section className="planning-checklist">
    <h3>{l('Подготовь по списку', 'Your preparation checklist', '準備チェックリスト')[language]}</h3>
    <div className="planning-documents">{items.map(x => <label className="planning-check" key={x.key}><input type="checkbox" checked={!!done[x.key]} disabled={busy} onChange={e => { setDone({ ...done, [x.key]: e.target.checked }); setStatus(''); }}/><span>{x.title[language]}</span></label>)}</div>
    <div className="planning-actions"><button className="btn btn-primary" type="button" disabled={busy} onClick={() => { void save(); }}>{busy ? l('Сохраняю…','Saving…','保存中…')[language] : l('Добавить список в мои дела','Add checklist to my tasks','やることに追加')[language]}</button><PrintButton/></div>
    <SaveMessage status={status}/>
    <p className="planning-note">{l('До сохранения отметки остаются только на этой странице. Повторное добавление не меняет уже сохранённые дела. Документы и личные данные загружать не нужно.', 'Marks stay on this page until saved. Re-import preserves existing tasks. No documents or personal data need uploading.', '保存前のチェックはこのページ内だけです。再追加しても既存の項目は変わりません。書類や個人情報のアップロードは不要です。')[language]}</p>
  </section>;
}
