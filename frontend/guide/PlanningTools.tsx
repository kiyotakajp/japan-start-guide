import { useEffect, useRef, useState } from 'react';
import { usePreferences } from '../lib/i18n';
import { l, sources } from './reference-model';
import { SourceLinks, SaveMessage, PrintButton } from './PlanningShared';
import { AfterSchool } from './AfterSchool';
import { ScholarshipTool } from './ScholarshipTool';
import { scholarshipChecked } from './scholarships';
import { StudyFundingTool } from './StudyFundingTool';
import { fundingChecked } from './study-funding';
import { RentalHelp } from './RentalHelp';
import { StudentWork } from './StudentWork';
import { JlptCalendar } from './JlptCalendar';
import { jlptChecked } from './jlpt-calendar';
import { FamilyLife } from './FamilyLife';
import { familyChecked } from './family-life';
import { ArrivalApps } from './ArrivalApps';
import { appsChecked } from './arrival-apps';
import { IncomeAbroad } from './IncomeAbroad';
import { incomeChecked } from './income-abroad';
import { studentWorkChecked } from './student-work-model';
import { rentalChecked } from './rental-help';
import { EverydayJapanese } from './EverydayJapanese';
import { WorkProblems } from './WorkProblems';
import { HspCalculator } from './HspCalculator';
import { HspHeadingArt } from './HspVisuals';
import { hspChecked } from './hsp-model';
import { visaSources } from './visa-model';
import { plannerIds, plannerTitles, plannerIntros, planningChecked, documentCases, documentList, documentNotes, documentSources, fundingLabels, type PlannerId, type DocumentCase, type Funding } from './planning-documents';
import { calendarSteps, buildCalendar, dateKindLabels, type CalendarMode } from './planning-calendar';
import { localDay, validDate } from './practical-calculations';
import { savePlannerTasks, type ToolResult } from './practical-api';
import { urgentCases, urgentSources } from './urgent-help';

