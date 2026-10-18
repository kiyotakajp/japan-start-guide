import { useRef, useState } from 'react';
import { usePreferences } from '../lib/i18n';
import { l } from './reference-model';
import { localDay } from './practical-calculations';
import { SourceLinks, SaveMessage, PrintButton } from './PlanningShared';
import { savePlannerTasks, type ToolResult } from './practical-api';
import { emptyJlptPlan, emptyJlptDates, jlptSessions, jlptCountries, jlptCentres, jlptEvents, jlptError, jlptScope, jlptPlace, jlptTaskTitle, jlptKindLabels, jlptSources, exportJlpt, type JlptPlan, type JlptKey } from './jlpt-calendar';

export function JlptCalendar() {
  const { language } = usePreferences();
  const [plan, setPlan] = useState(emptyJlptPlan);
  const [choices, setChoices] = useState<Record<string, boolean>>({});
  const [status, setStatus] = useState<ToolResult | ''>('');
  const [busy, setBusy] = useState(false), busyRef = useRef(false);
  const [downloadError, setDownloadError] = useState(false);
  const rows = jlptEvents(plan), today = localDay();
  const isSelected = (r: typeof rows[number]) => choices[r.key] ?? (!r.date || r.date >= today);
  const selected = rows.filter(isSelected), dated = selected.filter(r => r.date);
  const error = jlptError(plan), ready = !error && plan.verified && selected.length > 0;
  const host = jlptCentres[plan.country].find(c => c.id === plan.centre);
  function changed() { setStatus(''); setDownloadError(false); }
  function update(patch: Partial<JlptPlan>, reset = false) {
    setPlan(p => ({ ...p, ...patch, verified: false, ...(reset ? { dates: emptyJlptDates() } : {}) }));
    if (reset) setChoices({});
    changed();
  }
  function date(key: JlptKey, value: string) { setPlan(p => ({ ...p, dates: { ...p.dates, [key]: value }, verified: false })); changed(); }
  async function save() {
    if (!ready || busyRef.current) return;
    busyRef.current = true; setBusy(true); changed();
    try { setStatus(await savePlannerTasks(jlptScope(plan), selected.map(r => ({ key: r.key, title: jlptTaskTitle(plan, r, language), dueDate: r.date, completed: false })))); }
    finally { busyRef.current = false; setBusy(false); }
  }
  function download() {
    if (!ready || busyRef.current) return;
    const text = exportJlpt(plan, selected, language);
    if (!text) { setDownloadError(true); return; }
    try {
      const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
      const a = document.createElement('a'); a.href = url; a.download = `${jlptScope(plan)}.ics`; document.body.append(a); a.click(); a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000); setDownloadError(false);
    } catch { setDownloadError(true); }
  }
  const errors = {
    place: l('Укажи страну и центр сдачи. Для своего центра достаточно города и названия — без личных данных.', 'Enter the country and test centre. For a custom centre, city and name are enough; no personal data.', '国・受験地を入力してください。独自の会場は都市と名称のみで、個人情報は不要です。'),
    date: l('Проверь даты. Для своей сессии нужна дата экзамена; допустимы реальные даты 2000–2099.', 'Check the dates. A custom session needs an exam date; use real dates in 2000–2099.', '日付を確認。独自の回には試験日が必要です。2000～2099年の実在する日付を使用。'),
    order: l('Проверь порядок: регистрация и оплата — до экзамена, результаты — после. Сертификат — не раньше результатов.', 'Check the order: registration and payment before the exam, results afterwards, certificate not before results.', '申込・支払いは試験まで、結果は試験以降、認定書は結果以降の日付にしてください。'),
    session: l('Дата экзамена должна соответствовать выбранной сессии. Для другого месяца выбери «Другая сессия».', 'The exam date must match the selected session. Choose Another session for a different month.', '試験日は選択した回の月に合わせてください。別の月は「その他の回」を選択。'),
  };
  return <div className="jlpt-calendar">
    <div className="planning-warning jlpt-intro"><span aria-hidden="true">日</span><p>{l('Твой план — от заявки до результата. Здесь нет регистрации на экзамен: заявку, оплату и доступность мест подтверждает организатор. Даты ниже проверены для указанной сессии, а не для всех стран сразу.', 'Your plan from application to results. This is not exam registration: applications, payment and availability are handled by the organiser. Dates apply to the selected session, not every country.', '申込から結果までの計画です。受験申込・支払い・空席確認は主催者で行ってください。日程は指定の回・地域にのみ適用されます。')[language]}</p></div>
    <fieldset disabled={busy} className="jlpt-workspace">
      <aside className="planning-panel jlpt-settings">
        <p className="guide-kicker">01 / {l('Твоя сессия', 'Your session', '受験する回')[language]}</p>
        <h2>{l('Где и когда сдаёшь?', 'Where and when?', 'いつ・どこで受ける？')[language]}</h2>
        <label>{l('Сессия JLPT', 'JLPT session', 'JLPTの実施回')[language]}<select value={plan.session} onChange={e => update({ session: e.target.value as JlptPlan['session'] }, true)}>{Object.entries(jlptSessions).map(([k,v]) => <option key={k} value={k}>{v[language]}</option>)}</select></label>
        <label>{l('Страна / регион сдачи', 'Test country / region', '受験する国・地域')[language]}<select value={plan.country} onChange={e => { const country = e.target.value as JlptPlan['country']; update({ country, centre: jlptCentres[country][0]?.id || 'custom', otherCountry: '', otherCentre: '' }, true); }}>{Object.entries(jlptCountries).map(([k,v]) => <option key={k} value={k}>{v[language]}</option>)}</select></label>
        {plan.country === 'other' && <label>{l('Название страны / региона', 'Country / region name', '国・地域名')[language]}<input type="text" maxLength={40} value={plan.otherCountry} onChange={e => update({ otherCountry: e.target.value }, true)}/></label>}
        <label>{l('Центр сдачи', 'Test centre', '実施機関・受験地')[language]}<select value={plan.centre} onChange={e => update({ centre: e.target.value, otherCentre: '' }, true)}>{jlptCentres[plan.country].map(c => <option key={c.id} value={c.id}>{c.title[language]}</option>)}{plan.country !== 'jp' && <option value="custom">{l('Другой центр · указать вручную', 'Another centre · enter manually', 'その他・手入力')[language]}</option>}</select></label>
        {plan.centre === 'custom' && <label>{l('Город и название центра', 'City and centre name', '都市・実施機関名')[language]}<input type="text" maxLength={55} value={plan.otherCentre} onChange={e => update({ otherCentre: e.target.value }, true)}/></label>}
        <label>{l('Уровень экзамена', 'Exam level', '受験レベル')[language]}<select value={plan.level} onChange={e => update({ level: e.target.value as JlptPlan['level'] }, true)}>{['n1','n2','n3','n4','n5'].map(k => <option key={k} value={k}>{k.toUpperCase()}</option>)}</select></label>
        <p className="planning-note">{plan.country === 'jp' ? l('В Японии точную площадку назначает JEES и указывает в ваучере; выбор страны здесь не бронирует место.', 'In Japan, JEES assigns the venue on your voucher. Selecting a country here does not reserve a seat.', '日本国内の会場はJEESが指定し、受験票に記載します。ここでの選択では予約できません。')[language] : l('Это подборка центров, не полный список. Наличие центра в справочнике не подтверждает набор на выбранную сессию. Зарубежные сроки впиши из его объявления.', 'This is a selection of centres, not a full list. A directory listing does not confirm availability for this session. Enter overseas dates from the host’s announcement.', '実施機関の一部を掲載。掲載されていても当該回の実施・空席を保証しません。海外の日程は主催者の発表から入力。')[language]}</p>
        <SourceLinks items={[...(host ? [host.source] : []), jlptSources.centres]}/>
        {plan.session.startsWith('2027') && <p className="planning-warning">{l('2027: точный день ещё не подтверждён нашими официальными источниками. Не рассчитываем его по «первому воскресенью». Если организатор уже объявил дату — введи её ниже.', '2027: our official sources do not yet confirm the exact day. We do not infer it from the first Sunday. Enter a date below if your organiser has announced it.', '2027年の正確な日付は確認済み公式情報では未確認です。「第1日曜日」から推測しません。主催者の発表があれば下で入力。')[language]}</p>}
        {plan.country === 'jp' && plan.session === '2026-12' && <p className="planning-warning">{l('Декабрь 2026 в Японии: приём закрыт. Этот план пригодится уже зарегистрированным. Если заявку не подал — выбирай будущую сессию.', 'December 2026 in Japan: applications are closed. This plan is for registered applicants. If you did not apply, choose a future session.', '日本国内2026年12月分は受付終了。申込済みの方向けの計画です。未申込の場合は次回を選んでください。')[language]}</p>}
        <label className="planning-check"><input type="checkbox" checked={plan.preparation} onChange={e => update({ preparation: e.target.checked })}/><span>{l('Добавить пробный тест и подготовку вещей', 'Add practice test and packing', '模擬試験・持ち物準備を追加')[language]}</span></label>
        <p className="planning-note">{l('Смена сессии, страны, центра или уровня очищает введённые даты и подтверждение. Черновик живёт только на этой странице до сохранения или выгрузки.', 'Changing session, country, centre or level clears entered dates and confirmation. The draft stays on this page until saved or exported.', '実施回・国・受験地・レベルの変更で入力日付と確認をクリアします。保存・書き出し前の下書きはこのページ内だけです。')[language]}</p>
        <a className="jlpt-backlink" href="#jlpt">{l('Как устроены N5–N1', 'How N5–N1 work', 'N5～N1について')[language]} →</a>
        <a className="jlpt-backlink" href="#preparation-calendar">{l('Календарь переезда и учёбы', 'Study and relocation calendar', '入学・在留の準備カレンダー')[language]} →</a>
      </aside>
      <section className="planning-panel jlpt-timeline-panel">
        <p className="guide-kicker">02 / {l('Заявка → экзамен → результат', 'Application → exam → results', '申込 → 試験 → 結果')[language]}</p>
        <h2>{l('Твой календарь JLPT', 'Your JLPT calendar', 'JLPTの予定表')[language]}</h2>
        <div className="jlpt-summary"><div><strong>{selected.length}</strong><span>{l('выбрано дел', 'tasks selected', '選択した項目')[language]}</span></div><div><strong>{dated.length}</strong><span>{l('с точной датой', 'with exact dates', '日付あり')[language]}</span></div><div><strong>{selected.length - dated.length}</strong><span>{l('нужно уточнить', 'need a date', '日付要確認')[language]}</span></div></div>
        <p className="planning-note">{l('Галочка выбирает этап для сохранения, не отмечает его выполненным. Прошедшие даты по умолчанию исключены.', 'A tick selects a step for saving; it does not mark completion. Past dates are excluded by default.', 'チェックは保存する項目の選択であり、完了ではありません。過去の日付は初期状態で選択しません。')[language]}</p>
        <ol className="jlpt-timeline">{rows.map((r, index) => <li key={r.key} className={isSelected(r) ? '' : 'jlpt-excluded'}>
          <div className="jlpt-step-number" aria-hidden="true">{String(index + 1).padStart(2,'0')}</div>
          <div className="jlpt-step-body"><label className="planning-check"><input type="checkbox" checked={isSelected(r)} onChange={e => { setChoices({ ...choices, [r.key]: e.target.checked }); changed(); }}/><strong>{r.title[language]}</strong></label>
            <div className="jlpt-step-meta"><span className={`jlpt-badge jlpt-${r.kind}`}>{jlptKindLabels[r.kind][language]}</span>{r.date && r.date < today && <span>{l('Дата прошла', 'Date passed', '過去の日付')[language]}</span>}</div>
            {r.editable ? <label className="jlpt-date-label">{l('Дата', 'Date', '日付')[language]} · {r.title[language]}<input type="date" min="2000-01-01" max="2099-12-31" value={r.date} onInput={e => date(r.key as JlptKey, e.currentTarget.value)} onChange={e => date(r.key as JlptKey, e.target.value)}/></label> : r.date ? <time dateTime={r.date} className="jlpt-date">{r.date.split('-').reverse().join('.')}</time> : null}
            {r.window && <p className="jlpt-window">{r.window[language]}</p>}
            <p>{r.note[language]}</p>{r.source && <a className="jlpt-source" href={r.source.url} target="_blank" rel="noopener noreferrer">{r.source.title} ↗</a>}
          </div>
        </li>)}</ol>
      </section>
      <section className="planning-panel jlpt-save">
        <div><p className="guide-kicker">03 / {l('Сохрани свой план', 'Keep your plan', '予定を保存')[language]}</p><h2>{l('Следующий шаг — в твоём календаре', 'Your next step, on your calendar', '次の一歩をカレンダーへ')[language]}</h2><p className="jlpt-place">JLPT {plan.level.toUpperCase()} · {jlptPlace(plan, language)}</p>
        <label className="planning-check"><input type="checkbox" checked={plan.verified} onChange={e => { setPlan({ ...plan, verified: e.target.checked }); changed(); }}/><span>{l('Я сверил сессию, центр и свои даты с организатором. Понимаю: это план, не регистрация на экзамен.', 'I checked the session, centre and my dates with the organiser. I understand this is a plan, not exam registration.', '実施回・受験地・入力日付を主催者に確認しました。これは予定であり受験申込ではないと理解しています。')[language]}</span></label>
        {error && <p role="alert" className="planning-warning">{errors[error][language]}</p>}
        {!selected.length && <p role="status">{l('Выбери хотя бы один этап.', 'Select at least one step.', '項目を1つ以上選択してください。')[language]}</p>}
        <div className="planning-actions"><button className="btn btn-primary" type="button" disabled={!ready || busy} onClick={() => { void save(); }}>{busy ? l('Сохраняю…','Saving…','保存中…')[language] : l('Добавить JLPT в мои дела', 'Add JLPT to my tasks', 'JLPTをやることに追加')[language]}</button><button className="btn btn-secondary" type="button" disabled={!ready || !dated.length || busy} onClick={download}>{l('Скачать календарь .ics', 'Download calendar .ics', 'カレンダー .ics を保存')[language]}</button><PrintButton/></div>
        <SaveMessage status={status}/>{downloadError && <p role="alert">{l('Не удалось создать файл. Проверь даты или используй печать.', 'Could not create the file. Check dates or use print.', 'ファイルを作成できません。日付を確認するか印刷してください。')[language]}</p>}</div>
        <div className="jlpt-save-notes"><h3>{l('Что сохранится', 'What gets saved', '保存される内容')[language]}</h3><ul><li>{l('В кабинет — все выбранные дела. Без даты — задача уточнить срок, а не придуманная дата.', 'All selected tasks go to your account. An undated task means check the date, not an invented deadline.', '選択項目はマイページへ。日付未定は確認用タスクとして保存し、架空の日付は作りません。')[language]}</li><li>{l('В .ics — только выбранные точные даты, события на весь день. Точное время входа и закрытия смотри у центра; уведомления настрой в своём календаре.', 'The .ics file contains selected exact dates as all-day events. Check admission and cut-off times with the centre; set alerts in your own calendar.', '.icsには選択した日付あり項目のみ終日予定として保存。入室・締切時刻は主催者に確認し、通知はカレンダーで設定。')[language]}</li><li>{l('Повторное добавление не меняет старые сроки и отметки. Исправляй их в «Моих делах». Другой центр, уровень или сессия — отдельный план.', 'Re-import preserves existing dates and completion. Edit them in My tasks. A different centre, level or session is a separate plan.', '再追加では既存の日付・完了状態を変更しません。「やること」で編集。受験地・レベル・回が変わると別の計画です。')[language]}</li></ul></div>
      </section>
    </fieldset>
    <section className="planning-panel jlpt-rules"><h2>{l('Официальные источники', 'Official sources', '公式情報')[language]}</h2><p>{l('Сначала проверяй объявление своей сессии и организатора. Каталог центров — для поиска контактов, а не подтверждение текущего набора. Японские сроки не применяются автоматически за рубежом.', 'Check your session and organiser’s announcement first. The centre directory provides contacts, not current application availability. Japanese deadlines do not automatically apply overseas.', '受験する回の主催者発表を優先。実施機関一覧は連絡先の確認用で、現在の受付状況ではありません。日本の締切を海外に適用しません。')[language]}</p><SourceLinks items={Object.values(jlptSources)}/></section>
  </div>;
}
