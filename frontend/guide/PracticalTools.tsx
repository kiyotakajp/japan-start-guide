import { useState } from 'react';
import { usePreferences } from '../lib/i18n';
import { l } from './reference-model';
import { isPracticalId, type PracticalId } from './practical-model';
import { attendanceResult, daysBetween, emptyAttendance, emptySalary, localDay, salaryKeys, salaryResult, sampleSalary, shiftDate, validDate, type AttendanceValues, type SalaryValues } from './practical-calculations';
import { loadSnapshot, saveSnapshot, saveTasks, type ToolResult } from './practical-api';
import { taskTemplates } from './practical-tasks';
import type { Localized } from './content';

const copy = {
  title: l('Попробуй на своих данных', 'Try it with your own information', '自分の情報で試す'),
  privacy: l('Расчёты остаются на этой странице до нажатия «Сохранить». Документы, медицинские сведения и номера счетов не нужны.', 'Calculations stay on this page until you choose Save. No documents, medical details or account numbers are needed.', '「保存」を押すまで計算内容はこのページ内にとどまります。書類・医療情報・口座番号は不要です。'),
  save: l('Сохранить / заменить снимок в кабинете', 'Save / replace account snapshot', 'マイページの記録を保存・置換'),
  load: l('Загрузить мой сохранённый снимок', 'Load my saved snapshot', '保存した記録を読み込む'),
  busy: l('Сохраняю…', 'Saving…', '保存中…'),
  saved: l('Сохранено в кабинете.', 'Saved to your account.', 'マイページに保存しました。'),
  loaded: l('Снимок загружен. Проверь, актуальны ли данные.', 'Snapshot loaded. Check that the information is still current.', '記録を読み込みました。現在も正しい情報か確認してください。'),
  login: l('Сначала войди в кабинет. После входа вернись сюда и сохрани ещё раз.', 'Sign in first, then return here and save again.', '先にログインし、このページへ戻って保存してください。'),
  failed: l('Не удалось выполнить действие. Данные на странице остались — попробуй ещё раз.', 'The action failed. Your inputs remain on the page; please retry.', '処理できませんでした。入力はページに残っています。再試行してください。'),
  limit: l('Сохранения заполнены. Удали ненужное в кабинете и повтори.', 'Your saved collection is full. Remove an item and retry.', '保存件数の上限です。不要な項目を削除して再試行してください。'),
  empty: l('Сохранённого снимка пока нет.', 'No saved snapshot yet.', '保存した記録はまだありません。'),
  account: l('Открыть кабинет', 'Open my account', 'マイページへ'),
  salaryNote: l('Проверка зарплатного листа, не автоматический налоговый расчёт. Все суммы за один месяц в JPY. Неизвестные удержания оставь пустыми; 0 вводи только если подтвердил отсутствие платежа. Отдельные счета включай в расходы, не повторяя удержания.', 'Payslip arithmetic, not automatic tax calculation. Enter one month in JPY. Leave unknown deductions blank; enter 0 only for confirmed zero charges. Include separately billed payments in expenses without repeating deductions.', '税額の自動計算ではなく給与明細の算術確認です。同じ月の円額を入力。不明な控除は空欄、確認済みのゼロだけ0とします。別納の支払いは生活費に含め、控除を重複させません。'),
  salaryInvalid: l('Заполни все поля целыми неотрицательными суммами. Удержания не должны превышать начисление; расход может быть выше остатка — тогда будет дефицит.', 'Fill every field with whole non-negative amounts. Deductions cannot exceed gross pay; expenses may exceed take-home pay, producing a deficit.', 'すべて整数の非負金額で入力。控除は総支給額以下とします。生活費が手取りを超える場合は赤字を表示します。'),
  example: l('Заполнить вымышленный пример', 'Fill a fictional example', '架空の例を入力'),
  reset: l('Очистить расчёт', 'Clear calculation', '計算をクリア'),
  net: l('После удержаний', 'After deductions', '控除後'),
  remaining: l('После указанных расходов', 'After entered expenses', '入力した生活費の後'),
  scenario: l('Сценарий, не полученный доход. Сохранение не меняет баланс или накопления.', 'A scenario, not received income. Saving does not change your balance or savings.', '計算シナリオであり実際の入金ではありません。保存しても残高・貯金は変わりません。'),
  attendanceNote: l('За выбранный период внеси уже проведённые единицы и пропуски по методике школы, включая пересчёт опозданий. Не включай будущие занятия. Снимок сохраняется вручную, связи со школьной системой нет.', 'Enter units already held and absences for your chosen period using the school’s counting method, including converted lateness. Exclude future classes. Snapshots are saved manually; there is no school-system connection.', '選んだ期間の実施済み単位と、遅刻換算を含む学校方式の欠席数を入力。未来の授業は含めません。手動保存で、学校システムとの連携はありません。'),
  attendanceInvalid: l('Нужны проведённые единицы больше 0, пропуски не больше проведённых и твоя цель от 0 до 100% (больше 0).', 'Enter held units above zero, absences no greater than held units, and a personal target above 0 and up to 100%.', '実施数は0より大きく、欠席数は実施数以下、目標は0より大きく100%以下で入力してください。'),
  percentage: l('По твоим данным', 'From your inputs', '入力からの計算'),
  below: l('Ниже твоей цели: сверь записи и обсуди план со школой.', 'Below your target: reconcile records and discuss a plan with your school.', '自分の目標未満です。記録を照合し学校と相談しましょう。'),
  above: l('Не ниже твоей цели. Это не подтверждение продления статуса.', 'At or above your target. This does not confirm a residence extension.', '自分の目標以上です。在留期間更新を保証しません。'),
  taskTitle: l('Мой список действий и сроков', 'My actions and dates', '自分の行動・日付リスト'),
  taskNote: l('Выбери нужное и внеси сроки из своих уведомлений. Пустая дата означает дело без срока. Это задачи кабинета, без push-уведомлений и отправки заявлений. Повторное добавление не меняет сроки и отметки существующих дел; редактировать их можно в кабинете.', 'Select relevant tasks and enter dates from your notices. Blank dates create undated tasks. These are account tasks, with no push notifications or application submission. Reimporting preserves dates and completion of existing tasks; edit them in your account.', '必要な項目を選び通知の日付を入力。空欄は期限なしのタスクです。プッシュ通知・申請送信はありません。再追加しても既存の日付・完了状態は変わりません。編集はマイページで行います。'),
  addTasks: l('Добавить выбранные дела в кабинет', 'Add selected tasks to my account', '選択したタスクを追加'),
  date: l('Мой срок', 'My date', '予定日'),
  custom: l('Ещё одно дело / отдельный взнос', 'Another task / instalment', '別のタスク・分割払い'),
  addRow: l('Добавить строку', 'Add a row', '行を追加'),
  remove: l('Убрать строку', 'Remove row', '行を削除'),
  departure: l('Дата постоянного отъезда', 'Permanent departure date', '生活拠点を移す出国日'),
  makePlan: l('Заполнить предложенные даты', 'Fill suggested dates', '提案日を入力'),
  planning: l('Предлагаемые даты — организационный план за 30, 14 и 7 дней до вылета, НЕ юридические сроки. Кнопка заменит даты в списке ниже. Сверь их с договорами и уведомлениями; просроченные предложения не скрываются.', 'Suggestions are a planning schedule 30, 14 and 7 days before the flight, NOT legal deadlines. The button replaces dates below. Check contracts and notices; suggestions in the past remain visible.', '提案は出国30・14・7日前の準備予定で、法定期限ではありません。ボタンで下の日付を置換します。契約・通知と照合し、過去の日付も表示されます。'),
  until: l('Дней до отъезда', 'Days until departure', '出国までの日数'),
  past: l('Дата уже прошла', 'Date has passed', '日付は過ぎています'),
  insuranceNote: l('Опрос выбирает, с кем обсудить оформление. Он не устанавливает право на страхование или льготу и не оценивает здоровье.', 'This questionnaire points you to the right enrolment discussion. It does not determine insurance or relief eligibility or assess health.', '加入相談先を整理する質問票です。保険・免除の資格判定や健康状態の評価は行いません。'),
  situation: l('Твоя ситуация', 'Your situation', '現在の状況'),
  coverage: l('Что подтверждено по медицинскому покрытию?', 'What health coverage is confirmed?', '健康保険の確認状況'),
};
const salaryLabels: Record<keyof SalaryValues, Localized> = {
  gross: l('Начислено за месяц · ¥', 'Monthly gross pay · ¥', '月の総支給額・円'),
  insurance: l('Все страховые удержания работника · ¥', 'All employee insurance deductions · ¥', '本人の保険料控除合計・円'),
  incomeTax: l('Удержанный 所得税 · ¥', 'Withheld income tax · ¥', '源泉所得税・円'),
  residentTax: l('Удержанный 住民税 · ¥', 'Withheld resident tax · ¥', '天引き住民税・円'),
  other: l('Прочие удержания · ¥', 'Other deductions · ¥', 'その他の控除・円'),
  expenses: l('Расходы и отдельные счета · ¥', 'Expenses and separate bills · ¥', '生活費・別納の請求・円'),
};
const attendanceLabels: Record<keyof AttendanceValues, Localized> = {
  total: l('Проведено единиц за период', 'Units held in the period', '期間中の実施単位'),
  missed: l('Пропущено единиц', 'Units missed', '欠席単位'),
  target: l('Твоя цель по правилам школы · %', 'Your school-based target · %', '学校と確認した目標・%'),
};
const situations = { employee: l('Работаю', 'Employed', '勤務中'), student: l('Учусь', 'Student', '学生'), unemployed: l('Не работаю / между работами', 'Not working / between jobs', '無職・離職中'), family: l('Живу с семьёй', 'Living with family', '家族と生活') };
const coverages = { unknown: l('Не знаю', 'Not sure', '不明'), employer: l('Есть покрытие работодателя', 'Employer coverage confirmed', '勤務先の保険加入済み'), dependent: l('Оформлен как иждивенец', 'Dependent coverage confirmed', '被扶養者として認定済み'), none: l('Покрытие не оформлено', 'Not enrolled', '未加入') };
export function insuranceDirection(role: keyof typeof situations, coverage: keyof typeof coverages): Localized {
  if (coverage === 'employer') return l('Начни с HR: получи подтверждение дат и страховщика, отдельно проверь 厚生年金. Если раньше был 国民健康保険, уточни завершение прежнего покрытия в городе. Студенческая пенсионная отсрочка не заменяет обязательное страхование работника.', 'Start with HR: confirm dates and insurer and separately check Employees’ Pension. If you had NHI, arrange the municipal withdrawal procedure. Student postponement does not replace required employee coverage.', '人事へ加入日と保険者、厚生年金を確認。以前国保なら自治体で脱退手続きを確認します。学生納付特例は必要な被用者保険の代わりになりません。');
  if (coverage === 'dependent') return l('Подтверди у страховщика условия иждивения и изменения дохода. Медицинское иждивение не означает автоматически пенсионную категорию III: она касается отвечающего условиям супруга, а не любого члена семьи.', 'Confirm dependent conditions and income changes with the insurer. Health dependent coverage does not automatically establish pension Category III: that concerns an eligible spouse, not every family member.', '保険者で扶養条件と収入変化の届出を確認。健康保険の扶養と年金第３号は同じではなく、第３号は条件を満たす配偶者が対象です。');
  if (role === 'student') return l('Обсуди 国民健康保険 с муниципалитетом, а пенсионную категорию — с пенсионным окном. Если подходишь по возрасту и условиям, проверь 学生納付特例: школа, доход, ежегодная заявка. При работе сначала выясни у HR, нет ли обязательного покрытия работодателя.', 'Discuss NHI with the municipality and your pension category with the pension desk. Where age and eligibility apply, check student postponement: school, income and annual application. If employed, first check whether employee coverage is mandatory.', '自治体で国保と年金区分を相談。年齢等の条件に応じ学生納付特例の学校・所得・年度申請を確認します。勤務中なら先に人事へ被用者保険の対象か確認。');
  if (role === 'employee') return l('Сначала HR: уточни, обязан ли работодатель оформить твою работу в системе социального страхования, и дату начала. Если нет — муниципалитет и пенсионный офис проверят следующую систему. Не считай отсутствие строки в зарплате доказательством отсутствия обязанности.', 'Ask HR first whether your employment requires social-insurance enrolment and from what date. If not, the municipality and pension office can check the next scheme. A missing payslip line is not proof that no enrolment is required.', 'まず人事へ社会保険の適用と加入日を確認。対象外なら自治体・年金事務所で次の制度を相談します。給与明細に項目がないだけでは加入義務なしとは判断しません。');
  if (role === 'family') return l('Узнай у страховщика работающего члена семьи, возможно ли оформление иждивенца. Если нет, проверь 国民健康保険. Пенсионную категорию выясни отдельно; возраст, родство и условия дохода имеют значение, виза сама по себе не заменяет проверку.', 'Ask the working family member’s insurer about dependent eligibility. If unavailable, check NHI. Verify pension separately; age, relationship and income conditions matter, and a visa does not replace that assessment.', '勤務する家族の保険者へ扶養認定を確認。対象外なら国保を相談します。年金は年齢・続柄・所得等で別途確認し、在留資格だけでは判定しません。');
  return l('Уточни в городе 国民健康保険 и пенсионную категорию. После увольнения также сравни доступное иждивение и 任意継続 с прежним страховщиком — у них отдельные условия и короткие сроки. При низком доходе спроси о заявлении на льготу, не прекращая платежи самостоятельно.', 'Check NHI and pension category with the municipality. After resignation also compare dependent coverage and voluntary continuation with the previous insurer; each has conditions and short deadlines. Ask about relief for low income rather than stopping payments yourself.', '自治体で国保と年金区分を確認。退職後なら前の保険者で扶養・任意継続も比較します。条件・短い期限があるため早めに相談。低所得時は自己判断で納付を止めず免除等を確認します。');
}