function ToolIcon({ index }: { index: number }) {
  if (index === 14) return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M5 3h14v18l-3-2-4 2-4-2-3 2V3ZM8 7h8M8 11h8m-8 4h3"/><path d="m14 14 2 2 4-4"/></svg>;
  if (index === 12) return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="8" cy="6" r="3"/><circle cx="17" cy="8" r="2"/><path d="M2 21v-5a6 6 0 0 1 12 0v5m2-8a5 5 0 0 1 6 5v3"/></svg>;
  if (index === 11) return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 2v6m10-6v6M3 11h18m-13 4 3 3 5-5"/></svg>;
  if (index === 10) return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></svg>;
  if (index === 9) return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="m2 10 10-8 10 8M5 8v13h14V8M9 21v-8h6v8M9 9h6"/></svg>;
  if (index === 8) return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M5 3h10l4 4v14H5V3Zm10 0v5h4M8 11h8m-8 4h4m-4 3h8"/></svg>;
  if (index === 7) return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="m2 7 10-4 10 4-10 4L2 7Zm4 2v5m12-5v5M4 18h16M7 15v6m5-6v6m5-6v6"/></svg>;
  if (index === 6) return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="5" y="2" width="14" height="20" rx="3"/><path d="M8 6h8v3H8zM8 13h2m4 0h2m-8 4h2m4 0h2"/></svg>;
  if (index > 2) return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">{index === 3 ? <><path d="m2 8 10-5 10 5-10 5L2 8Zm4 2v7c4 3 8 3 12 0v-7M22 8v8"/></> : index === 4 ? <><path d="M4 3h16v13H9l-5 5V3Zm4 5h8m-8 4h5"/></> : <><rect x="3" y="7" width="18" height="14" rx="3"/><path d="M8 7V3h8v4M3 12h18m-9-2v5"/></>}</svg>;
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">{index === 0 ? <><path d="M7 3h10l3 3v15H4V3h3m2 6h6M9 13h6M9 17h6M6 9h.1M6 13h.1M6 17h.1" /></> : index === 1 ? <><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 2v6m10-6v6M3 11h18m-14 4h3m4 0h3m-10 3h3"/></> : <><path d="M12 3 3 7v5c0 5 9 10 9 10s9-5 9-10V7L12 3Z"/><path d="M12 7v7m0 3v.1"/></>}</svg>;
}
export function PlanningLinks({ ids = plannerIds }: { ids?: readonly PlannerId[] }) {
  const { language } = usePreferences();
  return <section aria-label={l('Практические инструменты', 'Practical tools', '準備ツール')[language]}><h2 className="planning-tools-heading">{l('Практические инструменты', 'Practical tools', '準備ツール')[language]}</h2><div className="planning-hub">{ids.map(id => <a className={`planning-link planning-color-${plannerIds.indexOf(id)}`} href={`#${id}`} key={id}>
    <span className="planning-icon"><ToolIcon index={plannerIds.indexOf(id)}/></span><span><strong>{plannerTitles[id][language]}</strong><span>{plannerIntros[id][language]}</span></span><span aria-hidden="true">↗</span>
  </a>)}</div></section>;
}
function DocumentsTool() {
  const { language } = usePreferences();
  const [kind, setKind] = useState<DocumentCase>('admission');
  const [funding, setFunding] = useState<Funding>('self');
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [status, setStatus] = useState<ToolResult | ''>('');
  const [busy, setBusy] = useState(false);
  const list = documentList(kind, funding), completed = list.filter(x => done[`${kind}:${x.key}`]).length;
  async function save() {
    if (busy) return;
    setBusy(true); setStatus('');
    try { setStatus(await savePlannerTasks(`documents-${kind}`, list.map(x => ({ key: x.key, title: `${documentCases[kind][language]}: ${x.title[language]}`, completed: !!done[`${kind}:${x.key}`], dueDate: '' })))); }
    finally { setBusy(false); }
  }
  return <div className="planning-layout">
    <aside className="planning-panel planning-controls">
      <p className="guide-kicker">01 / {l('Твоя ситуация', 'Your situation', 'あなたの状況')[language]}</p>
      <fieldset disabled={busy}><label>{l('Что готовишь?', 'What are you preparing?', '準備する手続は？')[language]}<select value={kind} onChange={e => { setKind(e.target.value as DocumentCase); setStatus(''); }}>{Object.entries(documentCases).map(([id, title]) => <option value={id} key={id}>{title[language]}</option>)}</select></label>
      {(kind === 'admission' || kind === 'student-coe') && <label>{l('Кто оплачивает учёбу?', 'Who funds the studies?', '学費の支弁方法は？')[language]}<select value={funding} onChange={e => { setFunding(e.target.value as Funding); setStatus(''); }}>{Object.entries(fundingLabels).map(([id, title]) => <option value={id} key={id}>{title[language]}</option>)}</select></label>}</fieldset>
      <p className="planning-note">{documentNotes[kind][language]}</p>
      {(kind === 'admission' || kind === 'student-coe') && <a href="#study-funding">{l('Разобрать финансовые документы', 'Understand funding documents', '経費支弁資料を詳しく')[language]} →</a>}
      <div className="planning-progress"><strong>{completed} / {list.length}</strong><span>{l('отмечено готовым', 'marked ready', '準備済み')[language]}</span><progress value={completed} max={list.length} aria-label={l('Готовность документов', 'Document readiness', '書類の準備状況')[language]}/></div>
      <p className="planning-note">{l('Рабочий список, не исчерпывающий перечень обязательных документов и не юридическая консультация. Официальные формы и уточнения:', 'A working checklist, not an exhaustive mandatory list or legal advice. Official forms and details:', '準備用リストであり、必須書類の完全な一覧や法律相談ではありません。公式様式・詳細：')[language]}</p>
      <SourceLinks items={documentSources[kind]}/>
    </aside>
    <section className="planning-panel"><p className="guide-kicker">02 / {l('Твой список', 'Your checklist', 'あなたのリスト')[language]}</p><h2>{documentCases[kind][language]}</h2>
      <div className="planning-documents">{list.map((x, index) => <div className="planning-document" key={x.key} data-done={!!done[`${kind}:${x.key}`]}>
        <label><input type="checkbox" disabled={busy} checked={!!done[`${kind}:${x.key}`]} onChange={e => { setDone({ ...done, [`${kind}:${x.key}`]: e.target.checked }); setStatus(''); }}/><span>{String(index + 1).padStart(2, '0')} · {x.title[language]}</span></label><p>{x.note[language]}</p>
      </div>)}</div>
      <div className="planning-actions"><button type="button" className="btn btn-primary" disabled={busy} onClick={() => { void save(); }}>{busy ? l('Сохраняю…', 'Saving…', '保存中…')[language] : l('Добавить список в мои дела', 'Add checklist to my tasks', 'やることに追加')[language]}</button><PrintButton/></div>
      <SaveMessage status={status} documents/>
      <p className="planning-note">{l('До сохранения отметки живут только на этой странице. Первое добавление переносит текущую готовность; дальнейшие изменения сохранённых дел делай в кабинете. Файлы и номера документов не нужны.', 'Until saved, marks exist only on this page. First import includes current readiness; edit saved tasks in your account afterwards. No document files or numbers needed.', '保存前のチェックはこのページ内だけです。初回追加時に完了状態を反映し、その後の保存済み項目はマイページで編集。書類ファイル・番号は不要です。')[language]}</p>
    </section>
  </div>;
}
function CalendarTool() {
  const { language } = usePreferences();
  const [mode, setMode] = useState<CalendarMode>('study'), [anchor, setAnchor] = useState(''), [deadline, setDeadline] = useState(''), [sixMonths, setSixMonths] = useState(false);
  const [excluded, setExcluded] = useState<Record<string, boolean>>({}), [status, setStatus] = useState<ToolResult | ''>(''), [busy, setBusy] = useState(false);
  const [downloadError, setDownloadError] = useState(false);
  const rows = calendarSteps(mode, anchor, deadline, sixMonths), selected = rows.filter(r => !excluded[r.key]);
  const invalid = !!anchor && (!validDate(anchor) || (mode === 'study' && !!deadline && (!validDate(deadline) || deadline > anchor)));
  const scope = `calendar-${mode}-${anchor}`;
  function changed() { setStatus(''); setDownloadError(false); }
  async function save() {
    if (busy || invalid || !selected.length) return;
    setBusy(true); changed();
    try { setStatus(await savePlannerTasks(scope, selected.map(r => ({key:r.key, title:`${dateKindLabels[r.kind][language]}: ${r.title[language]}`, dueDate:r.date, completed:false})))); }
    finally { setBusy(false); }
  }
  function download() {
    setDownloadError(false);
    if (invalid) return;
    const text = buildCalendar(scope, selected.map(r => ({key:r.key, title:`${dateKindLabels[r.kind][language]}: ${r.title[language]}`, note:r.note[language], date:r.date})), language);
    if (!text) { setDownloadError(true); return; }
    try {
      const url = URL.createObjectURL(new Blob([text], {type:'text/calendar;charset=utf-8'}));
      const link = document.createElement('a'); link.href = url; link.download = `japan-plan-${mode}-${anchor}.ics`; document.body.append(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch { setDownloadError(true); }
  }
  return <div className="planning-layout"><aside className="planning-panel planning-controls"><p className="guide-kicker">01 / {l('От какой даты считаем', 'Plan around a date', '基準日を設定')[language]}</p>
    <a className="btn btn-secondary" href="#jlpt-calendar">{l('Планируешь JLPT? Открой календарь экзамена', 'Planning JLPT? Open the exam calendar', 'JLPTの予定は受験カレンダーへ')[language]} →</a>
    <fieldset disabled={busy}><label>{l('Что планируешь?', 'What are you planning?', '計画することは？')[language]}<select value={mode} onChange={e => {setMode(e.target.value as CalendarMode); setAnchor(''); setDeadline(''); setExcluded({}); changed();}}><option value="study">{l('Начало учёбы / набор', 'Course start / intake', '入学・授業開始')[language]}</option><option value="renewal">{l('Продление пребывания', 'Residence extension', '在留期間更新')[language]}</option></select></label>
    <label>{mode === 'study' ? l('Дата начала учёбы', 'Course start date', '授業開始日')[language] : l('Окончание срока пребывания', 'Residence expiry date', '在留期限')[language]}<input type="date" min="2001-01-01" max="2099-12-31" value={anchor} onChange={e => {setAnchor(e.target.value); changed();}}/></label>
    {mode === 'study' ? <label>{l('Дедлайн школы, если известен', 'School deadline, if known', '分かれば学校の出願締切')[language]}<input type="date" min="2000-01-01" max={anchor || '2099-12-31'} value={deadline} onChange={e => {setDeadline(e.target.value); changed();}}/></label> : <label className="planning-check"><input type="checkbox" checked={sixMonths} onChange={e => {setSixMonths(e.target.checked); changed();}}/><span>{l('Текущий разрешённый срок — 6 месяцев или больше (не остаток времени)', 'Current granted stay is at least six months (not time remaining)', '現在許可された在留期間が6か月以上（残り期間ではありません）')[language]}</span></label>}</fieldset>
    <p className="planning-note">{mode === 'study' ? l('Планировочные даты — наши ориентиры на основе общего графика JASSO. Это не сроки конкретной школы. Впиши её настоящий дедлайн отдельно.', 'Planning dates are our suggestions based on JASSO’s general timeline, not your school’s deadlines. Enter the actual deadline separately.', '準備日はJASSOの一般的な流れを参考にした目安で、個別の学校の締切ではありません。実際の締切は別途入力してください。')[language] : l('Сверяй срок пребывания, а не срок действия въездной визы. Для коротких сроков и онлайн-подачи уточняй правила ISA отдельно. Дата в календаре не продлевает статус.', 'Use residence expiry, not entry-visa validity. Check short-stay and online filing rules with ISA. Calendar dates do not extend status.', '入国ビザの有効期限ではなく在留期限を確認。短い在留期間・オンライン申請は入管に個別確認。予定登録では延長されません。')[language]}</p>
    <SourceLinks items={mode === 'study' ? [sources.timeline] : [visaSources.extension, visaSources.online]}/>
  </aside><section className="planning-panel"><p className="guide-kicker">02 / {l('План по шагам', 'Your timeline', '準備の流れ')[language]}</p><h2>{l('От подготовки к следующему шагу', 'From preparation to your next step', '準備から次の一歩へ')[language]}</h2>
    {invalid ? <p className="planning-warning" role="alert">{l('Проверь даты: дедлайн школы не должен быть позже начала учёбы.', 'Check the dates: school deadline must not be after course start.', '日付を確認してください。出願締切は授業開始日より後にはできません。')[language]}</p> : !rows.length ? <div className="planning-empty"><ToolIcon index={1}/><h3>{l('Выбери дату слева', 'Choose a date to begin', '基準日を選んでください')[language]}</h3><p>{l('Здесь появятся этапы подготовки. Любой этап можно исключить из сохранения и экспорта.', 'Preparation steps will appear here. Exclude any step from saving and export.', '準備の段階がここに表示されます。保存・書き出しから項目を外すこともできます。')[language]}</p></div> : <ol className="planning-timeline">{rows.map(r => <li key={r.key}><label className="planning-check"><input type="checkbox" disabled={busy} checked={!excluded[r.key]} onChange={e => {setExcluded({...excluded,[r.key]:!e.target.checked}); changed();}}/><span><time dateTime={r.date}>{r.date.split('-').reverse().join('.')}</time><strong>{r.title[language]}</strong></span></label><div><span className={`planning-badge planning-${r.kind}`}>{dateKindLabels[r.kind][language]}</span>{r.date < localDay() && <span className="planning-past">{l('Дата уже прошла — проверь статус', 'Date passed — check status', '過去の日付・状況を確認')[language]}</span>}<p>{r.note[language]}</p></div></li>)}</ol>}
    <div className="planning-actions"><button type="button" className="btn btn-primary" disabled={busy || invalid || !selected.length} onClick={() => {void save();}}>{l('Добавить даты в мои дела', 'Add dates to my tasks', '日付付きでやることに追加')[language]}</button><button type="button" className="btn btn-secondary" disabled={invalid || !selected.length} onClick={download}>{l('Скачать календарь .ics', 'Download calendar .ics', 'カレンダー .ics を保存')[language]}</button><PrintButton/></div>
    <SaveMessage status={status}/>{downloadError && <p role="alert">{l('Не удалось создать календарь. Проверь даты или используй печать.', 'Could not create the calendar. Check dates or use print.', 'カレンダーを作成できません。日付を確認するか印刷をご利用ください。')[language]}</p>}
    <p className="planning-note">{l('Сайт не отправляет напоминания. Открой .ics в своём календаре и настрой уведомления там. Повторное добавление в кабинет не меняет старые сроки; редактируй их в «Моих делах». Другая основная дата создаёт отдельный план.', 'The site does not send reminders. Open .ics in your calendar and configure alerts there. Re-import does not change saved due dates; edit My tasks. A different anchor date creates a separate plan.', 'サイトからの通知はありません。.icsをカレンダーに取り込み通知を設定してください。再追加で既存期限は変わらないためマイページで編集。基準日を変えると別の計画になります。')[language]}</p>
  </section></div>;
}
function UrgentTool() {
  const { language } = usePreferences();
  const [active, setActive] = useState(urgentCases[0]!.id);
  const previousCase = useRef(active);
  useEffect(() => {
    if (previousCase.current === active) return;
    previousCase.current = active;
    const heading = document.getElementById('planning-urgent-title');
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: 'start', behavior: 'auto' });
  }, [active]);
  const entry = urgentCases.find(x => x.id === active)!;
  return <><div className="planning-emergency"><strong>{l('Если опасность прямо сейчас', 'If there is immediate danger', '今すぐ危険な場合')[language]}</strong><a href="tel:119">119 · {l('Скорая / пожар', 'Ambulance / fire', '救急・消防')[language]}</a><a href="tel:110">110 · {l('Полиция', 'Police', '警察')[language]}</a><small>{l('Номера действуют в Японии. Этот сайт не принимает вызовы.', 'Numbers are for Japan. This website does not receive emergency calls.', '日本国内の番号です。このサイトは緊急通報を受け付けません。')[language]}</small></div>
    <div className="planning-layout"><aside className="planning-panel planning-controls"><h2>{l('Что случилось?', 'What happened?', 'どんな状況ですか？')[language]}</h2><div className="planning-situations" role="group" aria-label={l('Ситуация', 'Situation', '状況')[language]}>{urgentCases.map(x => <button type="button" aria-pressed={active === x.id} key={x.id} onClick={() => setActive(x.id)}>{x.title[language]} <span aria-hidden="true">→</span></button>)}</div><p className="planning-note">{l('Общая памятка, не медицинская или юридическая консультация. При срочной угрозе не трать время на чтение — звони в экстренную службу.', 'General guidance, not medical or legal advice. For immediate danger, call emergency services instead of reading.', '一般的な案内であり医療・法律相談ではありません。緊急時は読むより先に通報してください。')[language]}</p><SourceLinks items={[urgentSources.medical]}/></aside>
    <article className="planning-panel planning-urgent" key={entry.id}><h2 id="planning-urgent-title" tabIndex={-1}>{entry.title[language]}</h2><div className="planning-first"><span className="guide-kicker">01 / {l('Сначала', 'First', '最初に')[language]}</span><p>{entry.first[language]}</p></div>
      <h3>{l('Дальше по шагам', 'Next steps', '次の手順')[language]}</h3><ol>{entry.steps.map((step, i) => <li key={i}>{step[language]}</li>)}</ol>
      <h3>{l('Что подготовить', 'What to prepare', '準備するもの')[language]}</h3><p>{entry.bring[language]}</p>
      <div className="planning-contact"><h3>{l('Куда обратиться', 'Who to contact', '相談先')[language]}</h3><p>{entry.contact[language]}</p>{entry.phone && <a href={`tel:${entry.phone}`}>{l('Позвонить', 'Call', '電話する')[language]} · {entry.phone}</a>}</div>
      <div className="planning-phrase"><span className="guide-kicker">{l('Покажи или прочитай', 'Show or read aloud', '見せる・読み上げる')[language]}</span><p lang="ja">{entry.phrase}</p><small lang="ja">{entry.reading}</small><p>{entry.meaning[language]}</p></div>
      <SourceLinks items={entry.sources}/><div className="planning-actions"><a className="btn btn-secondary" href={entry.id === 'employer' ? '#work-problems' : `#${entry.related}`}>{l('Подробнее в гиде', 'Read the guide', 'ガイドで詳しく')[language]} →</a><PrintButton/></div>
    </article></div></>;
}
export function PlanningPage({ id }: { id: PlannerId }) {
  const { language } = usePreferences();
  const checked = id === 'income-abroad' ? incomeChecked : id === 'arrival-apps' ? appsChecked : id === 'family-life' ? familyChecked : id === 'jlpt-calendar' ? jlptChecked : id === 'student-work' ? studentWorkChecked : id === 'hsp-calculator' ? hspChecked : id === 'scholarships' ? scholarshipChecked : id === 'study-funding' ? fundingChecked : id === 'rental-help' ? rentalChecked : planningChecked;
  return <article className={`guide-planner${id === 'hsp-calculator' ? ' hsp-page' : ''}`}>{id === 'hsp-calculator' && <HspHeadingArt caption={l('Больше возможностей в Японии', 'More possibilities in Japan', '日本で広がる可能性')[language]}/>}<a className="guide-back no-print" href="#guides">← {l('Все материалы', 'All guides', 'ガイド一覧')[language]}</a>
    <header className="planning-heading"><p className="guide-kicker">{l('Не просто прочитать — сделать', 'From reading to action', '読むだけでなく行動へ')[language]}</p><h1 id="guide-planner-heading" tabIndex={-1}>{plannerTitles[id][language]}</h1><p>{plannerIntros[id][language]}</p><small>{id === 'everyday-japanese' ? l('Материал обновлён', 'Material updated', '更新日')[language] : l('Источники проверены', 'Sources reviewed', '出典確認日')[language]}: <time dateTime={checked}>{checked.split('-').reverse().join('.')}</time></small></header>
    <nav className="planning-nav no-print" aria-label={l('Инструменты гида', 'Guide tools', 'ガイドのツール')[language]}>{plannerIds.map(x => <a key={x} href={`#${x}`} aria-current={id === x ? 'page' : undefined}>{plannerTitles[x][language]}</a>)}</nav>
    {id === 'income-abroad' ? <IncomeAbroad/> : id === 'arrival-apps' ? <ArrivalApps/> : id === 'documents-helper' ? <DocumentsTool/> : id === 'preparation-calendar' ? <CalendarTool/> : id === 'urgent-help' ? <UrgentTool/> : id === 'after-school' ? <AfterSchool/> : id === 'everyday-japanese' ? <EverydayJapanese/> : id === 'hsp-calculator' ? <HspCalculator/> : id === 'scholarships' ? <ScholarshipTool/> : id === 'study-funding' ? <StudyFundingTool/> : id === 'rental-help' ? <RentalHelp/> : id === 'student-work' ? <StudentWork/> : id === 'jlpt-calendar' ? <JlptCalendar/> : id === 'family-life' ? <FamilyLife/> : <WorkProblems/>}
  </article>;
}
