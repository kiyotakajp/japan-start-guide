import { useState } from 'react';
import { usePreferences } from '../lib/i18n';
import { l } from './reference-model';
import { DocumentFields } from './DocumentFields';
import { PrintButton, SourceLinks } from './PlanningShared';
import { pensionForms, pensionFollowup, pensionSources } from './pension-help';

export function PensionHelp() {
  const { language } = usePreferences();
  const [kind, setKind] = useState<keyof typeof pensionForms>('student');
  const form = pensionForms[kind];
  return <div className="pension-help">
    <section className="planning-panel pension-overview" aria-labelledby="pension-purpose">
      <p className="guide-kicker">{l('Сначала разберёмся', 'Start here', 'まず制度を知る')[language]}</p>
      <h2 id="pension-purpose">{l('Пенсия — не только на старость', 'Pension is not only for retirement', '年金は老後のためだけではありません')[language]}</h2>
      <p>{l('国民年金 покрывает старость, а при выполнении условий — инвалидность и потерю кормильца. Это не медицинская страховка. Как правило, жители Японии от 20 до 59 лет включительно участвуют независимо от гражданства. Категория страхования и отдельные исключения, например по международному соглашению, проверяются индивидуально.', 'National Pension provides old-age benefits and, when conditions are met, disability and survivor benefits. It is not health insurance. In general, residents aged 20–59 are covered regardless of nationality; confirm your category and any exceptions, such as an applicable social-security agreement.', '国民年金は老齢に加え、要件を満たせば障害・遺族の給付もあります。医療保険とは別。原則、日本に住む20歳以上60歳未満は国籍を問わず対象で、区分や社会保障協定等の例外は個別確認。')[language]}</p>
      <div className="pension-basics">
        <article><h3>国民年金</h3><p>{l('Первой категории обычно приходят отдельные квитанции. Стандартный взнос: ¥17 920 в месяц за апрель 2026 — март 2027; не тариф на все будущие годы.', 'Category I usually receives separate payment slips. Standard contribution: ¥17,920/month for April 2026–March 2027, not a permanent rate.', '第1号は原則自分で納付。2026年4月～2027年3月の定額は月17,920円で、将来の年度も同額とは限りません。')[language]}</p></article>
        <article><h3>厚生年金</h3><p>{l('При подключении через работу взносы обычно удерживают из зарплаты. Эти бланки не отменяют удержания. Проверь включение и даты у работодателя, особенно если пришла ещё и квитанция 国民年金.', 'With employer coverage, contributions are usually withheld from pay. These forms do not cancel payroll deductions. Confirm enrollment dates with HR if a National Pension slip also arrives.', '職場で加入すると通常は給与から控除。この申請書で天引きは取り消せません。国民年金の納付書も届いたら加入日等を勤務先へ確認。')[language]}</p></article>
      </div>
      <div className="planning-warning"><strong>{l('Просто «отказаться» нельзя', 'There is no simple opt-out', '単に「払わない」はできません')[language]}</strong><p>{l('Если платить трудно, подают на освобождение или отсрочку. Одобрение меняет обязанность за конкретный период; игнорирование квитанций — нет. Ни статус студента, ни отсутствие заработка сами по себе не заменяют заявление.', 'If payment is difficult, apply for relief. Approval changes the obligation for a specified period; ignoring slips does not. Student status or no income is not a substitute for applying.', '支払が難しければ免除・猶予を申請。承認された期間が対象で、納付書を無視しても免除されません。学生・無収入でも申請が必要。')[language]}</p></div>
      <SourceLinks items={[pensionSources.basics, pensionSources.rate]}/>
    </section>

    <section className="planning-panel" aria-labelledby="pension-options">
      <h2 id="pension-options">{l('Освобождение и отсрочка — в чём разница', 'Exemption vs postponement', '免除と猶予の違い')[language]}</h2>
      <div className="pension-comparison">
        <article><span>01 / 免除</span><h3>{l('Полностью или частично', 'Full or partial exemption', '全額・一部免除')[language]}</h3><p>{l('Освобождают от всего взноса либо его части. При частичном освобождении оставшуюся сумму обязательно оплатить — иначе период станет неоплаченным. Для одобренного полного освобождения с апреля 2009 года учитывается половина пенсионной суммы за период.', 'All or part is waived. With partial exemption, pay the remaining amount or the period becomes unpaid. Approved full exemption from April 2009 counts as half the fully paid pension amount for that period.', '全額または一部を免除。一部免除は残額を納めないと未納扱い。2009年4月以降の全額免除期間は、全額納付時の2分の1が年金額に反映。')[language]}</p></article>
        <article><span>02 / 学生納付特例</span><h3>{l('Для подходящих студентов', 'For eligible students', '対象となる学生')[language]}</h3><p>{l('Платёж откладывают. Период засчитывают для права на пенсию, но без последующей доплаты он не увеличивает сумму пенсии по старости.', 'Payment is postponed. The period counts toward entitlement, but does not increase the old-age amount unless paid later.', '納付を猶予。受給資格期間には算入されますが、追納しないと老齢年金額には反映されません。')[language]}</p></article>
        <article><span>03 / 納付猶予</span><h3>{l('Не-студентам младше 50', 'Non-students under 50', '50歳未満の学生以外')[language]}</h3><p>{l('После одобрения платить за период пока не нужно. Как и у студентов, без доплаты период не увеличивает сумму пенсии по старости. Это не то же самое, что полное освобождение.', 'Once approved, payment is postponed. As with student relief, the period does not increase the old-age amount without later payment. This differs from full exemption.', '承認期間は納付を猶予。学生特例と同様、追納しないと老齢年金額には反映されず、全額免除とは異なります。')[language]}</p></article>
      </div>
      <SourceLinks items={[pensionSources.exemption, pensionSources.student, pensionSources.city]}/>
    </section>

    <section className="planning-panel pension-application" aria-labelledby="pension-form-heading">
      <p className="guide-kicker">{l('Бланк + образец + пояснения', 'Form + example + field guide', '様式・記入例・各欄の説明')[language]}</p>
      <h2 id="pension-form-heading">{l('Выбери, какое заявление разбираем', 'Choose an application to understand', '説明する申請書を選ぶ')[language]}</h2>
      <div className="pension-switch no-print" role="group" aria-label={l('Тип заявления', 'Application type', '申請の種類')[language]}>
        {(Object.keys(pensionForms) as (keyof typeof pensionForms)[]).map(id => <button type="button" key={id} aria-label={`${pensionForms[id].title[language]} — ${pensionForms[id].japanese}`} aria-pressed={kind === id} aria-controls="pension-form-content" onClick={() => setKind(id)}><strong>{pensionForms[id].title[language]}</strong><span lang="ja">{pensionForms[id].japanese}</span></button>)}
      </div>
      <div id="pension-form-content">
        <h3 lang="ja">{form.japanese}</h3>
        <p>{form.eligibility[language]}</p>
        {kind === 'student' && <SourceLinks items={[pensionSources.schools]}/>}
        <p className="pension-period">{form.period[language]}</p>
        <div className="pension-form-layout">
          <div className="pension-specimen">
            <figure>
              <a href={`${form.pdf}#page=2`} target="_blank" rel="noopener noreferrer"><img src={form.image} alt={l(`Официальный заполненный образец ${form.japanese}; пояснения к полям рядом`, `Official completed example: ${form.japanese}; field explanations follow`, `${form.japanese}の公式記入例。各欄の説明を併記。`)[language]} width={form.width} height={form.height} loading="lazy" decoding="async"/></a>
              <figcaption>{l('Пример заполнения Japan Pension Service. Красные данные вымышленные — не переноси их в своё заявление.', 'Japan Pension Service completed example. Red entries are sample data, not yours to copy.', '日本年金機構の記入例。赤字は見本なので、自分の申請に転記しません。')[language]}</figcaption>
            </figure>
            <div className="pension-downloads no-print">
              <a className="btn btn-primary" href={`${form.pdf}#page=3`} target="_blank" rel="noopener noreferrer">{l('Пустой бланк · PDF, стр. 3', 'Blank form · PDF, page 3', '提出用様式 · PDF 3ページ')[language]} ↗</a>
              <a className="btn btn-secondary" href={`${form.pdf}#page=2`} target="_blank" rel="noopener noreferrer">{l('Заполненный образец · стр. 2', 'Completed example · page 2', '記入例 · 2ページ')[language]} ↗</a>
            </div>
            <p className="planning-note">{l('Обе ссылки открывают один официальный комплект. Если браузер не перешёл к нужной странице, выбери её вручную. Инструкции — стр. 1 и 5, твоя копия — стр. 4. Последнюю версию всегда проверяй на странице источника.', 'Both links open the same official pack. Select the page manually if your browser ignores the page link. Instructions: pages 1 and 5; your copy: page 4. Check the source page for the latest version.', '両リンクは同じ公式PDFです。指定ページが開かなければ手動で移動。注意事項は1・5ページ、本人控は4ページ。最新版は出典ページで確認。')[language]}</p>
            <SourceLinks items={[form.page]}/>
            <h3>{l('Что подготовить', 'What to prepare', '用意するもの')[language]}</h3>
            <ul>{form.prepare.map((item, i) => <li key={i}>{item[language]}</li>)}</ul>
          </div>
          <div className="pension-fields">
            <h3>{l('Что писать в каждом блоке', 'What to enter in each section', '各欄に記入する内容')[language]}</h3>
            <p className="planning-note">{l('Обведённые номера ①–⑭ соответствуют официальному бланку. Подсказки не заполняют и не отправляют заявление за тебя. Номера и документы сюда загружать не нужно.', 'Circled numbers ①–⑭ match the official form. This guide does not fill in or submit an application. No personal numbers or document uploads are needed here.', '①～⑭は公式様式の番号です。このガイドは申請の記入・送信を代行しません。個人番号・書類のアップロードは不要。')[language]}</p>
            <DocumentFields fields={form.fields}/>
          </div>
        </div>
      </div>
    </section>

    <section className="planning-panel" aria-labelledby="pension-submit">
      <h2 id="pension-submit">{l('Где подать и что сказать', 'Where to submit and what to say', '提出先と相談の言い方')[language]}</h2>
      <ol className="pension-submit-steps">
        <li>{l('Лично: отдел 国民年金 в мэрии/районной администрации по месту регистрации или ближайший 年金事務所. Не отправляй документы в Йокогаму только потому, что её сайт приведён как пример.', 'In person: your registered municipality’s 国民年金 desk or a nearby pension office. Yokohama is a source example, not the destination for everyone.', '住民登録先の役所の国民年金担当窓口、または近くの年金事務所へ。横浜市は参考例で、全員の提出先ではありません。')[language]}</li>
        <li>{l('Почтой: проверь адрес отдела и список приложений. Для студенческого заявления приложи доказательство учёбы; личный экземпляр сохрани. Онлайн: начни с официальной инструкции MyNaPortal и проверь нужные средства идентификации.', 'By post: confirm the receiving address and attachments. Include student-status evidence where applicable and retain your copy. Online: start with the official MyNaPortal instructions and required identity setup.', '郵送は担当住所・添付書類を確認。学生なら在学証明等を添え、控えを保管。電子申請は公式マイナポータル案内で本人確認の準備を確認。')[language]}</li>
        <li>{l('学校 может подать студенческое заявление только при наличии полномочий. Создание PDF через ねんきんネット само по себе не означает подачу: его нужно подать отдельно, в отличие от завершённой электронной заявки.', 'A school can submit for you only if authorised. Creating a PDF in Nenkin Net is not submission: it still needs delivery, unlike a completed electronic application.', '学校の代行は指定を受けている場合のみ。ねんきんネットでPDFを作成しただけでは提出にならず、電子申請とは別です。')[language]}</li>
      </ol>
      <div className="pension-phrase"><p lang="ja">国民年金の保険料を払うのが難しいです。免除か猶予を申請できますか。</p><p lang="ja">こくみんねんきんの ほけんりょうを はらうのが むずかしいです。めんじょか ゆうよを しんせいできますか。</p><p>{l('Мне трудно платить взносы в национальную пенсионную систему. Можно подать на освобождение или отсрочку?', 'I am having difficulty paying National Pension contributions. Can I apply for exemption or postponement?', '支払いが難しいことを伝え、免除・猶予の申請可否を相談する表現です。')[language]}</p></div>
      <SourceLinks items={[pensionSources.cityDesk, pensionSources.electronic, form.page]}/>
    </section>
    <section className="planning-panel" aria-labelledby="pension-after">
      <h2 id="pension-after">{l('После заявления: не потеряй следующий шаг', 'After applying: what comes next', '申請後の確認事項')[language]}</h2>
      <div className="pension-followup">{pensionFollowup.map((item, i) => <article key={i}><h3>{item.title[language]}</h3><p>{item.text[language]}</p></article>)}</div>
      <p className="planning-note">{l('Освобождение, медицинская страховка и возврат части пенсионных взносов после окончательного выезда — разные процедуры. Это информационная памятка; основания, документы и решение подтверждай у пенсионной службы.', 'Relief, health insurance and a possible pension withdrawal after leaving Japan are separate procedures. This is an informational guide; confirm eligibility, evidence and the decision with the pension service.', '免除・医療保険・出国後の脱退一時金は別の手続きです。情報ガイドであり、対象可否・必要資料・決定は年金窓口へ確認。')[language]}</p>
      <SourceLinks items={[pensionSources.periods, pensionSources.repay, pensionSources.exemption, pensionSources.student]}/>
      <div className="planning-actions"><PrintButton/><a className="btn btn-secondary" href="#japanese-letters">{l('Разобрать письмо о взносах', 'Understand a contribution notice', '保険料の通知を確認')[language]} →</a><a href="#insurance-pension">{l('Страховка и пенсия: общий гид', 'Insurance & pension overview', '保険・年金の基本ガイド')[language]} →</a></div>
    </section>
  </div>;
}
