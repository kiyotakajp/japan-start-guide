import type { Language } from './languages';

// Presentation only: amounts and priorities come from the existing calculators.
export interface ResultSummaryProps {
  language: Language;
  journey?: boolean;
  paths: { title: string; context?: string; city?: string; dates?: string; duration?: string; type?: string;
    media?: { src: string; alt: string; source?: string; author?: string; license?: string; licenseUrl?: string; position?: string } }[];
  costs: { label: string; value: string }[];
  note: string;
  pending: string[];
  next: { label: string; description?: string; run: () => void };
  busy: boolean;
}
export const resultCopy = {
  ru: { path: 'Твой путь', cost: 'Расходы', pending: 'Что уточнить', next: 'Следующий шаг', more: 'Остальные уточнения', details: 'Этапы, расчёт и пояснения', costDetails: 'Подробный расчёт', preparation: 'Все шаги подготовки', sources: 'Условия и источники', confirm: 'Перед оплатой подтверди цены и условия у организаций.', save: 'Сохранить этот план', openAccount: 'Открыть в кабинете', duration: 'Уточнить длительность', people: 'Уточнить число участников', city: 'Выбрать город', date: 'Уточнить даты', explore: 'Посмотреть варианты', incomplete: 'Предварительный план. Можно сохранить сейчас и дополнить позже.' },
  en: { path: 'Your path', cost: 'Costs', pending: 'What to confirm', next: 'Next step', more: 'Other details to confirm', details: 'Stages, calculations and explanations', costDetails: 'Detailed costs', preparation: 'All preparation steps', sources: 'Conditions and sources', confirm: 'Confirm prices and conditions with the providers before paying.', save: 'Save this plan', openAccount: 'Open in my account', duration: 'Confirm the duration', people: 'Confirm the number of travelers', city: 'Choose a city', date: 'Confirm dates', explore: 'Explore options', incomplete: 'Preliminary plan. Save it now and add details later.' },
  jp: { path: 'あなたのルート', cost: '費用', pending: '確認すること', next: '次の一歩', more: 'その他の確認事項', details: '各段階・計算・説明', costDetails: '費用の詳細', preparation: '準備の全ステップ', sources: '条件と出典', confirm: '支払い前に各機関へ料金と条件を確認してください。', save: 'このプランを保存', openAccount: 'アカウントで見る', duration: '日数を確認', people: '旅行人数を確認', city: '都市を選ぶ', date: '日程を確認', explore: '選択肢を見る', incomplete: '仮のプランです。今保存して後から詳細を追加できます。' },
} as const;

const journeyCopy = {
  ru: { path: 'Твой путь в Японии', hint: 'Выбранный маршрут с основными этапами и сроками', total: 'Общий расчёт маршрута', photo: 'Источник фото', work: 'План, не трудоустройство' },
  en: { path: 'Your journey in Japan', hint: 'Your selected stages and planned dates', total: 'Whole-route estimate', photo: 'Photo source', work: 'A plan, not a job offer' },
  jp: { path: '日本でのあなたのルート', hint: '選択した段階と予定日程', total: 'ルート全体の概算', photo: '写真の出典', work: '就職先確定ではなく希望です' },
};
function SummaryIcon({ kind }: { kind: 'path' | 'cost' | 'total' | 'pending' | 'next' | 'pin' | 'date' }) {
  const paths = {
    path: 'M6 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM18 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM6 9v5a4 4 0 0 0 4 4h5M9 6h6a3 3 0 0 1 0 6h-3',
    cost: 'M4 7c0-4 16-4 16 0s-16 4-16 0Zm0 0v5c0 4 16 4 16 0V7M4 12v5c0 4 16 4 16 0v-5',
    total: 'M6 2h12v20H6V2Zm3 4h6v4H9V6Zm0 8h1m4 0h1m-6 4h1m4 0h1',
    pending: 'M9 4H5v18h14V4h-4M9 2h6v5H9V2Zm-1 9 1 1 2-2m2 1h3m-8 6 1 1 2-2m2 1h3',
    next: 'm3 10 18-7-7 18-3-8-8-3Zm8 3 10-10',
    pin: 'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
    date: 'M4 5h16v16H4V5Zm0 5h16M8 2v6m8-6v6M8 14h2m4 0h2m-8 3h2',
  };
  return <svg className="plan-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[kind]} /></svg>;
}

