import { useEffect, useRef, useState, type FormEvent } from 'react';
import { usePreferences } from '../lib/i18n';
import { l } from './reference-model';
import { SourceLinks, PrintButton } from './PlanningShared';
import { workRules, workSources, workErrors } from './student-work-copy';
import { emptyJournal, japanToday, journalKey, maxShifts, parseJournal, shiftError, weekReport, weekStart, dateString, workMinutes, holidayValid, type Journal, type Shift, type WorkError } from './student-work-model';

const freshShift = (day: string): Shift => ({ id: '', employer: '', start: `${day}T09:00`, end: `${day}T13:00`, breaks: [], rate: '', kind: 'planned' });
export function StudentWork() {
  const { language } = usePreferences();
  const t = (ru: string, en: string, jp: string) => l(ru, en, jp)[language];
  const [journal, setJournal] = useState<Journal>(emptyJournal);
  const [anchor, setAnchor] = useState(japanToday);
  const [draft, setDraft] = useState<Shift>(() => freshShift(japanToday()));
  const [editing, setEditing] = useState('');
  const [error, setError] = useState<WorkError | ''>('');
  const [notice, setNotice] = useState('');
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState<{ journal: Journal; label: string } | null>(null);
  const [deleting, setDeleting] = useState('');
  const [busy, setBusy] = useState(false);
  const importing = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (error) { feedbackRef.current?.scrollIntoView({ block: 'center', behavior: 'auto' }); feedbackRef.current?.focus({ preventScroll: true }); } }, [error]);
  const report = weekReport(journal, anchor);
  const hours = (min: number) => `${Math.floor(min / 60)} ${t('ч', 'h', '時間')} ${min % 60} ${t('мин', 'min', '分')}`;
  const yen = (value: number) => new Intl.NumberFormat(language === 'ru' ? 'ru-RU' : language === 'jp' ? 'ja-JP' : 'en-US', { style: 'currency', currency: 'JPY', maximumFractionDigits: 0 }).format(value);
  function update(next: Journal) { setJournal(next); setDirty(true); setNotice(''); setError(''); }
  function field(patch: Partial<Shift>) { setDraft({ ...draft, ...patch }); setError(''); setNotice(''); }
  function add(event: FormEvent) {
    event.preventDefault();
    if (!editing && journal.shifts.length >= maxShifts) { setError('limit'); return; }
    const shift = { ...draft, id: editing || crypto.randomUUID(), employer: draft.employer.trim() };
    const issue = shiftError(shift, journal.shifts);
    if (issue) { setError(issue); return; }
    update({ ...journal, shifts: [...journal.shifts.filter(s => s.id !== editing), shift].sort((a, b) => a.start.localeCompare(b.start)) });
    setAnchor(shift.start.slice(0, 10)); setEditing('');
    setDraft({ ...freshShift(shift.start.slice(0, 10)), employer: shift.employer, rate: shift.rate, kind: shift.kind });
    setNotice(t('Смена добавлена в черновик. Сохрани журнал, чтобы вернуться позже.', 'Shift added to the draft. Save the journal to return later.', '下書きに追加しました。後で使うには記録を保存してください。'));
  }
  function validate() {
    const result = parseJournal(journal);
    if (result.error) setError(result.error);
    return result.journal;
  }
  function save() {
    const value = validate(); if (!value) return;
    try { window.localStorage.setItem(journalKey, JSON.stringify(value)); setDirty(false); setError(''); setNotice(t('Журнал сохранён в этом браузере.', 'Journal saved in this browser.', 'このブラウザに保存しました。')); }
    catch { setNotice(t('Браузер не разрешил сохранение. Черновик остался на экране — скачай копию.', 'Browser storage failed. The draft is still here; download a backup.', 'ブラウザに保存できません。下書きは残っています。バックアップを保存してください。')); }
  }
  function stage(value: unknown, label: string) {
    const result = parseJournal(value);
    if (result.error) { setError(result.error); return; }
    setError(''); setNotice(''); setPending({ journal: result.journal, label });
  }
  function load() {
    try {
      const raw = window.localStorage.getItem(journalKey);
      if (!raw) { setNotice(t('Сохранённого журнала в этом браузере пока нет.', 'No saved journal in this browser yet.', 'このブラウザには保存された記録がありません。')); return; }
      stage(JSON.parse(raw), t('Из этого браузера', 'From this browser', 'このブラウザから'));
    } catch { setNotice(t('Не удалось прочитать сохранение. Текущие записи не изменены.', 'Could not read the saved journal. Current records are unchanged.', '保存を読み込めません。現在の記録は変更されていません。')); }
  }
  async function importFile(file?: File) {
    if (!file || importing.current) return;
    importing.current = true; setBusy(true);
    try {
      if (file.size > 150000) { setError('format'); return; }
      stage(JSON.parse(await file.text()), t('Из файла', 'From file', 'ファイルから'));
    } catch { setError('format'); }
    finally { importing.current = false; setBusy(false); }
  }
  function download() {
    const value = validate(); if (!value) return;
    try {
      const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }));
      const a = document.createElement('a'); a.href = url; a.download = 'japan-start-shifts.json'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice(t('Копия подготовлена. Проверь файл в загрузках.', 'Backup prepared. Check your downloads.', 'バックアップを作成しました。ダウンロードを確認してください。'));
    } catch { setNotice(t('Не удалось скачать копию. Используй сохранение в браузере или печать.', 'Download failed. Use browser storage or print.', '保存できませんでした。ブラウザ保存または印刷をご利用ください。')); }
  }
  const invalidHoliday = journal.holiday && !holidayValid(journal);
  return <div className="student-work">
    <div className="planning-warning"><strong>{t('Журнал считает часы, а не выдаёт разрешение на работу.', 'This journal counts hours; it does not grant work permission.', '時間の記録であり、就労許可の判定ではありません。')}</strong><p>{t('Все даты и время — по Японии. Внеси все места работы. Неполный журнал не подтверждает соблюдение правил.', 'All dates and times are in Japan time. Record all employers. An incomplete journal cannot establish compliance.', '日時はすべて日本時間。全勤務先を記録してください。不完全な記録ではルール順守を確認できません。')}</p></div>
    <details className="planning-panel sw-guide"><summary>{t('Подработка студента: что проверить до первой смены', 'Student jobs: checks before your first shift', '留学生のアルバイト：開始前の確認')}</summary><div className="sw-rules">{workRules.map((r, i) => <section key={i}><span className="guide-kicker">0{i + 1}</span><h3>{r.title[language]}</h3><p>{r.text[language]}</p></section>)}</div><SourceLinks items={workSources}/><a href="#work-problems">{t('Если не платят или требуют лишние смены', 'Unpaid wages or pressure to work more', '未払い・過剰な勤務を求められたら')} →</a></details>
    <section className="planning-panel sw-conditions">
      <h2>{t('Условия отдельно от расчёта', 'Conditions, separate from calculations', '計算とは別に条件を確認')}</h2>
      <label className="planning-check"><input type="checkbox" checked={journal.permission} onChange={e => update({ ...journal, permission: e.target.checked })}/><span>{t('Я проверил своё разрешение на подработку и условия', 'I checked my work permission and its conditions', '資格外活動許可と条件を確認しました')}</span></label>
      <label className="planning-check"><input type="checkbox" checked={journal.holiday} onChange={e => update({ ...journal, holiday: e.target.checked })}/><span>{t('Есть подтверждённые длительные каникулы по календарю школы', 'I have confirmed long-vacation dates from my school', '学校が定める長期休業の日程を確認しました')}</span></label>
      {journal.holiday && <div className="sw-fields"><label>{t('Каникулы: начало', 'Vacation start', '休業開始日')}<input type="date" min="2000-01-01" max="2099-12-31" value={journal.from} onInput={e => update({ ...journal, from: e.currentTarget.value })} onChange={e => update({ ...journal, from: e.target.value })}/></label><label>{t('Каникулы: конец включительно', 'Vacation end, inclusive', '休業最終日（含む）')}<input type="date" min="2000-01-01" max="2099-12-31" value={journal.to} onInput={e => update({ ...journal, to: e.currentTarget.value })} onChange={e => update({ ...journal, to: e.target.value })}/></label></div>}
      {invalidHoliday && <p role="alert">{workErrors.holiday[language]}</p>}
      <p className="planning-note">{t('Не проверяем документы, тип деятельности, статус пребывания и посещаемость. Отметка выше — твоё подтверждение, не решение сайта.', 'We do not verify documents, work type, residence status or attendance. The checkbox records your acknowledgement, not a decision by this site.', '書類・業務内容・在留資格・出席状況は審査しません。チェックは本人の確認であり、サイトによる判定ではありません。')}</p>
    </section>
    <div className="sw-layout">
      <form className="planning-panel sw-form no-print" ref={formRef} onSubmit={add}>
        <p className="guide-kicker">01 / {t('Запись времени', 'Time entry', '勤務記録')}</p><h2 tabIndex={-1} id="sw-form-title">{editing ? t('Изменить смену', 'Edit shift', '勤務を編集') : t('Добавить смену', 'Add a shift', '勤務を追加')}</h2>
        <label>{t('Место работы / псевдоним', 'Employer / alias', '勤務先・略称')}<input list="sw-employers" maxLength={50} required value={draft.employer} onChange={e => field({ employer: e.target.value })}/></label><datalist id="sw-employers">{[...new Set(journal.shifts.map(s => s.employer))].map(name => <option key={name} value={name}/>)}</datalist>
        <div className="sw-fields"><label>{t('Начало смены', 'Shift start', '勤務開始')}<input type="datetime-local" min="2000-01-01T00:00" max="2099-12-31T23:59" required value={draft.start} onInput={e => field({ start: e.currentTarget.value })} onChange={e => field({ start: e.target.value })}/></label><label>{t('Конец смены', 'Shift end', '勤務終了')}<input type="datetime-local" min="2000-01-01T00:00" max="2099-12-31T23:59" required value={draft.end} onInput={e => field({ end: e.currentTarget.value })} onChange={e => field({ end: e.target.value })}/></label></div>
        <p className="planning-note">{t('После полуночи выбирай следующий день. Максимум 24 часа на запись.', 'After midnight, select the next date. Maximum 24 hours per entry.', '深夜0時以降は翌日を選択。1件は24時間以内です。')}</p>
        <fieldset className="sw-breaks"><legend>{t('Нерабочие перерывы', 'Non-working breaks', '実働から除く休憩')}</legend>{draft.breaks.map((b, i) => <div className="sw-break" key={i}><div className="sw-fields"><label>{t('Перерыв', 'Break', '休憩')} {i + 1}: {t('начало', 'start', '開始')}<input type="datetime-local" required value={b.start} onInput={e => field({ breaks: draft.breaks.map((x, n) => n === i ? { ...x, start: e.currentTarget.value } : x) })} onChange={e => field({ breaks: draft.breaks.map((x, n) => n === i ? { ...x, start: e.target.value } : x) })}/></label><label>{t('Перерыв', 'Break', '休憩')} {i + 1}: {t('конец', 'end', '終了')}<input type="datetime-local" required value={b.end} onInput={e => field({ breaks: draft.breaks.map((x, n) => n === i ? { ...x, end: e.currentTarget.value } : x) })} onChange={e => field({ breaks: draft.breaks.map((x, n) => n === i ? { ...x, end: e.target.value } : x) })}/></label></div><button className="sw-link" type="button" onClick={() => field({ breaks: draft.breaks.filter((_, n) => n !== i) })}>{t('Убрать перерыв', 'Remove break', '休憩を削除')} {i + 1}</button></div>)}<button type="button" className="btn btn-secondary" disabled={draft.breaks.length >= 3} onClick={() => field({ breaks: [...draft.breaks, { start: '', end: '' }] })}>+ {t('Добавить перерыв', 'Add break', '休憩を追加')}</button></fieldset>
        <div className="sw-fields"><label>{t('Ставка · JPY / час', 'Rate · JPY / hour', '時給・円')}<input type="number" min="1" max="100000" step="1" value={draft.rate} placeholder={t('Неизвестна', 'Unknown', '不明')} onChange={e => field({ rate: e.target.value })}/></label><label>{t('Тип записи', 'Record type', '記録の種類')}<select value={draft.kind} onChange={e => field({ kind: e.target.value as Shift['kind'] })}><option value="planned">{t('Планирую', 'Planned', '予定')}</option><option value="actual">{t('Отработано', 'Worked', '実績')}</option></select></label></div>
        <p className="planning-note">{t('Перерывы вычитаются из часов и базовой оплаты. Если перерыв оплачивается, фактическая сумма будет другой. Не указывай паспорт, адрес или контакты работодателя.', 'Breaks are deducted from hours and base pay. Paid breaks will change actual pay. Do not enter passport, address or employer contact details.', '休憩は時間と基本賃金から除きます。有給の休憩があると実際の支給額は異なります。旅券・住所・勤務先の連絡先は不要です。')}</p>
        <div className="planning-actions"><button className="btn btn-primary" type="submit">{editing ? t('Применить изменения', 'Apply changes', '変更を反映') : t('Добавить в журнал', 'Add to journal', '記録に追加')}</button>{editing && <button type="button" className="btn btn-secondary" onClick={() => { setEditing(''); setDraft(freshShift(anchor)); setError(''); }}>{t('Отменить правку', 'Cancel edit', '編集を取り消す')}</button>}</div>
      </form>
      <section className="planning-panel sw-report" aria-label={t('Недельная сводка', 'Weekly summary', '週の集計')}>
        <p className="guide-kicker">02 / {t('Все работодатели', 'All employers', '全勤務先')}</p><h2>{t('Твоя неделя', 'Your week', '今週の記録')}</h2>
        <div className="sw-week no-print"><button type="button" className="btn btn-secondary" aria-label={t('Предыдущая неделя', 'Previous week', '前の週')} disabled={weekStart(anchor) - 10080 < Date.UTC(2000, 0, 1) / 60000} onClick={() => setAnchor(dateString(weekStart(anchor) - 10080))}>←</button><label>{t('Любой день недели', 'Any date in the week', '週内の日付')}<input type="date" min="2000-01-01" max="2099-12-31" value={anchor} onInput={e => { if (Number.isFinite(weekStart(e.currentTarget.value))) setAnchor(e.currentTarget.value); }} onChange={e => { if (Number.isFinite(weekStart(e.target.value))) setAnchor(e.target.value); }}/></label><button type="button" className="btn btn-secondary" aria-label={t('Следующая неделя', 'Next week', '次の週')} disabled={weekStart(anchor) + 10080 >= Date.UTC(2100, 0, 1) / 60000} onClick={() => setAnchor(dateString(weekStart(anchor) + 10080))}>→</button></div>
        <p className="sw-week-caption">{report.start} — {report.end} · JST</p><div className="sw-totals"><div><span>{t('Отработано', 'Worked', '実績')}</span><strong>{hours(report.actual)}</strong></div><div><span>{t('Ещё в плане', 'Still planned', '予定')}</span><strong>{hours(report.planned)}</strong></div></div>
        <div className="sw-days">{report.days.map(d => <div className="sw-day" key={d.date}><span>{d.date.slice(5)}{d.holiday ? ' ☀' : ''}</span><div className="sw-bar" aria-hidden="true"><i style={{ width: `${Math.min(100, d.actual / 1440 * 100)}%` }}/><b style={{ width: `${Math.min(100, d.planned / 1440 * 100)}%` }}/></div><span>{hours(d.actual + d.planned)}</span></div>)}</div><p className="planning-note">{t('Полоски: сутки = 24 ч, сплошной — факт, штриховка — план; ☀ — каникулы. Это не шкала разрешённых часов.', 'Bars: full day = 24h; solid = worked, striped = planned; ☀ = vacation. This is not an allowance scale.', '棒は24時間。単色は実績、斜線は予定、☀は長期休業。許容時間の目盛りではありません。')}</p>
        <div className="sw-alerts" aria-live="polite">
          {!journal.permission && <p>{t('Разрешение пока не подтверждено. Расчёт не означает, что можно начинать работу.', 'Permission is not confirmed. Calculations do not mean you may start work.', '許可は未確認です。計算結果だけで働き始めることはできません。')}</p>}
          {report.rolling > 1680 && <p className="sw-caution">{t('Свыше 28 часов в одном из 7-дневных окон без каникул: ', 'Over 28 hours in a seven-day window outside vacations: ', '長期休業外の連続7日間に28時間超：')}{hours(report.rolling)}. {t('Проверь расписание до новых смен.', 'Review your schedule before more shifts.', '追加勤務前に予定を確認してください。')}</p>}
          {report.holidayExceeded && <p className="sw-caution">{t('На каникулах есть день или смена свыше 8 рабочих часов. Проверь расписание.', 'A vacation day or shift exceeds 8 working hours. Review the schedule.', '長期休業中に実働8時間を超える日または勤務があります。確認してください。')}</p>}
          {report.mixed && <p>{t('Смешанный период: занятия и каникулы. Переходную неделю уточни у школы или ISA; единого «остатка разрешённых часов» здесь нет.', 'Mixed term/vacation period. Check transition weeks with your school or ISA; there is no single remaining allowance here.', '授業期間と休業期間が混在。移行する週は学校・入管に確認してください。残りの許容時間は表示しません。')}</p>}
          {report.shortBreak && <p>{t('Проверь перерывы: при работе свыше 6 ч нужен минимум 45 мин, свыше 8 ч — 60 мин. Это проверка записи, не оценка всех условий труда.', 'Check breaks: over 6 working hours requires at least 45 minutes; over 8 requires 60. This checks entries, not all employment conditions.', '休憩を確認：実働6時間超は45分以上、8時間超は60分以上。記録の確認であり労働条件全体の審査ではありません。')}</p>}
        </div>
        <details><summary>{t('Как считаем неделю и предупреждения', 'How weeks and warnings work', '週・注意表示の計算方法')}</summary><p>{t('Сводка — понедельник–воскресенье. Дополнительно проверяем все окна из 7 календарных дней, пересекающие эту неделю, с учётом записей по обе стороны границы. Это консервативная проверка планирования, не юридическое определение недели. Суммируем факт и план; ночные смены и перерывы делим по полуночи. Пустые дни могут означать пропущенные записи.', 'The report uses Monday–Sunday. We also check every seven-calendar-day window overlapping this week, including neighbouring records. This is a conservative planning check, not a legal definition of a week. Worked and planned hours are combined; overnight shifts and breaks are split at midnight. Empty days may mean missing records.', '集計は月曜～日曜。隣接する記録を含め、この週と重なる連続7日間も確認します。慎重な予定確認のためで、法的な週の定義ではありません。実績と予定を合計し、夜勤と休憩は0時で分割。空欄の日は未入力の可能性があります。')}</p></details>
        <h3>{t('Базовая оплата за эту неделю', 'Base pay for this week', 'この週の基本賃金')}</h3><div className="sw-totals"><div><span>{t('За отработанные часы', 'For worked hours', '実績分')}</span><strong>{yen(report.actualPay)}</strong></div><div><span>{t('По плану', 'Planned', '予定分')}</span><strong>{yen(report.plannedPay)}</strong></div></div>
        {report.missingRate > 0 && <p className="sw-caution">{t('Неполная сумма: без ставки смен — ', 'Incomplete amount: shifts without a rate — ', '未入力の時給がある勤務：')}{report.missingRate}</p>}
        <p className="planning-note">{t('Только рабочие часы × указанная ставка. Без ночных, праздничных и сверхурочных надбавок, налогов, удержаний и проезда. Это не сумма к выплате и не доход в бюджете.', 'Working hours × entered rate only. Excludes night, holiday and overtime premiums, taxes, deductions and travel. Not take-home pay or income posted to your budget.', '実働時間×入力時給のみ。深夜・休日・時間外の割増、税金・控除・交通費は含みません。手取り額や家計簿への収入登録ではありません。')}</p>
        {report.employers.length > 0 && <ul className="sw-employer-totals">{report.employers.map(e => <li key={e.name}><span>{e.name}</span><strong>{hours(e.minutes)}</strong></li>)}</ul>}
      </section>
    </div>
    <div className="sw-feedback" ref={feedbackRef} tabIndex={-1} aria-live="polite">{error && <p role="alert">{workErrors[error][language]}</p>}{notice && <p role="status">{notice}</p>}</div>
    <section className="planning-panel sw-records"><div className="sw-section-heading"><h2>{t('Все смены', 'All shifts', 'すべての勤務')} <small>{journal.shifts.length} / {maxShifts}</small></h2><span>{dirty ? t('Есть несохранённые изменения', 'Unsaved changes', '未保存の変更あり') : t('Сохранение — вручную', 'Save manually', '手動で保存')}</span></div>
      {!journal.shifts.length && <div className="sw-empty"><strong>{t('Начни с ближайшей смены', 'Start with your next shift', '次の勤務を入力してみましょう')}</strong><p>{t('Например: кафе, 17:00–21:00, без перерыва — 4 часа. Это пример, не запись в твоём журнале.', 'Example: café, 17:00–21:00, no break — 4 hours. This is an example, not a journal entry.', '例：カフェ17:00～21:00、休憩なし＝4時間。この例は記録には追加されません。')}</p></div>}
      <div className="sw-list">{journal.shifts.map(s => <article className="sw-record" key={s.id}><div><span className={`sw-kind sw-kind-${s.kind}`}>{s.kind === 'actual' ? t('Отработано', 'Worked', '実績') : t('План', 'Planned', '予定')}</span><h3>{s.employer}</h3><p>{s.start.replace('T', ' ')} → {s.end.replace('T', ' ')} JST</p><p>{hours(workMinutes(s))} · {s.rate ? `${yen(+s.rate)} / ${t('час', 'hour', '時')}` : t('Ставка не указана', 'No rate entered', '時給未入力')}</p>{s.breaks.length > 0 && <details><summary>{t('Перерывы', 'Breaks', '休憩')} · {s.breaks.length}</summary>{s.breaks.map((b, i) => <p key={i}>{b.start.replace('T', ' ')} → {b.end.replace('T', ' ')}</p>)}</details>}</div><div className="sw-record-actions no-print"><button type="button" className="btn btn-secondary" onClick={() => { setEditing(s.id); setDraft(structuredClone(s)); setError(''); setNotice(''); formRef.current?.scrollIntoView({ block: 'start' }); document.getElementById('sw-form-title')?.focus({ preventScroll: true }); }}>{t('Изменить', 'Edit', '編集')}</button><button type="button" className="sw-link" onClick={() => setDeleting(s.id)}>{t('Удалить', 'Delete', '削除')}</button>{deleting === s.id && <div className="sw-confirm"><p>{t('Удалить эту смену из черновика?', 'Delete this shift from the draft?', '下書きからこの勤務を削除しますか？')}</p><button type="button" className="btn btn-secondary" onClick={() => { update({ ...journal, shifts: journal.shifts.filter(x => x.id !== s.id) }); setDeleting(''); if (editing === s.id) { setEditing(''); setDraft(freshShift(anchor)); } }}>{t('Да, удалить', 'Yes, delete', '削除する')}</button><button type="button" className="sw-link" onClick={() => setDeleting('')}>{t('Отмена', 'Cancel', 'キャンセル')}</button></div>}</div></article>)}</div>
    </section>
    <section className="planning-panel sw-storage no-print"><h2>{t('Сохранение и резервная копия', 'Save and back up', '保存・バックアップ')}</h2><p>{t('Записи не отправляются на сервер и не синхронизируются с кабинетом. Без кнопки «Сохранить в браузере» изменения пропадут после выхода. Очистка данных браузера удаляет сохранение; JSON-копия позволяет перенести журнал. На общем компьютере не сохраняй личные записи.', 'Records are not sent to a server or synced to your account. Without “Save in browser”, changes are lost on leaving. Clearing browser data removes the saved journal; a JSON backup lets you transfer it. Do not save personal records on a shared computer.', 'サーバー送信・アカウント同期はありません。「ブラウザに保存」しない変更はページを離れると消えます。ブラウザデータの削除で保存も消えます。JSONで移行できます。共有端末には個人的な記録を保存しないでください。')}</p>
      <div className="planning-actions"><button type="button" className="btn btn-primary" onClick={save}>{t('Сохранить в браузере', 'Save in browser', 'ブラウザに保存')}</button><button type="button" className="btn btn-secondary" onClick={load}>{t('Загрузить из браузера', 'Load from browser', 'ブラウザから読込')}</button><button type="button" className="btn btn-secondary" onClick={download}>{t('Скачать JSON-копию', 'Download JSON backup', 'JSONを保存')}</button><PrintButton/></div>
      <label className="sw-import">{t('Импорт JSON-копии · до 150 КБ', 'Import JSON backup · up to 150 KB', 'JSONを読込・150KBまで')}<input type="file" accept=".json,application/json" disabled={busy} onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; void importFile(file); }}/></label>
      <button type="button" className="sw-link" onClick={() => setPending({ journal: emptyJournal(), label: t('Новый пустой журнал', 'New empty journal', '新しい空の記録') })}>{t('Начать новый журнал', 'Start a new journal', '新しい記録を始める')}</button>
      {pending && <div className="sw-confirm" role="region" aria-label={t('Подтверждение замены', 'Confirm replacement', '置き換えの確認')}><strong>{pending.label} · {pending.journal.shifts.length} {t('смен', 'shifts', '件')}</strong><p>{t('Заменить текущий черновик? Несохранённые записи и поля смены будут потеряны. Сохранение в браузере не изменится до отдельного нажатия «Сохранить».', 'Replace the current draft? Unsaved records and shift fields will be lost. Browser storage stays unchanged until you explicitly save.', '現在の下書きを置き換えますか？未保存の記録・入力欄は失われます。ブラウザの保存内容は保存ボタンを押すまで変わりません。')}</p><div className="planning-actions"><button type="button" className="btn btn-primary" onClick={() => { update(pending.journal); setPending(null); setDraft(freshShift(anchor)); setEditing(''); setDeleting(''); }}>{t('Заменить черновик', 'Replace draft', '下書きを置き換える')}</button><button type="button" className="btn btn-secondary" onClick={() => setPending(null)}>{t('Отмена', 'Cancel', 'キャンセル')}</button></div></div>}
    </section>
    <footer className="planning-panel"><h2>{t('Правила и первоисточники', 'Rules and primary sources', 'ルールと公式情報')}</h2><p>{t('Общая памятка, не юридическая консультация. При смене статуса, выпуске, академическом отпуске или нестандартной работе уточни условия у ISA и школы. Если есть спор с работодателем, сохрани доказательства и открой инструкцию ниже.', 'General guidance, not legal advice. Check with ISA and your school for status changes, graduation, leave of absence or unusual work. For a dispute, keep evidence and use the guide below.', '一般案内であり法律相談ではありません。資格変更・卒業・休学・特殊な仕事は入管と学校に確認。勤務先との問題は証拠を保存し、下の案内をご覧ください。')}</p><SourceLinks items={workSources}/><div className="planning-actions"><a href="#work-problems">{t('Проблемы на работе', 'Problems at work', '仕事のトラブル')} →</a><a href="#everyday-japanese">{t('Фразы для собеседования', 'Interview phrases', '面接のフレーズ')} →</a><a href="#after-school">{t('Что после языковой школы?', 'After language school', '日本語学校の次の進路')} →</a></div></footer>
  </div>;
}
