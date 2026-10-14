import { l, same } from './reference-model';
import { fact, row, visaSources as s, type VisaEntry } from './visa-model';

const activity = l('Только разрешённая деятельность', 'Authorised activities only', '許可された活動のみ');
const unrestricted = l('Без ограничения вида работы', 'No occupation restriction', '就労活動の制限なし');
const noWork = l('Не даёт права на обычную работу', 'No ordinary employment entitlement', '通常の就労は不可');

export const visaBasics: VisaEntry = {
  id: 'visa-basics', topic: 'documents',
  title: l('Какая виза нужна: карта всех статусов', 'Which visa? A map of residence statuses', 'どのビザ？ 在留資格の全体像'),
  summary: l('Сначала цель пребывания, затем подходящий статус и процедура. Здесь — различия между визой, COE и картой резидента, обзор 29 статусов и понятная отправная точка.', 'Start with your actual purpose, then choose the status and procedure. Compare a visa, COE and residence card, explore 29 statuses and find your starting point.', 'まず実際の目的を整理し、在留資格と手続きを選びます。ビザ・COE・在留カードの違いと29の在留資格を一覧で確認できます。'),
  topics: l('29 статусов · Виза и COE · Право на работу · Выбор пути', '29 statuses · Visa & COE · Work rights · Starting point', '29の資格・ビザとCOE・就労範囲・選び方'),
  facts: [fact(same('29'), l('статусов в официальном перечне', 'statuses in the official list', '公式一覧の在留資格')), fact(l('Цель → статус', 'Purpose → status', '目的 → 資格'), l('а не название вакансии', 'not simply a job title', '求人の名称だけで決めない')), fact(l('Не гарантия', 'Not a guarantee', '許可の保証ではない'), l('даже если COE уже выдан', 'even after COE issuance', 'COEが交付されても'))],
  sections: [
    { id: 'three-documents', title: l('Виза, COE и статус — разные вещи', 'Visa, COE and status are different', 'ビザ・COE・在留資格の違い'), sources: [s.faq, s.student], rows: [
      row(same('COE · 在留資格認定証明書'), l('Предварительное подтверждение соответствия определённым условиям въезда. Обычно оформляется через принимающую сторону в Японии; само по себе не разрешает въезд и не заменяет визу.', 'Preliminary certification of specified landing conditions, usually arranged with a host in Japan. It is neither a visa nor permission to enter.', '上陸条件の一部への適合を事前に証明する書類です。通常は日本側の受入先と準備しますが、ビザや入国許可の代わりにはなりません。')),
      row(l('Виза · 査証', 'Visa · 査証', '査証'), l('Оформляется за пределами Японии перед поездкой, если требуется. Её срок действия для въезда не равен разрешённой продолжительности проживания.', 'Issued outside Japan before travel when required. Its entry validity is not the duration you may live in Japan.', '必要な場合、渡航前に国外で取得します。ビザの有効期間と、日本で滞在できる期間は異なります。')),
      row(l('Статус и карта · 在留資格 / 在留カード', 'Status and card · 在留資格 / 在留カード', '在留資格と在留カード'), l('При въезде определяются разрешённая деятельность и срок пребывания. Карта резидента подтверждает сведения средне- и долгосрочного резидента; туристу её обычно не выдают.', 'Landing permission determines authorised activities and period of stay. A residence card records mid- to long-term resident details; ordinary tourists do not receive one.', '上陸許可で活動と在留期間が決まります。在留カードは中長期在留者の情報を示し、通常の観光客には交付されません。')),
    ] },
    { id: 'status-directory', title: l('Все статусы: чем можно заниматься', 'Status directory: permitted purpose', '在留資格一覧と活動の目安'), lead: l('Это навигация, а не проверка права на получение. Подвиды HSP, SSW и стажировок не считаются отдельными строками; конкретные обязанности и условия всегда проверяются отдельно.', 'This is a directory, not an eligibility assessment. HSP, SSW and internship subtypes are grouped; each case still needs its own requirements check.', '資格選びのための一覧で、取得可否の判定ではありません。高度専門職・特定技能・技能実習の区分はまとめており、具体的条件は別途確認します。'), sources: [s.statuses, s.overview], table: {
      headers: [l('Статус', 'Status', '在留資格'), l('Для чего', 'Purpose', '主な活動'), l('Работа', 'Work', '就労')], rows: [
        [same('外交'), l('Дипломатическая служба', 'Diplomatic service', '外交活動'), activity],
        [same('公用'), l('Официальные государственные задачи', 'Official government duties', '公務'), activity],
        [same('教授'), l('Преподавание и исследования в вузе', 'University teaching and research', '大学での教育・研究'), activity],
        [same('芸術'), l('Профессиональная творческая деятельность', 'Professional artistic activity', '収入を伴う芸術活動'), activity],
        [same('宗教'), l('Религиозная деятельность по направлению', 'Assigned religious activity', '派遣された宗教活動'), activity],
        [same('報道'), l('Работа иностранного СМИ', 'Foreign media reporting', '外国報道機関の取材'), activity],
        [same('高度専門職'), l('Высококвалифицированная деятельность', 'Highly skilled professional work', '高度専門的な活動'), activity],
        [same('経営・管理'), l('Управление бизнесом', 'Business management', '事業の経営・管理'), activity],
        [same('法律・会計業務'), l('Юридическая и бухгалтерская практика', 'Legal and accounting practice', '法律・会計の専門業務'), activity],
        [same('医療'), l('Медицинская практика с квалификацией', 'Licensed medical practice', '資格を要する医療'), activity],
        [same('研究'), l('Исследования по договору', 'Contracted research', '契約に基づく研究'), activity],
        [same('教育'), l('Преподавание в школах', 'School teaching', '学校での教育'), activity],
        [same('技術・人文知識・国際業務'), l('Инженерия, офисные и международные функции', 'Engineering, humanities and international services', '技術・人文知識・国際業務'), activity],
        [same('企業内転勤'), l('Перевод в подразделение компании', 'Intra-company transfer', '企業内での転勤'), activity],
        [same('介護'), l('Квалифицированный уход', 'Certified nursing care', '介護福祉士の業務'), activity],
        [same('興行'), l('Выступления, съёмки, профессиональный спорт', 'Entertainment and professional sport', '演劇・演奏・スポーツ等'), activity],
        [same('技能'), l('Специальные профессиональные навыки', 'Skilled trades', '熟練技能の業務'), activity],
        [same('特定技能'), l('Работа в установленных отраслях', 'Specified industrial fields', '特定産業分野の業務'), activity],
        [same('技能実習'), l('Техническая стажировка по плану', 'Planned technical intern training', '計画に基づく技能実習'), activity],
        [same('文化活動'), l('Неоплачиваемая культурная или научная деятельность', 'Unpaid cultural or academic activity', '収入を伴わない文化・学術活動'), noWork],
        [same('短期滞在'), l('Туризм, гости, краткие деловые встречи', 'Tourism, visits and short business meetings', '観光・訪問・短期商用'), noWork],
        [same('留学'), l('Учёба', 'Education', '教育を受ける活動'), noWork],
        [same('研修'), l('Обучение в принимающей организации', 'Training at a host organisation', '受入機関での研修'), noWork],
        [same('家族滞在'), l('Содержание супруга и детей резидента', 'Dependent spouse and children', '扶養される配偶者・子'), noWork],
        [same('特定活動'), l('Индивидуально указанная программа', 'Individually designated programme', '個別に指定された活動'), activity],
        [same('永住者'), l('Постоянный резидент', 'Permanent resident', '永住者'), unrestricted],
        [same('日本人の配偶者等'), l('Супруг / определённые категории детей гражданина', 'Spouse / qualifying child of a Japanese national', '日本人の配偶者・該当する子'), unrestricted],
        [same('永住者の配偶者等'), l('Супруг / определённые категории детей постоянного резидента', 'Spouse / qualifying child of a permanent resident', '永住者等の配偶者・該当する子'), unrestricted],
        [same('定住者'), l('Признанные особые основания проживания', 'Recognised special residence grounds', '特別な事情による定住'), unrestricted],
      ],
    } },
    { id: 'choose-by-purpose', title: l('Как выбрать направление', 'Choose by your real purpose', '実際の目的から選ぶ'), sources: [s.overview, s.partTime], rows: [
      row(l('Учиться / приехать ненадолго', 'Study / short visit', '留学・短期訪問'), l('Продолжительная учёба и туристическая поездка — разные основания. Статус «студент» не включает свободную работу: подработка требует отдельного разрешения.', 'Long-term study and a tourist trip have different grounds. Student status does not include unrestricted work; part-time work requires permission.', '長期留学と観光では根拠が異なります。留学資格は自由な就労を認めるものではなく、アルバイトには許可が必要です。')),
      row(l('Работать / жить с семьёй', 'Work / join family', '就労・家族との生活'), l('Для работы важны реальные обязанности и квалификация. Для семьи — родство, статус принимающего человека и обеспечение, а не просто наличие родственника в Японии.', 'Work depends on actual duties and qualifications. Family routes depend on the relationship, sponsor’s status and support, not merely having a relative in Japan.', '仕事は実際の業務と資格、家族の場合は関係・扶養者の在留資格・生活費が重要です。日本に親族がいるだけでは決まりません。')),
    ] },
    { id: 'avoid-shortcuts', title: l('Что не работает автоматически', 'What is not automatic', '自動的には認められないこと'), sources: [s.faq, s.change], rows: [
      row(l('Оффер, квартира, накопления', 'Job offer, home, savings', '内定・住宅・貯金'), l('Ни оффер, ни покупка жилья, ни большая сумма на счёте сами по себе не создают статус. Нужны подходящее основание и решение по заявлению.', 'An offer, property purchase or bank balance does not create a residence status. A qualifying legal basis and approved application are needed.', '内定・不動産購入・多額の預金だけで在留資格は得られません。該当する根拠と申請の許可が必要です。')),
      row(l('Турист → работник', 'Visitor → worker', '観光から就労へ'), l('Нельзя планировать обычный переезд как гарантированную смену туристического статуса внутри страны. Для краткосрочного пребывания смена допускается при особых неизбежных обстоятельствах.', 'Do not plan a normal move on a guaranteed in-country conversion from visitor status. Changing Temporary Visitor status requires special unavoidable circumstances.', '短期滞在から国内で必ず変更できる前提で移住を計画しないでください。短期滞在の変更には、やむを得ない特別の事情が必要です。')),
    ] },
  ],
  checklist: [l('Запиши реальную цель и планируемую длительность пребывания.', 'Write down your actual purpose and intended duration.', '実際の目的と予定期間を書き出す。'), l('Отдельно проверь работу, возможность перевезти семью и требования принимающей стороны.', 'Check work rights, family eligibility and host requirements separately.', '就労範囲・家族帯同・受入先の条件を別々に確認する。'), l('Выбери процедуру: первый въезд, смена статуса или продление.', 'Choose initial entry, change of status or extension.', '新規入国・資格変更・期間更新のどれかを決める。')],
  detail: { title: l('Нужен ли COE туристу?', 'Does a tourist need a COE?', '観光にもCOEは必要？'), text: l('Для обычной краткосрочной поездки COE не оформляют. Пакет на краткосрочную визу и правила освобождения от неё определяются гражданством, целью и местом подачи.', 'An ordinary short visit does not use a COE. Short-stay visa documents and exemptions depend on nationality, purpose and application location.', '通常の短期滞在ではCOEを取得しません。短期ビザの必要書類や免除は国籍・目的・申請場所によって異なります。') },
  related: ['visa-documents', 'visa-study-travel', 'visa-work'],
};

