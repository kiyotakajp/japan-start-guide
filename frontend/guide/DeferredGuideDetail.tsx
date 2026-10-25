import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { usePreferences } from '../lib/i18n';
import { l } from './reference-model';

export function DeferredGuideDetail<T>({ id, title, headingId, load, children }: {
  id: string; title: string; headingId: string; load: () => Promise<T>; children: (value: T) => ReactNode;
}) {
  const { language } = usePreferences();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ id: string; value?: T; failed?: boolean }>({ id });
  const value = state.id === id ? state.value : undefined;
  const failed = state.id === id && state.failed;
  useEffect(() => {
    let active = true;
    setState({ id });
    void Promise.resolve().then(load).then(
      result => { if (active) setState({ id, value: result }); },
      () => { if (active) setState({ id, failed: true }); },
    );
    return () => { active = false; };
  }, [id, load, attempt]);
  useEffect(() => {
    if (value === undefined) return;
    const heading = document.getElementById(headingId);
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: 'start', behavior: 'auto' });
  }, [value, headingId]);

  if (value !== undefined) return children(value);
  return <section className="planning-panel" aria-busy={!failed}>
    <a className="guide-back" href="#guides">← {l('Все материалы', 'All guides', 'ガイド一覧')[language]}</a>
    <h1>{title}</h1>
    {failed ? <>
      <p role="alert">{l('Не удалось загрузить материал. Проверь соединение и попробуй ещё раз. Сохранённые данные не изменены.', 'Could not load this content. Check your connection and try again. Saved data has not changed.', '読み込めませんでした。接続を確認して再試行してください。保存済みのデータは変更されていません。')[language]}</p>
      <button className="btn btn-primary" type="button" onClick={() => setAttempt(value => value + 1)}>{l('Попробовать снова', 'Try again', '再試行')[language]}</button>
      {' '}<button className="btn btn-secondary" type="button" onClick={() => window.location.reload()}>{l('Обновить страницу', 'Reload page', 'ページを再読み込み')[language]}</button>
    </> : <p role="status">{l('Загружаю материал…', 'Loading content…', '読み込み中…')[language]}</p>}
  </section>;
}
