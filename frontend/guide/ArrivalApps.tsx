import { useRef, useState } from 'react';
import { usePreferences } from '../lib/i18n';
import { l } from './reference-model';
import { appCategories, arrivalApps, aiPrompts, type AppCategory } from './arrival-apps';
import { PrintButton, SourceLinks } from './PlanningShared';

export function ArrivalApps() {
  const { language } = usePreferences();
  const [category, setCategory] = useState<AppCategory>('all');
  const [promptId, setPromptId] = useState(aiPrompts[0]!.id);
  const [copied, setCopied] = useState<{ text: string; ok: boolean } | null>(null);
  const promptHeading = useRef<HTMLHeadingElement>(null);
  const promptField = useRef<HTMLTextAreaElement>(null);
  const active = aiPrompts.find(p => p.id === promptId)!;
  const text = active.text[language];
  const apps = arrivalApps.filter(app => category === 'all' || app.category === category);
  async function copy() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('clipboard unavailable');
      await navigator.clipboard.writeText(text);
      setCopied({ text, ok: true });
    } catch { setCopied({ text, ok: false }); }
  }
  function showPrompts() {
    promptHeading.current?.focus({ preventScroll: true });
    promptHeading.current?.scrollIntoView({ block: 'start' });
  }
  return <div className="arrival-apps">
    <section className="planning-panel apps-intro" aria-labelledby="apps-start-title">
      <div><p className="guide-kicker">{l('Телефон готов к Японии', 'Your phone, ready for Japan', '来日後に使えるスマートフォン')[language]}</p>
        <h2 id="apps-start-title">{l('Установить мало — настрой под себя', 'Install, then make it work for you', '入れるだけでなく、設定まで')[language]}</h2>
        <p>{l('Начни с предупреждений о бедствиях, маршрута до жилья и способа перевода. Платежи и бытовые сервисы подключай, когда появятся нужные номер, адрес и документы. Не нужно устанавливать всё сразу.', 'Start with disaster alerts, the route to your accommodation and translation. Add payments and local services once you have the required phone number, address and documents. You do not need every app at once.', 'まず防災通知・住まいまでの経路・翻訳を準備。電話番号・住所・書類が整ってから決済や地域サービスを追加。全部を一度に入れる必要はありません。')[language]}</p>
      </div>
      <aside><strong>{l('Перевод: рекомендация автора', 'Translation: author’s recommendation', '翻訳：筆者のおすすめ')[language]}</strong>
        <p>{l('Для перевода с объяснениями рекомендую ИИ-помощника, например ChatGPT. Обычный переводчик оставь как запасной вариант для камеры и доступных офлайн-функций.', 'For translation with explanations, I recommend an AI assistant such as ChatGPT. Keep a conventional translator as a backup for camera translation and supported offline features.', '説明付きの翻訳にはChatGPTなどのAIをおすすめします。カメラや対応するオフライン機能用に通常の翻訳アプリも予備として。')[language]}</p>
        <button className="btn btn-primary" type="button" onClick={showPrompts}>{l('Готовые запросы для ИИ', 'AI prompt templates', 'AIへの依頼文')[language]} ↓</button>
      </aside>
    </section>
    <div className="apps-filters no-print" role="group" aria-label={l('Задача приложения', 'App purpose', 'アプリの用途')[language]}>
      {(Object.keys(appCategories) as AppCategory[]).map(key => <button key={key} type="button" aria-pressed={category === key} onClick={() => setCategory(key)}>{appCategories[key][language]}</button>)}
    </div>
    <p className="apps-count" role="status">{l('В подборке', 'Showing', '表示件数')[language]}: {apps.length} / {arrivalApps.length}</p>
    <div className="apps-grid">
      {apps.map(app => <article className={`planning-panel apps-card${app.id === 'ai' ? ' apps-card-ai' : ''}`} key={app.id} aria-labelledby={`app-${app.id}`}>
        <header><span className="apps-label">{appCategories[app.category][language]}</span><span>{app.when[language]}</span></header>
        <h2 id={`app-${app.id}`}>{app.name}</h2>
        <p className="apps-purpose">{app.purpose[language]}</p>
        <details>
          <summary>{l('Как начать: 3 шага', 'Get started: 3 steps', '使い始める3ステップ')[language]}</summary>
          <ol>{app.steps.map((step, i) => <li key={i}>{step[language]}</li>)}</ol>
          <div className="apps-caution"><strong>{l('Что учесть', 'Before relying on it', '注意点')[language]}</strong><p>{app.caution[language]}</p></div>
          <SourceLinks items={app.sources}/>
        </details>
        <a className="btn btn-secondary apps-official" href={app.link.url} target="_blank" rel="noopener noreferrer">{l('Официальная страница / инструкция', 'Official page / instructions', '公式ページ・手順')[language]} ↗<span className="guide-visually-hidden"> — {app.name}</span></a>
        {app.id === 'ai' && <button className="apps-prompt-link" type="button" onClick={showPrompts}>{l('Выбрать запрос для перевода', 'Choose a translation prompt', '翻訳の依頼文を選ぶ')[language]} ↓</button>}
      </article>)}
    </div>
    <section className="planning-panel apps-prompts" aria-labelledby="apps-prompt-heading">
      <h2 id="apps-prompt-heading" ref={promptHeading} tabIndex={-1}>{l('Как попросить ИИ перевести и объяснить', 'Ask AI to translate and explain', 'AIに翻訳・説明を頼む方法')[language]}</h2>
      <a href="#japanese-letters">{l('Пришло официальное письмо? Сначала разбери его тип и сроки', 'Received an official letter? Check its type and deadlines first', '通知が届いたら、まず書類の種類と期限を確認')[language]} →</a>
      <p>{l('Выбери ситуацию, скопируй запрос и замени […] в своём ИИ-сервисе. Здесь нет отправки в ИИ и загрузки документов — кнопка копирует только готовый текст.', 'Choose a situation, copy the prompt and replace […] in your AI service. This page does not send anything to AI or accept documents; the button only copies a template.', '状況を選んで依頼文をコピーし、利用するAIで[…]を置き換えます。このページはAIへの送信や書類の受付を行わず、定型文だけをコピーします。')[language]}</p>
      <div className="apps-filters" role="group" aria-label={l('Ситуация для перевода', 'Translation scenario', '翻訳の場面')[language]}>{aiPrompts.map(p => <button key={p.id} type="button" aria-pressed={p.id === promptId} onClick={() => { setPromptId(p.id); setCopied(null); }}>{p.title[language]}</button>)}</div>
      <label htmlFor="apps-prompt">{active.title[language]}</label>
      <textarea id="apps-prompt" ref={promptField} rows={7} readOnly value={text}/>
      <div className="planning-actions"><button type="button" className="btn btn-primary" onClick={() => { void copy(); }}>{l('Скопировать запрос', 'Copy prompt', '依頼文をコピー')[language]}</button><button type="button" className="btn btn-secondary" onClick={() => { promptField.current?.focus(); promptField.current?.select(); }}>{l('Выделить текст', 'Select text', 'テキストを選択')[language]}</button></div>
      <p className="planning-status" role="status">{copied?.text === text && (copied.ok ? l('Запрос скопирован. Замени […] перед отправкой.', 'Copied. Replace […] before sending.', 'コピーしました。送信前に[…]を置き換えてください。') : l('Копирование недоступно. Нажми «Выделить текст» и скопируй вручную.', 'Clipboard unavailable. Select the text and copy manually.', 'コピーできません。「テキストを選択」から手動でコピーしてください。'))[language]}</p>
      <div className="apps-caution"><strong>{l('Перед отправкой и перед действием', 'Before sending and acting', '送信・行動する前に')[language]}</strong><p>{l('Убери личные данные до загрузки. Попроси не додумывать неразборчивое и отделять перевод от пояснений. Ответ ИИ не подтверждает обязанность платить, право на визу или медицинское решение: важное сверяй с оригиналом и ответственным специалистом.', 'Remove personal data before uploading. Ask AI not to invent unreadable parts and to separate translation from explanation. AI output does not establish a payment obligation, visa eligibility or a medical decision: verify consequential details with the original and a responsible professional.', 'アップロード前に個人情報を除き、読めない所を補わず翻訳と解説を分けるよう依頼。AIの回答は支払義務・在留資格・医療判断の根拠になりません。重要事項は原文と担当専門家に確認。')[language]}</p></div>
    </section>
    <section className="planning-panel apps-finish"><h2>{l('Проверка перед первым днём', 'Before day one', '初日前の確認')[language]}</h2><ul>
      <li>{l('Оповещения настроены и проверены; понятен план действий при бедствии.', 'Alerts are configured and tested; you understand your disaster action plan.', '通知を設定・確認し、災害時の行動を把握。')[language]}</li>
      <li>{l('Адрес жилья и маршрут сохранены отдельно на случай потери связи.', 'Your address and route are saved separately in case connectivity is lost.', '通信できない場合に備えて住まいの住所と経路を別途保存。')[language]}</li>
      <li>{l('Перевод проверен на коротком примере; есть запасной способ объясниться.', 'Translation has been tested on a short example, with a communication fallback.', '短い例で翻訳を確認し、別の伝え方も準備。')[language]}</li>
      <li>{l('Платные функции, разрешения и условия регистрации прочитаны до подключения.', 'Paid features, permissions and registration terms are reviewed before setup.', '有料機能・権限・登録条件を利用前に確認。')[language]}</li>
    </ul><p>{l('Набор рекомендаций, а не заявление, что автор лично пользуется каждым сервисом. Оформление меню и доступность могут меняться — официальные инструкции указаны у каждой карточки.', 'A curated recommendation list, not a claim that the author personally uses every service. Menus and availability may change; each card links to official instructions.', 'おすすめの一覧であり、筆者が全サービスを使用しているとの主張ではありません。画面や提供状況は変わるため、各カードの公式案内も確認。')[language]}</p><div className="planning-actions"><PrintButton/><a className="btn btn-secondary" href="#arrival">{l('Первые шаги после приезда', 'First steps after arrival', '来日後の最初の手続き')[language]} →</a></div></section>
  </div>;
}