export function ResultSummary({ language, paths, costs, note, pending, next, busy, journey = false }: ResultSummaryProps) {
  const c = resultCopy[language];
  const j = journeyCopy[language];
  const issues = [...new Set(pending.filter(Boolean))];
  const costItem = (cost: ResultSummaryProps['costs'][number], index: number) => <div key={index}><dt>{cost.label}</dt><dd><span>{cost.value}</span>{/[¥￥円]|\bJPY\b/.test(cost.value) && <button
    type="button" className="visitor-price" disabled={busy} onClick={event => window.dispatchEvent(new CustomEvent('jsg:convert-yen', {detail:{text:cost.value, trigger:event.currentTarget}}))}
  >{{ru:'В другой валюте',en:'In another currency',jp:'他の通貨で'}[language]}</button>}</dd></div>;
  return <div className={`route-summary${journey ? ' plan-summary' : ''}`} data-result-summary>
    <section className="result-path" data-result-block="path">
      <h3>{journey ? <SummaryIcon kind="path" /> : <span aria-hidden="true">01</span>}{journey ? j.path : c.path}{journey && <small>{j.hint}</small>}</h3>
      <ol data-plan-stages={paths.length}>{paths.map((path, index) => <li key={index}>
        {journey && <><span className="plan-stage-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
          {path.media ? <figure className="plan-stage-photo"><img src={path.media.src} alt={path.media.alt} width="600" height="260" loading="lazy" decoding="async" style={{objectPosition:path.media.position || 'center'}} />
            {path.media.source && <figcaption><a href={path.media.source} target="_blank" rel="noopener noreferrer">{path.media.author || j.photo} ↗</a>{path.media.licenseUrl && <> · <a href={path.media.licenseUrl} target="_blank" rel="noopener noreferrer">{path.media.license}</a></>}</figcaption>}
          </figure> : <div className="plan-stage-placeholder"><SummaryIcon kind="path" /></div>}</>}
        <div className="plan-stage-body"><strong>{path.title}</strong>{journey && path.city ? <>
          <p className="plan-stage-city"><SummaryIcon kind="pin" />{path.city}</p>
          <p className="plan-stage-dates"><SummaryIcon kind="date" /><span>{path.dates}{path.duration && <small>{path.duration}</small>}</span></p>
          {path.type === 'work' && <small className="plan-stage-intention">{j.work}</small>}
        </> : path.context && <p>{path.context}</p>}</div>
      </li>)}</ol>
    </section>
    <section className="result-cost" data-result-block="cost">
      <h3>{journey ? <SummaryIcon kind="cost" /> : <span aria-hidden="true">02</span>}{c.cost}</h3>
      <dl>{(journey ? costs.slice(0, 1) : costs).map(costItem)}</dl>
      {!journey && <p className="result-cost-note">{note}</p>}
    </section>
    {journey && <section className="result-total" data-result-block="total"><h3><SummaryIcon kind="total" />{j.total}</h3><dl>{costs.slice(1).map(costItem)}</dl></section>}
    <section className="result-pending" data-result-block="pending">
      <h3>{journey ? <SummaryIcon kind="pending" /> : <span aria-hidden="true">03</span>}{c.pending}</h3>
      {issues.length ? <ul>{issues.slice(0, 3).map(item => <li key={item}>{item}</li>)}</ul> : <p>{c.confirm}</p>}
      {issues.length > 3 && <details><summary>{c.more} · {issues.length - 3}</summary><ul>{issues.slice(3).map(item => <li key={item}>{item}</li>)}</ul></details>}
    </section>
    {journey && <p className="plan-estimate-note">{note}</p>}
    <section className="result-next" data-result-block="next">
      {journey && <SummaryIcon kind="next" />}<div><h3>{!journey && <span aria-hidden="true">04</span>}{c.next}</h3>{next.description && <p>{next.description}</p>}</div>
      <button type="button" className="btn btn-primary" data-result-next disabled={busy} onClick={() => { if (!busy) next.run(); }}>{next.label}</button>
    </section>
  </div>;
}