function ToolBody({ id }: { id: PracticalId }) {
  const { language } = usePreferences();
  const t = (value: Localized) => value[language];
  const [salary, setSalary] = useState(emptySalary);
  const [attendance, setAttendance] = useState(emptyAttendance);
  const [status, setStatus] = useState<ToolResult | 'loaded' | ''>('');
  const [busy, setBusy] = useState(false);
  const [destination, setDestination] = useState('saved');
  const [role, setRole] = useState<keyof typeof situations>('student');
  const [coverage, setCoverage] = useState<keyof typeof coverages>('unknown');
  const [departure, setDeparture] = useState('');
  const [tasks, setTasks] = useState(() => taskTemplates[id].map(x => ({ ...x, selected: true, dueDate: '' })));
  const [custom, setCustom] = useState('');
  const [nextCustom, setNextCustom] = useState(() => Date.now());
  const result = salaryResult(salary), attendanceValue = attendanceResult(attendance);
  const currency = (n: number) => new Intl.NumberFormat(language === 'jp' ? 'ja-JP' : language === 'ru' ? 'ru-RU' : 'en-US', { style: 'currency', currency: 'JPY', maximumFractionDigits: 0 }).format(n);
  const selected = tasks.filter(task => task.selected);
  const until = daysBetween(localDay(), departure);
  async function run(action: () => Promise<ToolResult>, target = 'saved') {
    if (busy) return;
    setBusy(true); setStatus(''); setDestination(target);
    try { setStatus(await action()); } finally { setBusy(false); }
  }
  async function load(kind: 'salary' | 'attendance') {
    if (busy) return;
    setBusy(true); setStatus(''); setDestination(kind === 'salary' ? 'budget' : 'saved');
    try {
      const response = await loadSnapshot(kind); setStatus(response.status);
      if (response.status === 'loaded' && response.values) {
        if (kind === 'salary') setSalary(response.values as SalaryValues); else setAttendance(response.values as AttendanceValues);
      }
    } finally { setBusy(false); }
  }
  const snapshotButtons = (kind: 'salary' | 'attendance', valid: boolean, note: string) => <div className="guide-tool-actions">
    <button type="button" className="btn btn-primary" disabled={busy || !valid} onClick={() => { void run(() => saveSnapshot(kind, kind === 'salary' ? salary : attendance, t(kind === 'salary' ? l('Мой сценарий зарплаты', 'My salary scenario', '給与の計算シナリオ') : l('Моя посещаемость — снимок', 'My attendance snapshot', '出席率の記録')), note), kind === 'salary' ? 'budget' : 'saved'); }}>{busy ? t(copy.busy) : t(copy.save)}</button>
    <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => { void load(kind); }}>{t(copy.load)}</button>
  </div>;
  return <section className="guide-tool" aria-labelledby="guide-section-tool">
    <h2 id="guide-section-tool" tabIndex={-1}>{t(copy.title)}</h2><p className="guide-meta">{t(copy.privacy)}</p>
    {id === 'salary' && <>
      <p>{t(copy.salaryNote)}</p>
      <div className="guide-tool-fields">{salaryKeys.map(key => <label key={key}>{t(salaryLabels[key])}<input type="number" inputMode="numeric" min="0" max="100000000" step="1" value={salary[key]} disabled={busy} onChange={e => { setSalary({ ...salary, [key]: e.target.value }); setStatus(''); }} /></label>)}</div>
      <div className="guide-tool-actions"><button type="button" className="btn btn-secondary" disabled={busy} onClick={() => { setSalary({ ...sampleSalary }); setStatus(''); }}>{t(copy.example)}</button><button type="button" className="btn btn-secondary" disabled={busy} onClick={() => { setSalary(emptySalary()); setStatus(''); }}>{t(copy.reset)}</button></div>
      <div className="guide-tool-result" aria-live="polite">{result ? <dl><div><dt>{t(copy.net)}</dt><dd>{currency(result.net)}</dd></div><div><dt>{t(copy.remaining)}</dt><dd>{currency(result.remaining)}</dd></div></dl> : <p>{t(copy.salaryInvalid)}</p>}<p className="guide-meta">{t(copy.scenario)}</p></div>
      {snapshotButtons('salary', !!result, result ? `${t(copy.scenario)} ${t(copy.net)}: ${currency(result.net)}; ${t(copy.remaining)}: ${currency(result.remaining)}.` : '')}
    </>}
    {id === 'attendance' && <>
      <p>{t(copy.attendanceNote)}</p><div className="guide-tool-fields">{(Object.keys(attendanceLabels) as (keyof AttendanceValues)[]).map(key => <label key={key}>{t(attendanceLabels[key])}<input type="number" inputMode="decimal" min="0" step="any" max={key === 'target' ? 100 : 100000} value={attendance[key]} disabled={busy} onChange={e => { setAttendance({ ...attendance, [key]: e.target.value }); setStatus(''); }} /></label>)}</div>
      <div className="guide-tool-result" aria-live="polite">{attendanceValue ? <><strong>{t(copy.percentage)}: {attendanceValue.percentage.toFixed(1)}%</strong><progress max="100" value={attendanceValue.percentage} aria-label={t(copy.percentage)} /><p>{t(attendanceValue.belowTarget ? copy.below : copy.above)}</p></> : <p>{t(copy.attendanceInvalid)}</p>}</div>
      {snapshotButtons('attendance', !!attendanceValue, attendanceValue ? `${t(copy.percentage)}: ${attendanceValue.percentage.toFixed(1)}%. ${t(attendanceValue.belowTarget ? copy.below : copy.above)}` : '')}
    </>}
    {id === 'insurance-pension' && <><p>{t(copy.insuranceNote)}</p><div className="guide-tool-fields"><label>{t(copy.situation)}<select value={role} onChange={e => setRole(e.target.value as keyof typeof situations)}>{Object.entries(situations).map(([key, label]) => <option key={key} value={key}>{t(label)}</option>)}</select></label><label>{t(copy.coverage)}<select value={coverage} onChange={e => setCoverage(e.target.value as keyof typeof coverages)}>{Object.entries(coverages).map(([key, label]) => <option key={key} value={key}>{t(label)}</option>)}</select></label></div><div className="guide-tool-result" aria-live="polite"><p>{t(insuranceDirection(role, coverage))}</p></div></>}
    {id === 'leaving-japan' && <><label className="guide-tool-date">{t(copy.departure)}<input type="date" min="2000-01-01" max="2100-12-31" value={departure} onChange={e => setDeparture(e.target.value)} /></label>{until !== null && <p className="guide-tool-countdown" aria-live="polite">{until >= 0 ? `${t(copy.until)}: ${until}` : t(copy.past)}</p>}<p className="guide-meta">{t(copy.planning)}</p><button type="button" className="btn btn-secondary" disabled={busy || !validDate(departure)} onClick={() => setTasks(tasks.map(task => ({ ...task, dueDate: task.offset === undefined ? task.dueDate : shiftDate(departure, task.offset) })))}>{t(copy.makePlan)}</button></>}
    <h3>{t(copy.taskTitle)}</h3><p className="guide-meta">{t(copy.taskNote)}</p>
    <div className="guide-tool-tasks">{tasks.map(task => <div className="guide-tool-task" key={task.key}><label className="guide-tool-check"><input type="checkbox" checked={task.selected} disabled={busy} onChange={e => setTasks(tasks.map(x => x.key === task.key ? { ...x, selected: e.target.checked } : x))} /><span>{t(task.title)}</span></label><label>{t(copy.date)}<input type="date" min="2000-01-01" max="2100-12-31" value={task.dueDate} disabled={busy || !task.selected} aria-label={`${t(copy.date)}: ${t(task.title)}`} onChange={e => setTasks(tasks.map(x => x.key === task.key ? { ...x, dueDate: e.target.value } : x))} /></label>{task.key.startsWith('custom-') && <button type="button" disabled={busy} onClick={() => setTasks(tasks.filter(x => x.key !== task.key))}>{t(copy.remove)}</button>}</div>)}</div>
    {tasks.length < 12 && <div className="guide-tool-custom"><label>{t(copy.custom)}<input type="text" maxLength={180} value={custom} disabled={busy} onChange={e => setCustom(e.target.value)} /></label><button type="button" className="btn btn-secondary" disabled={busy || !custom.trim()} onClick={() => { setTasks([...tasks, { key: `custom-${nextCustom}`, title: l(custom.trim(), custom.trim(), custom.trim()), selected: true, dueDate: '' }]); setCustom(''); setNextCustom(nextCustom + 1); }}>{t(copy.addRow)}</button></div>}
    <button type="button" className="btn btn-primary" disabled={busy || !selected.length || selected.some(task => task.dueDate && !validDate(task.dueDate))} onClick={() => { void run(() => saveTasks(id, selected.map(task => ({ key: task.key, title: t(task.title), dueDate: task.dueDate }))), 'tasks'); }}>{t(copy.addTasks)}</button>
    <div role="status" aria-live="polite" className="guide-tool-status">{status && <p>{t(copy[status])} <a href={`account.html#${destination}`}>{t(copy.account)} →</a></p>}</div>
  </section>;
}
export function PracticalTools({ id }: { id: string }) { return isPracticalId(id) ? <ToolBody key={id} id={id} /> : null; }
export const practicalToolLabel = copy.title;
