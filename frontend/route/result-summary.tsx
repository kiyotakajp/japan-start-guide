import type { Language } from './languages';

// Presentation only: amounts and priorities come from the existing calculators.
export interface ResultSummaryProps {
  language: Language;
  paths: { title: string; context?: string }[];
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

export function ResultSummary({ language, paths, costs, note, pending, next, busy }: ResultSummaryProps) {
  const c = resultCopy[language];
  const issues = [...new Set(pending.filter(Boolean))];
  return <div className="route-summary" data-result-summary>
    <section className="result-path" data-result-block="path">
      <h3><span aria-hidden="true">01</span>{c.path}</h3>
      <ol>{paths.map((path, index) => <li key={index}><strong>{path.title}</strong>{path.context && <p>{path.context}</p>}</li>)}</ol>
    </section>
    <section className="result-cost" data-result-block="cost">
      <h3><span aria-hidden="true">02</span>{c.cost}</h3>
      <dl>{costs.map((cost, index) => <div key={index}><dt>{cost.label}</dt><dd><span>{cost.value}</span>{/[¥￥円]|\bJPY\b/.test(cost.value) && <button
        type="button" className="visitor-price" disabled={busy} onClick={event => window.dispatchEvent(new CustomEvent('jsg:convert-yen', {detail:{text:cost.value, trigger:event.currentTarget}}))}
      >{{ru:'В другой валюте',en:'In another currency',jp:'他の通貨で'}[language]}</button>}</dd></div>)}</dl>
      <p className="result-cost-note">{note}</p>
    </section>
    <section className="result-pending" data-result-block="pending">
      <h3><span aria-hidden="true">03</span>{c.pending}</h3>
      {issues.length ? <ul>{issues.slice(0, 3).map(item => <li key={item}>{item}</li>)}</ul> : <p>{c.confirm}</p>}
      {issues.length > 3 && <details><summary>{c.more} · {issues.length - 3}</summary><ul>{issues.slice(3).map(item => <li key={item}>{item}</li>)}</ul></details>}
    </section>
    <section className="result-next" data-result-block="next">
      <div><h3><span aria-hidden="true">04</span>{c.next}</h3>{next.description && <p>{next.description}</p>}</div>
      <button type="button" className="btn btn-primary" data-result-next disabled={busy} onClick={() => { if (!busy) next.run(); }}>{next.label}</button>
    </section>
  </div>;
}