export const visaStudy: VisaEntry = {
  id: 'visa-study-travel', topic: 'study', title: l('Учёба, туризм и культурные программы', 'Study, tourism & cultural programmes', '留学・観光・文化活動'),
  summary: l('Разбираем, когда нужен статус 留学, что разрешает короткая поездка и чем культурная деятельность отличается от оплачиваемой стажировки. Пакет документов зависит от цели, а не от названия курса.', 'When Student status is needed, what a short visit allows and how cultural activity differs from a paid internship. Documents follow the actual purpose, not the course’s marketing label.', '留学資格が必要な場合、短期滞在でできること、文化活動と有給インターンの違いを整理します。書類はコース名ではなく実際の目的で決まります。'),
  topics: l('Студент · Турист · Культура · Стажировка', 'Student · Visitor · Culture · Training', '留学・短期滞在・文化活動・研修'),
  facts: [fact(same('留学'), l('образование — основная цель', 'education is the main purpose', '教育が主な目的')), fact(l('До 90 дней', 'Up to 90 days', '最長90日'), l('обычный краткосрочный визит; срок назначается', 'ordinary short visit; granted period varies', '通常の短期滞在。許可期間は個別')), fact(l('Без найма', 'No employment', '就労目的ではない'), l('обычная туристическая поездка', 'ordinary tourist visit', '通常の観光滞在'))],
  sections: [
    { id: 'student-route', title: l('Студент: от школы до въезда', 'Student: from school to entry', '留学：学校選びから入国まで'), sources: [s.student, s.coe], rows: [
      row(l('Основание', 'Grounds', '前提'), l('Нужна принимающая образовательная организация и обучение, соответствующее статусу. Зачисление, финансовое обеспечение и история образования подтверждаются документами; оплаченный курс сам по себе не гарантирует COE.', 'You need a host educational institution and qualifying study. Admission, funding and educational history need evidence; paying for a course alone does not guarantee a COE.', '受入教育機関と資格に該当する教育が必要です。入学・経費支弁・学歴を資料で示します。学費を払っただけではCOEは保証されません。')),
      row(l('Последовательность', 'Sequence', '順序'), l('Школа проверяет документы → подача на COE → получение COE → заявление на визу по месту проживания → проверка при въезде. Сроки набора школы и рассмотрения — разные сроки.', 'School document review → COE application → COE issuance → visa application in your place of residence → entry examination. School intake deadlines and immigration processing are different timelines.', '学校の書類確認→COE申請・交付→居住地でビザ申請→入国審査。学校の募集締切と審査期間は別です。')),
      row(l('После въезда', 'After entry', '入国後'), l('Следи за посещаемостью, фактической учёбой и датой окончания пребывания. Статус выдаётся на индивидуальный срок в пределах 4 лет 3 месяцев, а не автоматически на максимальный период.', 'Maintain actual study and attendance, and track your expiry date. The period is individually granted, up to 4 years 3 months, not automatically the maximum.', '実際の学習・出席状況と在留期限を管理します。在留期間は4年3か月以内で個別に決まり、最長期間が必ず付与されるわけではありません。')),
    ] },
    { id: 'short-visit', title: l('Туризм и короткие визиты', 'Tourism and short visits', '観光と短期訪問'), sources: [s.tourist, s.russiaFaq], rows: [
      row(l('Гражданам РФ', 'Russian citizens', 'ロシア国籍の方'), l('Обычно нужна заранее оформленная виза; действующее разрешение на повторный въезд — отдельная ситуация. В РФ ориентируйся на консульский округ и официальный канал приёма, а не на адрес любого посредника.', 'An advance visa is normally required; a valid re-entry permission is a different case. In Russia, use your consular jurisdiction and the officially designated submission channel.', '通常は事前のビザが必要です。有効な再入国許可がある場合は別です。ロシアでの申請は管轄と公式指定の受付窓口を確認します。')),
      row(l('Что готовить', 'What to prepare', '準備するもの'), l('Паспорт, анкеты и фотографии по местным правилам, программа пребывания, подтверждение расходов; для гостей или деловой поездки — документы о приглашении и цели. Брони и даты должны согласовываться между собой.', 'Prepare passport, locally required forms and photos, itinerary and funding evidence; visits and business travel need purpose/invitation documents. Bookings and dates should agree.', '旅券・管轄指定の申請書と写真・滞在予定・経費資料を準備。訪問・商用では招へいや目的の資料も必要です。予約と日程の整合性を確認します。')),
      row(l('Ограничение', 'Restriction', '制限'), l('Туризм, встречи и осмотр школ не равны разрешению работать. Короткий языковой курс не делает туриста резидентом и не открывает право на подработку.', 'Tourism, meetings and school visits do not permit employment. A short language course does not turn a visitor into a resident or grant part-time work rights.', '観光・会議・学校見学は就労許可ではありません。短期語学コースに参加しても居住資格やアルバイトの権利は生じません。')),
    ] },
    { id: 'culture-training', title: l('Культура,研修 и оплачиваемая стажировка', 'Culture, training and paid internships', '文化活動・研修・有給インターン'), sources: [s.culture, s.training, s.overview], table: { headers: [l('Вариант', 'Route', '区分'), l('Смысл и граница', 'Purpose and boundary', '目的と注意')], rows: [
      [same('文化活動'), l('Неоплачиваемая академическая или культурная деятельность: например, изучение традиционного искусства. Нужны план, принимающая сторона и средства на жизнь.', 'Unpaid academic or cultural activity, such as traditional arts. Prepare a plan, host details and living funds.', '収入を伴わない学術・文化活動。計画、受入先、生活費を準備します。')],
      [same('研修'), l('Освоение навыков у принимающей организации по программе. Это не универсальная виза для обычного найма и не то же самое, что 技能実習.', 'Structured skills training with a host, not a general employment visa and not the same as Technical Intern Training.', '受入機関での計画的な技能習得。一般就労の資格ではなく、技能実習とも別です。')],
      [l('Оплачиваемая практика', 'Paid internship', '有給インターン'), l('В зависимости от программы может относиться к 特定活動 или другому подходящему основанию. До согласия на стажировку письменно выясни статус, оплату и допустимые обязанности.', 'Depending on the programme, Designated Activities or another suitable basis may apply. Confirm status, pay and permitted duties before accepting.', '内容に応じ特定活動等が該当する場合があります。参加前に在留資格・報酬・活動範囲を文書で確認します。')],
    ] } },
    { id: 'study-budget', title: l('Деньги, документы и безопасный запас времени', 'Funding, documents and realistic timing', '経費・書類・余裕のある日程'), sources: [s.student, s.tourist, s.faq], rows: [
      row(l('Подтверждай реальное финансирование', 'Show real funding', '実際の資金を示す'), l('Укажи, кто платит и откуда средства. Выписки, доход спонсора и родство должны объяснять бюджет учёбы и жизни. Единой «магической суммы», гарантирующей визу всем, нет.', 'Identify the payer and source of funds. Statements, sponsor income and relationship should explain tuition and living costs. No universal bank balance guarantees a visa.', '支払者と資金源を明確にし、残高・支弁者の収入・関係で学費と生活費を説明します。誰にでもビザを保証する一律残高はありません。')),
      row(l('Не покупай время обещаниями', 'Allow time for review', '審査時間を見込む'), l('Запрос дополнительных документов удлиняет рассмотрение. До решения предпочтительны изменяемые брони; проверяй правила возврата школы, жилья и билетов отдельно.', 'Additional document requests extend review. Prefer changeable bookings before the decision and check school, housing and ticket refund rules separately.', '追加資料で審査が延びる場合があります。結果が出る前は変更可能な予約を検討し、学費・住居・航空券の返金条件を別々に確認します。')),
    ] },
  ],
  checklist: [l('Определи: полноценная учёба, короткий визит или специальная программа.', 'Identify full-time study, a short visit or a special programme.', '留学・短期訪問・特別なプログラムのどれかを整理する。'), l('Согласуй список документов с принимающей стороной и своим консульским округом.', 'Match the host checklist to your consular jurisdiction.', '受入先と管轄の必要書類を照合する。'), l('Оставь время на COE, визу и дополнительные запросы; не рассчитывай оплачивать всё подработкой.', 'Allow for COE, visa and follow-up requests; do not fund the entire plan through part-time work.', 'COE・ビザ・追加資料の時間を確保し、全費用をアルバイトに頼らない。')],
  detail: { title: l('Можно ли остаться после окончания школы?', 'Can I stay after graduation?', '卒業後も滞在できる？'), text: l('Не автоматически. Для дальнейшей учёбы, работы или разрешённого поиска работы нужно соответствующее основание. Оставшийся срок на карте не означает разрешение бессрочно продолжать студенческую подработку после выпуска.', 'Not automatically. Further study, work or authorised job hunting needs the appropriate basis. A later card expiry does not allow continued student part-time work after graduation.', '自動的には認められません。進学・就労・認められた就職活動には適切な根拠が必要です。カードに期間が残っていても卒業後の学生アルバイトを当然に続けられるわけではありません。') },
  related: ['admission', 'visa-renewal', 'visa-resident-rules'],
};
