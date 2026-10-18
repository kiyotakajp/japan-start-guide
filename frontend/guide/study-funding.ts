import { l, type ReferenceSource } from './reference-model';
import type { Localized } from './content';
import type { ActionItem } from './PlanningShared';

export const fundingChecked = '2026-10-18';
export const fundingSources = {
  overview: { title: 'Study in Japan · Financial evidence / COE', url: 'https://www.studyinjapan.go.jp/en/planning/immigration-procedures/' },
  aizu: { title: 'University of Aizu · Preadmission documents', url: 'https://u-aizu.ac.jp/en/campus/residencecard/preadmission.html' },
  kansai: { title: 'Kansai University · JLC sponsor documents', url: 'https://www.kansai-u.ac.jp/ku-jpn/English/other/jlc.html' },
  ritsumeikan: { title: 'Ritsumeikan · COE financial evidence', url: 'https://global.support.ritsumei.ac.jp/hc/en-us/articles/23002398311699-How-can-I-apply-for-a-Certificate-of-Eligibility-COE-to-enter-Japan' },
} satisfies Record<string, ReferenceSource>;
export const fundingModes = ['self', 'sponsor', 'mixed'] as const;
export type FundingMode = typeof fundingModes[number];
export const fundingTitles: Record<FundingMode, Localized> = {
  self: l('Оплачиваю сам', 'I fund myself', '自分で負担'),
  sponsor: l('Помогает семья / спонсор', 'Family / sponsor support', '家族・支弁者が負担'),
  mixed: l('Несколько источников', 'Multiple funding sources', '複数の資金源'),
};
export const fundingIntros: Record<FundingMode, Localized> = {
  self: l('Средства на твоём счёте; нужно связать остаток, происхождение денег и период обучения.', 'Your own account: connect available funds, their origin and the study period.', '本人名義の資金。残高・資金源・留学期間を整理します。'),
  sponsor: l('Другой человек оплачивает учёбу или жизнь. Важно показать, кто помогает и чем подтверждается поддержка.', 'Someone else pays for tuition or living costs. Identify the supporter and evidence of support.', '他の人が学費・生活費を負担。支弁者とその支援の根拠を確認します。'),
  mixed: l('Свои накопления, один или несколько спонсоров, подтверждённая стипендия — каждую часть разбери отдельно.', 'Separate your savings, one or more sponsors and any confirmed scholarship.', '自己資金・複数の支弁者・確定した奨学金を、それぞれ分けて整理。'),
};
interface FundingDocument { key: string; title: Localized; purpose: Localized; check: Localized }
const balance: FundingDocument = {
  key: 'balance', title: l('Справка об остатке', 'Bank balance certificate', '預金残高証明書'),
  purpose: l('Показывает доступную сумму на дату выдачи. Не заменяет сведения о доходе или движении денег.', 'Shows available funds on its issue date, not income or transaction history.', '発行時点の残高を示す資料。収入や取引履歴とは別です。'),
  check: l('Проверь владельца, дату, валюту и сумму. Срок давности и допустимый формат бери из списка школы.', 'Check holder, date, currency and amount. Use the school’s recency and format rules.', '名義・日付・通貨・金額を確認。発行時期と形式は学校の指定に従います。'),
};
const income: FundingDocument = {
  key: 'income', title: l('Доход и занятость — если запрошены', 'Income and employment — if requested', '収入・職業の証明（指定がある場合）'),
  purpose: l('Объясняют регулярный источник средств. Остаток на счёте и годовой доход — разные показатели.', 'Explain recurring funding. Account balance and annual income are different measures.', '継続的な資金源の説明。残高と年収は異なる指標です。'),
  check: l('Уточни нужный период и документ: справка работодателя, налоговые сведения, пенсионная справка. Для бизнеса не путай доход и оборот.', 'Confirm the period and accepted evidence: employer, tax or pension certificate. Business turnover is not income.', '対象期間と勤務先・税務・年金等の証明を確認。事業の売上と所得を混同しないでください。'),
};
const history: FundingDocument = {
  key: 'origin', title: l('Происхождение средств — по запросу', 'Origin of funds — when requested', '資金形成の資料（求められた場合）'),
  purpose: l('Выписка показывает операции за период; отдельное подтверждение объясняет крупное поступление.', 'A statement shows transactions over a period; supporting evidence explains a large credit.', '明細は期間中の取引を示し、別の証拠で大きな入金の理由を説明します。'),
  check: l('Сохрани документы о реальном источнике и переводе. Не редактируй суммы и не представляй временно занятые деньги как свои накопления.', 'Keep evidence of the actual source and transfer. Do not alter amounts or misrepresent temporary borrowed funds as savings.', '実際の資金源と送金記録を保管。金額を改変したり一時的な借入れを貯蓄と偽ったりしないでください。'),
};
const support: FundingDocument = {
  key: 'support', title: l('Заявление о финансировании', 'Statement of financial support', '経費支弁書'),
  purpose: l('Фиксирует, кто берёт на себя расходы. Это обещание поддержки, а не доказательство наличия денег.', 'Records who undertakes the costs. A support commitment is not proof of available money.', '費用を負担する人を明確にします。支弁の約束と資金の証明は別です。'),
  check: l('Используй форму школы: связь со студентом, расходы, период, способ передачи денег и подпись.', 'Use the school’s form: relationship, costs, period, payment method and signature.', '学校指定様式で続柄・費用・期間・支払方法・署名を確認。'),
};
const relationship: FundingDocument = {
  key: 'relationship', title: l('Связь со спонсором', 'Relationship to the sponsor', '支弁者との関係'),
  purpose: l('Подтверждает родство или другую заявленную связь, если это требуется принимающей стороной.', 'Supports the stated family or other relationship when requested.', '受入先が求める場合に、申告した親族関係等を証明します。'),
  check: l('Для семьи могут запросить свидетельство о рождении / браке. При смене фамилии нужна понятная цепочка; для другого спонсора заранее согласуй подтверждения.', 'Family evidence may include birth/marriage records. Explain name changes; agree evidence for non-family sponsors beforehand.', '出生・婚姻等の資料や改姓のつながりを確認。親族以外の支弁者は証明方法を事前相談。'),
};
const breakdown: FundingDocument = {
  key: 'breakdown', title: l('Распределение источников', 'Funding breakdown', '資金源の内訳'),
  purpose: l('Твоя рабочая таблица, не универсальная официальная форма: кто, какую часть и за какой период оплачивает.', 'Your planning table, not a universal official form: who pays what and for which period.', '自分用の整理表で、全国共通の申請様式ではありません。誰が何をいつ負担するか記載。'),
  check: l('Для каждого источника укажи отдельное подтверждение. Перевод между двумя своими счетами не увеличивает общую сумму.', 'Link evidence to each source. Moving money between accounts does not increase total funding.', '各資金源に証明を対応させます。口座間の移動で資金総額は増えません。'),
};
const award: FundingDocument = {
  key: 'award', title: l('Подтверждение назначенной стипендии', 'Confirmed scholarship award', '採用済み奨学金の証明'),
  purpose: l('Письмо о назначении: получатель, организация, сумма, валюта и период выплат.', 'Award letter: recipient, organisation, amount, currency and funding period.', '採用通知：受給者・支給団体・金額・通貨・支給期間。'),
  check: l('Заявка на конкурс не равна назначению. Отдельно покрой расходы до первой выплаты и то, что стипендия не оплачивает.', 'An application is not an award. Plan for costs before the first payment and excluded expenses.', '応募と採用は別です。初回支給前と対象外の費用は別に準備します。'),
};
export function fundingDocuments(mode: FundingMode, hasAward: boolean): FundingDocument[] {
  const rows = mode === 'self' ? [balance, income, history] : mode === 'sponsor' ? [support, balance, income, relationship, history] : [breakdown, support, balance, income, relationship, history];
  return hasAward ? [...rows, award] : rows;
}
interface Mismatch { title: Localized; example: Localized; action: Localized }
const nameMismatch: Mismatch = {
  title: l('Имена не связываются между документами', 'Names do not match across records', '書類間で氏名がつながらない'),
  example: l('В паспорте одна латиница, в справке другая; фамилия родителя изменилась.', 'Different Latin spellings, or a parent’s changed surname.', 'ローマ字表記の違いや親の改姓。'),
  action: l('Сверь написание и приложи требуемое подтверждение изменения. Не исправляй банковский документ самостоятельно.', 'Check spelling and required name-change evidence. Do not edit bank-issued documents yourself.', '表記と改姓の証明を確認。銀行発行書類を自分で書き換えないでください。'),
};
const periodMismatch: Mismatch = {
  title: l('Сумма есть, но период не совпадает', 'The amount covers the wrong period', '金額の対象期間が違う'),
  example: l('Посчитали один семестр, а школа просит показать финансирование другого периода; доход за год приняли за остаток.', 'A one-semester estimate for a different required period; annual income mistaken for a balance.', '学校指定の期間と計算期間が違う、年収を残高として計上。'),
  action: l('Сверь срок, обучение и жизнь отдельно. Не объявляй одну сумму обязательной для всех школ.', 'Match the period, tuition and living costs separately. No single amount applies to every school.', '期間・学費・生活費を分けて照合。全校共通の必要額とは考えないでください。'),
};
export const fundingMismatches: Record<FundingMode, Mismatch[]> = {
  self: [nameMismatch, periodMismatch, { title:l('Накопления смешаны с будущим заработком','Savings mixed with expected earnings','貯蓄と将来の収入を混同'), example:l('В подтверждённые средства включили ещё не найденную подработку.','A job not yet obtained is counted as confirmed money.','まだ決まっていないアルバイト収入を資金として計上。'), action:l('Отдели доступные средства от ожиданий. Будущая подработка не является банковским остатком или назначенной стипендией.','Separate available funds from expectations. Future work is neither a bank balance nor an awarded scholarship.','確保した資金と見込みを分けます。将来の仕事は残高でも採用済み奨学金でもありません。') }],
  sponsor: [nameMismatch, periodMismatch, { title:l('Заявлен один спонсор, справки от другого','Sponsor and evidence belong to different people','申告した支弁者と証明の名義が異なる'), example:l('В заявлении указан отец, а справка выдана на другого родственника.','The form names the father, but evidence belongs to another relative.','支弁書は父、証明書は別の親族名義。'), action:l('Уточни фактического плательщика и согласуй второй источник со школой. Одного письма о помощи недостаточно для объяснения чужого счёта.','Clarify the actual payer and agree any second source with the school. A support letter does not explain a different holder’s account.','実際の支弁者と追加資金源を学校に確認。支援の手紙だけでは別名義口座の説明になりません。') }],
  mixed: [nameMismatch, periodMismatch, { title:l('Одни деньги посчитаны дважды','The same money counted twice','同じ資金の二重計上'), example:l('Родитель перевёл деньги студенту; в сумме остались и старый остаток родителя, и новый остаток студента.','A parent’s transferred funds appear in both the old parent balance and the new student balance.','親から送金した資金を親の旧残高と学生の新残高の両方に計上。'), action:l('Сверь даты и перевод. Показывай фактически доступные средства и объясняй движение денег, а не складывай все справки автоматически.','Reconcile dates and the transfer. Explain the movement and actual available funds instead of summing every certificate.','日付と送金を照合し、実際の利用可能額を説明。証明書をそのまま足し合わせないでください。') }],
};
export function fundingTasks(mode: FundingMode, hasAward: boolean): ActionItem[] {
  return [
    {key:'requirements',title:l('Получить список финансовых документов для своего набора','Get the financial document list for my intake','対象募集の経費支弁資料一覧を入手する')},
    {key:'evidence',title: mode === 'self' ? l('Проверить свои банковские и запрошенные доходные документы','Check my bank and requested income evidence','本人の残高と指定された収入資料を確認する') : mode === 'mixed' ? l('Сверить свои средства и документы каждого спонсора','Check my own funds and each sponsor’s evidence','自己資金と各支弁者の資料を照合する') : l('Сверить документы каждого заявленного спонсора','Match each declared sponsor to their evidence','申告した各支弁者と証明資料を照合する')},
    {key:'period',title:l('Сверить покрываемый период, расходы и источники без двойного учёта','Match funding period and costs without double-counting','対象期間・費用・重複計上を確認する')},
    {key:'format',title:l('Проверить имена, переводы, даты выдачи и подписи','Check names, translations, issue dates and signatures','氏名・翻訳・発行日・署名を確認する')},
    ...(hasAward ? [{key:'award',title:l('Проверить назначение стипендии и непокрытые расходы','Verify the scholarship award and uncovered costs','奨学金採用と対象外費用を確認する')}] : []),
    {key:'school',title:l('Уточнить спорные пункты у школы до отправки пакета','Resolve unclear points with the school before submission','提出前に不明点を学校へ確認する')},
  ];
}
export function schoolQuestionText(mode: FundingMode, language: keyof Localized, hasAward: boolean) {
  const heading = l('Здравствуйте! Готовлю документы на обучение и хочу уточнить финансовый пакет.', 'Hello, I am preparing my study application and would like to confirm the financial documents.', 'ご担当者様。出願準備にあたり、経費支弁に関する書類を確認したくご連絡いたしました。')[language];
  const modeText = l('Мой способ финансирования', 'My funding arrangement', '資金計画')[language] + ': ' + fundingTitles[mode][language] + '.';
  const questions = [
    l('Какой период и какие расходы должен покрывать финансовый пакет моего курса?', 'Which period and costs must my course’s financial evidence cover?', 'この課程では、どの期間・費用を証明する必要がありますか。'),
    l('Какая давность справок, валюта, формат и заверение перевода принимаются?', 'What issue-date limit, currency, format and translation certification are accepted?', '発行日の期限・通貨・形式・翻訳の証明方法をご教示ください。'),
    mode === 'self' ? l('Какие документы о доходе и происхождении моих накоплений нужны?', 'Which income and source-of-savings documents do I need?', '自己資金の場合、収入・資金形成についてどの資料が必要ですか。') : l('Допускается ли мой состав спонсоров и какие подтверждения нужны от каждого?', 'Is my sponsor arrangement accepted, and what evidence is needed from each person?', '予定している支弁者の構成は認められますか。各人の必要書類は何ですか。'),
    ...(hasAward ? [l('Как оформить подтверждённую стипендию и оставшуюся часть расходов?', 'How should I document the awarded scholarship and the remaining costs?', '採用済み奨学金と残りの費用はどのように証明すればよいですか。')] : []),
    l('Каков внутренний срок, кому и каким безопасным способом передать документы?', 'What is the internal deadline, recipient and secure submission method?', '学内締切と提出先、安全な提出方法をご教示ください。'),
  ];
  return [heading, modeText, '', ...questions.map((q,i)=>`${i+1}. ${q[language]}`), '', l('Спасибо за помощь и актуальный список документов.', 'Thank you for your help and the current document checklist.', '最新の必要書類をご案内いただけますと幸いです。よろしくお願いいたします。')[language]].join('\n');
}
