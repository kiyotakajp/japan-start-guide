import { useRef, useState } from 'react';
import { usePreferences } from '../lib/i18n';
import { l } from './reference-model';
import { PrintButton, SourceLinks } from './PlanningShared';
import { findLetterTypes, japaneseLetters, letterSources, letterTerms } from './japanese-letters';
import { letterIllustrations } from './letter-illustrations';
import { letterFieldGuides } from './letter-fields';
import { DocumentFields } from './DocumentFields';

export function JapaneseLetters() {
  const { language } = usePreferences();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState<string | null>(null);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState<{ id: string; ok: boolean } | null>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const phraseField = useRef<HTMLTextAreaElement>(null);
  const searchField = useRef<HTMLInputElement>(null);
  const entry = japaneseLetters.find(item => item.id === active);
  const illustration = entry ? letterIllustrations[entry.id] : null;
  const matches = findLetterTypes(query);
  const choose = (id: string) => {
    setActive(id); setCopied(null);
    requestAnimationFrame(() => {
      resultHeading.current?.focus({ preventScroll: true });
      resultHeading.current?.scrollIntoView({ block: 'start' });
    });
  };
  async function copyPhrase() {
    if (!entry) return;
    const id = entry.id;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(entry.phrase);
      setCopied({ id, ok: true });
    } catch { setCopied({ id, ok: false }); }
  }
  return <div className="letters-tool">
    <section className="planning-panel letters-intro" aria-labelledby="letters-start">
      <div><p className="guide-kicker">{l('Открыл конверт — что дальше?', 'Opened the envelope — what next?', '封筒を開けたら、次は？')[language]}</p>
        <h2 id="letters-start">{l('Сначала пойми, что от тебя хотят', 'First, understand what is being requested', 'まず、求められていることを確認')[language]}</h2>
        <p>{l('Выбери похожее название. Получишь памятку, а не автоматический перевод или проверку подлинности. Сумму, срок и обязанность действовать подтверждай по своему документу у отправителя.',
          'Choose a similar heading for a checklist, not an automatic translation or authenticity check. Confirm your amount, deadline and required action with the sender.',
          '近い見出しを選ぶと確認の手引きが表示されます。自動翻訳や真偽判定ではありません。金額・期限・必要な対応は原本と発行元で確認。')[language]}</p>
      </div>
      <ol className="letters-flow"><li><span>01</span>{l('Узнай тип письма', 'Identify the letter', '種類を確認')[language]}</li><li><span>02</span>{l('Проверь срок и детали', 'Check dates and details', '期限と内容を確認')[language]}</li><li><span>03</span>{l('Уточни и действуй', 'Confirm and act', '問い合わせて対応')[language]}</li></ol>
    </section>

    <div className="letters-layout">
      <section className="planning-panel letters-picker no-print" aria-labelledby="letters-picker-title">
        <h2 id="letters-picker-title">{l('Что написано сверху?', 'What does the heading say?', '書類の見出しは？')[language]}</h2>
        <label htmlFor="letters-query">{l('Название или тема письма', 'Letter heading or topic', '見出し・テーマ')[language]}</label>
        <input id="letters-query" ref={searchField} type="search" autoComplete="off" maxLength={120} value={query} aria-describedby="letters-privacy"
          placeholder={l('Например: 年金, банк, 納付書', 'For example: 年金, bank, 納付書', '例：年金、銀行、納付書')[language]}
          onChange={event => { setQuery(event.target.value); setActive(null); setCopied(null); }}/>
        <p className="planning-note" id="letters-privacy">{l('Только короткое название — без ФИО, адреса, номеров и фото. Поиск работает в браузере: введённое не отправляется и не сохраняется после ухода со страницы.',
          'Use a short heading only: no name, address, numbers or photos. This search runs in your browser; input is not sent or retained after leaving.',
          '短い見出しだけ入力。氏名・住所・番号・写真は不要です。検索はブラウザー内で動作し、入力内容は送信・ページを離れた後の保存をしません。')[language]}</p>
        <p className="letters-match-count" role="status">{l('Подходящих памяток', 'Matching guides', '該当する手引き')[language]}: {matches.length}</p>
        <div className="letters-choices" role="group" aria-label={l('Тип письма', 'Letter type', '書類の種類')[language]}>
          {matches.map(item => <button type="button" key={item.id} aria-pressed={active === item.id} aria-controls="letters-result" onClick={() => choose(item.id)}>
            <img className="letters-choice-image" src={letterIllustrations[item.id].src} alt="" width={96} height={64} loading="lazy" decoding="async"/>
            <span className="letters-choice-copy"><span>{item.title[language]}</span><small lang="ja">{item.japanese}</small></span><span className="letters-choice-arrow" aria-hidden="true">↗</span>
          </button>)}
        </div>
        {!matches.length && <div className="letters-no-match"><p>{l('Похожего типа пока нет. По одному слову нельзя надёжно определить документ. Найди отправителя, заголовок и срок; при сомнении обратись в учреждение.',
          'No matching type yet. A single word cannot reliably identify a document. Find the sender, heading and deadline; ask the organisation when unsure.',
          '該当する種類はありません。単語だけでは確実に判別できません。発行元・見出し・期限を探し、不明なら担当へ確認。')[language]}</p></div>}
        {query && <button type="button" className="btn btn-secondary" onClick={() => { setQuery(''); searchField.current?.focus(); }}>{l('Показать все типы', 'Show all types', 'すべて表示')[language]}</button>}
      </section>

      <section className="planning-panel letters-result" id="letters-result" aria-labelledby="letters-result-title">
        <p className="guide-kicker">{entry ? l('Памятка по выбранному типу', 'Guide for the selected type', '選んだ種類の手引き')[language] : l('Без догадок', 'No guesswork', '推測で決めない')[language]}</p>
        <h2 id="letters-result-title" tabIndex={-1} ref={resultHeading}>{entry ? entry.title[language] : l('Выбери письмо, чтобы увидеть разбор', 'Choose a letter to see the guide', '書類を選ぶと手引きが表示されます')[language]}</h2>
        {entry ? <>
          <p className="letters-japanese-title" lang="ja">{entry.japanese}</p>
          {illustration && <figure className="letters-sample">
            <img key={entry.id} src={illustration.src} alt={illustration.alt[language]} width={illustration.width} height={illustration.height} decoding="async"/>
            <figcaption>
              <div className="letters-sample-heading"><strong>{l('Пример того, как выглядит извещение', 'Example of what the notice looks like', '通知の見た目の例')[language]}</strong>
                <a href={illustration.src} target="_blank" rel="noopener noreferrer" className="no-print">{l('Открыть крупнее', 'View larger', '拡大して見る')[language]} ↗</a></div>
              <p>{illustration.note[language]}</p>
              <p className="letters-sample-source">{l('Источник изображения: ', 'Image source: ', '画像の出典：')[language]}<a href={illustration.source.url} target="_blank" rel="noopener noreferrer">{illustration.source.name} ↗</a></p>
              <p>{l('Оформление зависит от отправителя и года. Суммы, сроки, реквизиты и коды проверяй только в своём извещении — этот пример не предназначен для оплаты или подачи.',
                'Designs vary by sender and year. Use only your own notice for amounts, deadlines, payment details and codes; this example is not for payment or submission.',
                '様式は発行元・年度によって異なります。金額・期限・振込情報・コードはご自身の通知で確認。この例は支払・提出には使えません。')[language]}</p>
            </figcaption>
          </figure>}
          {illustration && <p className="letters-recognition"><strong>{l('На что смотреть: ', 'What to look for: ', '確認のポイント：')[language]}</strong>{illustration.clue[language]}</p>}
          <section className="letters-field-guide" aria-labelledby="letters-fields-title">
            <h3 id="letters-fields-title">{l('Что есть что — и нужно ли заполнять', 'What each field means — and who fills it in', '各欄の意味・誰が記入する？')[language]}</h3>
            <p className="planning-warning">{letterFieldGuides[entry.id].instruction[language]}</p>
            <DocumentFields fields={letterFieldGuides[entry.id].fields}/>
            {entry.id === 'pension' && <a className="btn btn-primary" href="#pension-help">{l('Пенсия: освобождение, отсрочка и заполнение', 'Pension: relief and application fields', '年金の免除・猶予と申請書の書き方')[language]} →</a>}
          </section>
          <p>{entry.meaning[language]}</p>
          <div className="letters-deadline"><h3>{l('Где искать срок', 'Where to find the deadline', '期限を探す')[language]}</h3><p>{entry.deadline[language]}</p></div>
          <h3>{l('Что сделать по шагам', 'What to do next', '次にすること')[language]}</h3>
          <div className="letters-checklist">{entry.steps.map((step, index) => <label className="planning-check" key={`${entry.id}-${index}`}>
            <input type="checkbox" checked={!!done[`${entry.id}-${index}`]} onChange={event => setDone(previous => ({ ...previous, [`${entry.id}-${index}`]: event.target.checked }))}/>
            <span>{step[language]}</span>
          </label>)}</div>
          <p className="planning-note">{l('Отметки — только для этой страницы. Это не подтверждение оплаты, подачи или получения ответа; после выхода они сбросятся.',
            'Checks are page-local only. They do not confirm payment, submission or a reply; they reset after leaving.',
            'チェックはこのページ内だけです。支払・提出・回答の確認ではなく、離れるとリセットされます。')[language]}</p>
          <div className="planning-warning"><strong>{l('Не перепутай', 'Keep in mind', '間違えやすい点')[language]}</strong><p>{entry.caution[language]}</p></div>
          <h3>{l('Куда обратиться', 'Who to contact', '相談先')[language]}</h3><p>{entry.contact[language]}</p>
          <SourceLinks items={entry.sources}/>
          <div className="planning-phrase letters-phrase">
            <label htmlFor="letters-phrase">{l('Покажи сотруднику или прочитай', 'Show the staff member or read aloud', '窓口で見せる・読み上げる')[language]}</label>
            <textarea id="letters-phrase" ref={phraseField} lang="ja" readOnly rows={2} value={entry.phrase}/>
            <small lang="ja">{entry.reading}</small><p>{entry.translation[language]}</p>
            <div className="planning-actions no-print"><button className="btn btn-primary" type="button" onClick={() => { void copyPhrase(); }}>{l('Скопировать фразу', 'Copy phrase', '文をコピー')[language]}</button>
              <button className="btn btn-secondary" type="button" onClick={() => { phraseField.current?.focus(); phraseField.current?.select(); }}>{l('Выделить текст', 'Select text', 'テキストを選択')[language]}</button></div>
            <p role="status" className="planning-status no-print">{copied?.id === entry.id && (copied.ok ? l('Фраза скопирована.', 'Phrase copied.', 'コピーしました。') : l('Копирование недоступно. Выдели текст и скопируй вручную.', 'Clipboard unavailable. Select the text and copy manually.', 'コピーできません。テキストを選択して手動でコピーしてください。'))[language]}</p>
          </div>
          <div className="planning-actions"><PrintButton/><a className="btn btn-secondary" href={`#${entry.related}`}>{l('Подробнее по теме', 'More on this topic', '関連ガイド')[language]} →</a>
            <button type="button" className="btn btn-secondary no-print" onClick={() => { searchField.current?.focus({ preventScroll: true }); searchField.current?.scrollIntoView({ block: 'center' }); }}>{l('Выбрать другое письмо', 'Choose another letter', '別の書類を選ぶ')[language]}</button></div>
        </> : <>
          <div className="letters-envelope" aria-hidden="true"><svg viewBox="0 0 160 110" fill="none" stroke="currentColor" strokeWidth="2"><rect x="26" y="20" width="105" height="75" rx="8"/><path d="m27 25 51 39 52-39M27 90l36-32m67 32-35-32"/><circle cx="125" cy="27" r="18"/><path d="M125 17v12m0 7v1"/></svg></div>
          <p>{l('Справочник не угадывает сумму или дедлайн. В разборе появятся значение письма, последовательность действий, официальные ссылки и вопрос на японском.',
            'This guide does not guess an amount or deadline. It shows the letter’s purpose, next steps, official references and a Japanese question.',
            '金額や期限は推測しません。書類の意味・手順・公式情報・問い合わせ文を表示します。')[language]}</p>
          <a href="#arrival-apps">{l('Нужен перевод всего текста? Как попросить ИИ', 'Need the whole text translated? How to ask AI', '全文の翻訳が必要？AIへの頼み方')[language]} →</a>
        </>}
      </section>
    </div>

    <section className="planning-panel letters-glossary" aria-labelledby="letters-words">
      <h2 id="letters-words">{l('Слова, которые стоит найти в письме', 'Words to look for in the letter', '書類で探す言葉')[language]}</h2>
      <dl>{letterTerms.map(term => <div key={term.japanese}><dt><span lang="ja">{term.japanese}</span><small lang="ja">{term.reading}</small></dt><dd>{term.meaning[language]}</dd></div>)}</dl>
      <div className="letters-example"><strong>{l('Учебный пример — не настоящий срок', 'Practice example — not an actual deadline', '練習用の例・実際の期限ではありません')[language]}</strong>
        <p lang="ja">納期限：令和8年11月2日</p><p>{l('«Срок уплаты: 2 ноября 2026 года». 令和8年 = 2026 год. Но 令和8年度 — название финансового года, а не конкретная дата платежа.',
          '“Payment due: 2 November 2026.” 令和8年 means 2026. But 令和8年度 is a fiscal year, not a specific payment date.',
          '「支払期限：2026年11月2日」という例です。令和8年は2026年ですが、令和8年度は年度を表し、特定の納付日ではありません。')[language]}</p>
      </div>
    </section>

    <section className="planning-panel letters-safety" aria-labelledby="letters-safety-title">
      <h2 id="letters-safety-title">{l('Сначала проверь отправителя', 'Verify the sender first', '最初に発行元を確認')[language]}</h2>
      <p>{l('Не определяй подлинность по логотипу, цвету конверта или слову «срочно». Найди учреждение через его официальный сайт и уточни письмо по независимому контакту. Не вводи пароли, PIN, My Number или номера документов в этот справочник.',
        'A logo, envelope colour or “urgent” label does not prove authenticity. Find the organisation on its official website and verify the letter through an independent contact. Do not enter passwords, PINs, My Number or document numbers here.',
        'ロゴ・封筒の色・「至急」だけでは本物と判断できません。公式サイトから連絡先を調べて確認。この手引きにはパスワード・暗証番号・マイナンバー・書類番号を入力しないでください。')[language]}</p>
      <p>{l('NTA предупреждает: требования уплаты государственных налогов и сообщения о взыскании не рассылаются ею через SMS, email или LINE. Это не правило для всех муниципалитетов и банков — порядок каждого отправителя проверяй отдельно.',
        'NTA says it does not send national-tax payment demands or seizure messages by SMS, email or LINE. This is not a rule for every municipality or bank; verify each sender’s procedure.',
        '国税庁は国税の納付要求や差押えのメッセージをSMS・メール・LINEで送らないと注意喚起しています。全自治体や銀行に共通するルールではなく、発信元ごとに確認してください。')[language]}</p>
      <SourceLinks items={[letterSources.scam, letterSources.bank]}/>
      <p className="planning-note">{l('Общая памятка, не юридическая, налоговая или медицинская консультация. Названия и оформление различаются. Оригинал письма и указания ответственного учреждения важнее примера на сайте.',
        'General guidance, not legal, tax or medical advice. Titles and formats vary. Your original letter and the responsible organisation’s instructions take priority over this example.',
        '一般的な案内で、法律・税務・医療相談ではありません。名称や様式は異なります。実際の書類と担当機関の指示を優先してください。')[language]}</p>
    </section>
  </div>;
}
