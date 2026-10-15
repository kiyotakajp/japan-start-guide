import type { Localized } from './content';
import { l, type ReferenceSource } from './reference-model';
import { visaSources } from './visa-model';

export const urgentSources = {
  medical: { title: 'JNTO · Medical help / emergency numbers', url: 'https://www.jnto.go.jp/emergency/eng/mi_guide.html' },
  missions: { title: 'MOFA · Foreign missions in Japan', url: 'https://www.mofa.go.jp/about/emb_cons/protocol/index.html' },
  lost: { title: 'ISA · Lost residence card checklist', url: 'https://www.moj.go.jp/isa/content/001434939.pdf' },
  info: { title: 'ISA · Information centres', url: 'https://www.moj.go.jp/isa/consultation/center/index.html' },
  labour: { title: 'MHLW · Foreign workers consultation', url: 'https://www.check-roudou.mhlw.go.jp/foreign_workers/' },
};
export interface UrgentCase {
  id: string; title: Localized; first: Localized; steps: Localized[]; bring: Localized;
  contact: Localized; phone?: string; phrase: string; reading: string; meaning: Localized;
  sources: ReferenceSource[]; related: string;
}
export const urgentCases: UrgentCase[] = [
  {
    id: 'medical', title: l('Нужна медицинская помощь', 'Need medical help', '病気・けが'),
    first: l('При тяжёлом состоянии, серьёзной травме или угрозе жизни звони 119. Не откладывай звонок ради страховки или документов.', 'For serious illness, injury or danger to life, call 119. Do not delay for insurance or documents.', '重い症状・大けが・生命の危険は119へ。保険や書類のために通報を遅らせないでください。'),
    steps: [l('Назови адрес или ближайший ориентир и объясни, что произошло. Попроси человека рядом помочь с разговором, если нужно.', 'Give your location or a nearby landmark and explain what happened. Ask someone nearby to help communicate if needed.', '住所・目印と状況を伝え、必要なら近くの人に通話を手伝ってもらいます。'), l('Если срочности нет — найди клинику по языку и специальности через JNTO. Уточни приём и порядок оплаты, свяжись со своей страховой.', 'If not urgent, find a clinic by language and specialty through JNTO. Check appointments and payment; contact your insurer.', '緊急でなければJNTOで言語・診療科から医療機関を探し、受診・支払い方法と保険を確認。')],
    bring: l('Если доступны: удостоверение личности, подтверждение страховки, список лекарств и аллергий. Не задерживай экстренную помощь ради них.', 'If available: ID, insurance eligibility, medicines and allergies. Never delay emergency care to collect these.', '可能なら身分証・保険資格の証明・薬とアレルギー情報。救急対応を遅らせないこと。'),
    contact: l('119 — скорая / пожарные в Японии. JNTO: 050-3816-2787, круглосуточно, английский / китайский / корейский; не замена 119.', '119 — ambulance / fire in Japan. JNTO: 050-3816-2787, 24/7, English / Chinese / Korean; not a substitute for 119.', '119：日本の救急・消防。JNTO：050-3816-2787（24時間、英・中・韓）。119の代わりではありません。'), phone: '119',
    phrase: '救急車を呼んでください。', reading: 'きゅうきゅうしゃを よんでください。', meaning: l('Вызовите, пожалуйста, скорую.', 'Please call an ambulance.', '救急車を呼んでほしいとき。'), sources: [urgentSources.medical], related: 'insurance-pension',
  },
  {
    id: 'card', title: l('Потеряна карта резидента', 'Lost residence card', '在留カードをなくした'),
    first: l('Сообщи о потере в ближайший kōban / полицию и попроси номер заявления или подтверждение. Это не заменяет перевыпуск карты.', 'Report the loss to a nearby kōban / police and ask for a report reference or certificate. This does not replace card reissue.', '最寄りの交番・警察で遺失届を出し、受理番号や証明について確認。カード再交付は別手続です。'),
    steps: [l('Подай на перевыпуск в ISA в течение 14 дней с момента, когда узнал о потере. Если узнал за границей — правило отсчитывается от следующего въезда в Японию.', 'Apply to ISA for reissue within 14 days of discovering the loss; if discovered abroad, the rule runs from the next entry into Japan.', '紛失を知った日から14日以内に入管で再交付申請。国外で知った場合はその後最初の入国日からです。'), l('Скачай актуальное заявление по ссылке ISA, проверь фото и список приложений. Если срок пропущен, не откладывай обращение: потребуется объяснение.', 'Check the ISA form, photo and attachments. If late, contact ISA promptly; an explanation is required.', '入管の様式・写真・添付書類を確認。期限を過ぎたら速やかに相談し、理由を説明します。')],
    bring: l('Паспорт, заявление, фото по правилам процедуры и подтверждение обстоятельств потери. Полный список — в официальном перечне ISA.', 'Passport, application, compliant photo and evidence of the loss. Use ISA’s official checklist for the full requirements.', '旅券・申請書・規格に合う写真・紛失を示す資料。詳細は入管の公式一覧へ。'),
    contact: l('ISA: 0570-013904 — консультации по пребыванию; часы и языки уточняй на странице центра. Это не экстренная линия.', 'ISA: 0570-013904 — residence enquiries; check hours and languages on its page. Not an emergency line.', '入管：0570-013904。在留相談の時間・言語は公式案内で確認。緊急通報先ではありません。'), phone: '0570013904',
    phrase: '在留カードをなくしました。遺失届を出したいです。', reading: 'ざいりゅうカードを なくしました。いしつとどけを だしたいです。', meaning: l('Я потерял карту резидента. Хочу заявить о потере.', 'I lost my residence card and would like to report it.', '警察に遺失届を出すとき。'), sources: [urgentSources.lost, urgentSources.info, visaSources.lostCard], related: 'visa-resident-rules',
  },
  {
    id: 'passport', title: l('Потерян паспорт', 'Lost passport', '旅券をなくした'),
    first: l('Сообщи в полицию и свяжись с консульством своей страны. Только оно определяет выдачу нового паспорта или документа для возвращения.', 'Report to police and contact your country’s consulate. It decides on a replacement passport or return document.', '警察に届け出、自国の在外公館へ連絡。旅券再発行や帰国用書類は自国公館が案内します。'),
    steps: [l('Запиши место, время и обстоятельства потери. Уточни у консульства запись, фото, подтверждение личности и сборы.', 'Record where, when and how it was lost. Ask the consulate about appointments, photos, identity evidence and fees.', '紛失場所・日時・状況を整理し、予約・写真・本人確認・手数料を公館に確認。'), l('Перед поездкой согласуй документы с авиакомпанией и ISA. Снимок паспорта не является проездным документом.', 'Before travel, confirm documents with the airline and ISA. A passport photo is not a travel document.', '出発前に航空会社・入管へ必要書類を確認。旅券の画像だけでは渡航できません。')],
    bring: l('Номер полицейского заявления, доступная копия паспорта / другое удостоверение, карта резидента при наличии. Итоговый пакет задаёт консульство.', 'Police reference, available passport copy / other ID, and residence card if held. The consulate sets the final list.', '届出番号、旅券の写し・他の身分証、所持していれば在留カード。必要物は公館が指定。'),
    contact: l('Найди своё консульство в официальном каталоге MOFA. 110 — только при преступлении, опасности или иной полицейской экстренной ситуации.', 'Find your consulate in MOFA’s official directory. Use 110 for crime, danger or other police emergencies.', 'MOFAの公式一覧で自国公館を確認。犯罪・危険などの警察緊急通報は110。'),
    phrase: 'パスポートをなくしました。遺失届を出したいです。', reading: 'パスポートを なくしました。いしつとどけを だしたいです。', meaning: l('Я потерял паспорт. Хочу заявить о потере.', 'I lost my passport and would like to report it.', '旅券の紛失を警察に伝えるとき。'), sources: [urgentSources.missions, urgentSources.medical], related: 'visa-resident-rules',
  },
  {
    id: 'school', title: l('Проблема со школой', 'Problem with your school', '学校で困った'),
    first: l('Зафиксируй, что произошло, и попроси письменный ответ у студенческого отдела: оплата, отчисление, посещаемость и возврат денег — разные вопросы.', 'Record what happened and request a written response from student support: fees, dismissal, attendance and refunds are different issues.', '状況を記録し学生窓口に書面回答を依頼。学費・退学・出席・返金は別の問題です。'),
    steps: [l('Сохрани договор, правила школы, квитанции и переписку. Попроси указать конкретный пункт правил и следующий шаг; не подписывай непонятный документ.', 'Keep the contract, school rules, receipts and messages. Ask which rule applies and what happens next; do not sign documents you do not understand.', '契約・学則・領収書・連絡を保存。根拠の規定と次の手順を質問し、理解できない書類に署名しないでください。'), l('Если учёба прекращается или меняешь школу, отдельно выясни в ISA последствия для статуса и обязанность уведомления. Решение школы не заменяет иммиграционную процедуру.', 'If studies end or you change schools, ask ISA separately about status and notification duties. School decisions do not replace immigration procedures.', '退学・転校の場合、在留資格への影響と届出義務は入管に別途確認。学校の手続だけでは入管手続は終わりません。')],
    bring: l('Договор, квитанции, хронология событий, ответ школы, сведения о посещаемости и срок пребывания. Не публикуй эти документы в открытом доступе.', 'Contract, receipts, timeline, school response, attendance and residence expiry. Do not post these documents publicly.', '契約・領収書・経緯・学校の回答・出席情報・在留期限。個人書類は公開しないでください。'),
    contact: l('Студенческий отдел — по условиям обучения; ISA 0570-013904 — по пребыванию и уведомлениям.', 'Student office for study arrangements; ISA 0570-013904 for residence and notifications.', '学習・契約は学生窓口、在留・届出は入管0570-013904へ。'), phone: '0570013904',
    phrase: 'この決定の理由と、次の手続きを書面で教えてください。', reading: 'この けっていの りゆうと、つぎの てつづきを しょめんで おしえてください。', meaning: l('Пожалуйста, объясните письменно причину решения и дальнейшие действия.', 'Please explain the reason and next steps in writing.', '理由と次の手順を書面で確認するとき。'), sources: [urgentSources.info, visaSources.notifications], related: 'attendance',
  },
  {
    id: 'employer', title: l('Не платят или нарушают условия работы', 'Unpaid wages or work problems', '未払い・労働条件の問題'),
    first: l('Сохрани договор, расчётные листки, табель и переписку. Запиши даты, часы и невыплаченные суммы — отдельно от эмоций и предположений.', 'Keep the contract, payslips, time records and messages. Record dates, hours and unpaid amounts separately from assumptions.', '契約書・給与明細・勤怠・連絡を保存。日付・時間・未払額を推測と分けて記録します。'),
    steps: [l('Попроси работодателя письменно пояснить расхождение. Если нужна помощь — обратись в консультацию MHLW; при непосредственной угрозе безопасности звони 110.', 'Request a written explanation from the employer. Contact MHLW for advice; call 110 for an immediate safety threat.', '勤務先に書面で説明を求め、必要なら厚労省の相談窓口へ。身の危険など緊急時は110。'), l('Трудовой спор и право продолжать работу по статусу — разные вопросы. Перед сменой деятельности или увольнением уточни иммиграционные последствия в ISA.', 'A labour dispute and status-based work permission are separate issues. Ask ISA about residence implications before changing activities or leaving.', '労働問題と在留資格上の就労許可は別です。活動変更・退職に関する在留上の扱いは入管へ確認。')],
    bring: l('Условия найма, учёт смен, расчётные листки и твой расчёт разницы. Передавай персональные документы только проверенному официальному адресату.', 'Employment terms, shifts, payslips and your calculation of the discrepancy. Share personal records only with a verified official recipient.', '雇用条件・シフト・給与明細・差額の計算。個人資料は確認済みの正式窓口にのみ渡してください。'),
    contact: l('MHLW, английский: 0120-531-401, бесплатно в Японии. Будни 17–22, выходные / праздники 9–21 JST; исключения и другие языки — на официальной странице.', 'MHLW English: 0120-531-401, free in Japan. Weekdays 17–22, weekends / holidays 9–21 JST; check exceptions and other languages on the official page.', '英語：0120-531-401、国内無料。平日17〜22時、土日祝9〜21時。休止日・他言語は公式案内へ。'), phone: '0120531401',
    phrase: '給料が支払われていません。相談したいです。', reading: 'きゅうりょうが しはらわれていません。そうだんしたいです。', meaning: l('Мне не выплатили зарплату. Хочу проконсультироваться.', 'My wages have not been paid. I would like advice.', '賃金の未払いについて相談するとき。'), sources: [urgentSources.labour, urgentSources.info], related: 'job-offer',
  },
];
