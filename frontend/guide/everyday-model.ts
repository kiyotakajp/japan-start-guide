import type { Guide, GuideId, Localized } from './content';
import { l, type GuideReading, type ReferenceSource } from './reference-model';

export const everydayIds = ['commuter-passes', 'student-discounts', 'loyalty-points', 'bank-accounts-cards'] as const;
export type EverydayId = typeof everydayIds[number];
// Editorial review date, not a promise that provider prices cannot change.
export const everydayChecked = '2026-10-26';
const s = (title: string, url: string): ReferenceSource => ({ title, url });
export const everydaySources = {
  jrPass: s('JR East · 通学定期券', 'https://www.jreast.co.jp/railway/teiki/school.html/'),
  jrWest: s('JR West · Student commuter passes', 'https://www.jr-odekake.net/ticket/teiki/school/purchase/'),
  metro: s('Tokyo Metro · Passes, routes and refunds', 'https://www.tokyometro.jp/lang_en/ticket/types/pass/commuter/index.html'),
  mobileSuica: s('JR East · First student pass in Mobile Suica', 'https://www.jreast.co.jp/appsuica/use/commute/student/buy_first.html'),
  jrDiscount: s('JR East · Student fare discount', 'https://www.jreast.co.jp/kippu/0701.html'),
  jrTickets: s('JR East · Student tickets and limited-express supplements', 'https://media.jreast.co.jp/articles/527'),
  spotify: s('Spotify Japan · Premium Student', 'https://www.spotify.com/jp/student/'),
  spotifyVerify: s('Spotify · Verification and study abroad', 'https://support.spotify.com/jp/article/premium-student/'),
  spotifyRenew: s('Spotify · Annual student renewal', 'https://support.spotify.com/jp/article/renew-student-discount/'),
  uber: s('Uber Japan · Student enrollment', 'https://www.uber.com/jp/ja/newsroom/student-plan-2024/'),
  uberPrices: s('Uber Japan · Prices and benefits from July 2026', 'https://www.uber.com/jp/ja/newsroom/uber-one-update-2026-july/'),
  amazon: s('Amazon Japan · Prime Student', 'https://www.aboutamazon.jp/news/amazon-prime/what-are-the-benefits-of-amazon-prime-student'),
  appleMusic: s('Apple · Student music subscription', 'https://support.apple.com/ja-jp/106008'),
  appleEducation: s('Apple Japan · Education purchase eligibility', 'https://www.apple.com/jp-edu/shop/open/salespolicies/edu'),
  rakuten: s('Rakuten · Point card: register, earn and redeem', 'https://pointcard.rakuten.co.jp/guidance/'),
  rakutenExpiry: s('Rakuten · Regular and limited-point expiry', 'https://ichiba.faq.rakuten.net/detail/000006609'),
  dPoint: s('d POINT · Types, expiry and use', 'https://dpoint.docomo.ne.jp/guide/about_dpoint/index.html'),
  dExpiry: s('d POINT · Expiry rules changed in December 2025', 'https://dpoint.docomo.ne.jp/static/guide/faq/Point/Dpoint89/'),
  vPoint: s('V POINT · Redeeming points', 'https://t-point.tsite.jp/guide/use/'),
  vHistory: s('V POINT · Balance and history', 'https://t-point.tsite.jp/guide/check/'),
  ponta: s('Ponta · Linked accounts and point rules', 'https://www.ponta.jp/c/point-detail/'),
  pontaExpiry: s('Ponta · Expiry', 'https://faq.ponta.jp/answer/6416f556bb8a5cfdb06979cb/'),
  paypay: s('PayPay · Spending points', 'https://paypay.ne.jp/guide/point-use/'),
  paypayLimited: s('PayPay · Limited-time points', 'https://paypay.ne.jp/help/c0464/'),
  fsa: s('FSA · Accounts for foreign residents', 'https://www.fsa.go.jp/en/user/livinginjapan.html'),
  fsaChecklist: s('FSA · Opening and safely using an account (PDF)', 'https://www.fsa.go.jp/en/user/03.english_2024.pdf'),
  yucho: s('Japan Post Bank · Foreign applicants', 'https://www.jp-bank.japanpost.jp/kaisetu/kat_gaikokujin.html'),
  yuchoResident: s('Japan Post Bank · Resident classification and transfers', 'https://www.jp-bank.japanpost.jp/kojin/sokin/gaitame/kj_sk_gt_index.html'),
  smbc: s('SMBC · Opening an account as a foreign national', 'https://qa.smbc.co.jp/faq/show/2835?site_domain=default'),
  shinsei: s('SBI Shinsei · Foreign applicant requirements', 'https://www.sbishinseibank.co.jp/account/note/note_foreign.html'),
  cardTypes: s('JCB · Cash, debit and credit cards', 'https://www.jcb.co.jp/ordercard/special/cash_card.html'),
  debit: s('SMBC · How debit payments work', 'https://www.smbc.co.jp/kojin/debit/about/'),
  yuchoDebit: s('Japan Post Bank · Debit eligibility', 'https://faq.jp-bank.japanpost.jp/faq_list.html?category=252'),
  creditStudent: s('JCB · Student applications and screening', 'https://www.jcb.co.jp/ordercard/special/student_examination.html'),
  creditDocs: s('JCB · Application documents', 'https://www.jcb.co.jp/ordercard/pop/syorui.html'),
  creditFlow: s('JCB · Application and payment account', 'https://www.jcb.co.jp/ordercard/special/flow.html'),
  revolving: s('JCB · Revolving-payment fees and risks', 'https://www.jcb.co.jp/ordercard/special/revolving.html'),
};

export interface EverydayEntry extends GuideReading {
  id: EverydayId;
  title: Localized;
  related: GuideId[];
}
export const row = (term: Localized, text: Localized) => ({ term, text });
export const fact = (value: Localized, label: Localized) => ({ value, label });
export const asEverydayGuide = (e: EverydayEntry): Guide => ({
  id: e.id, category: 'practical', image: `assets/images/guide/${e.id}-v3.webp`, checked: everydayChecked,
  title: e.title, summary: e.intro,
  audience: l('Для студентов и жителей Японии', 'For students and residents in Japan', '日本で学ぶ・暮らす人へ'),
  steps: e.checklist.map((text, i) => ({ title: l(`Шаг ${i + 1}`, `Step ${i + 1}`, `ステップ${i + 1}`), text })),
  detail: {
    title: l('Что значит «проверено»', 'What “checked” means', '「確認日」の意味'),
    text: l('Мы сверили указанные условия с официальными страницами на дату проверки. Это не автоматическое обновление цен и не подтверждение твоего права на льготу. Перед оформлением открой источник соответствующего раздела. Документы и данные карты передавай только самому поставщику через проверенный канал, не этому сайту.', 'The cited terms were reviewed against official pages on the review date. Prices are not updated live and eligibility is not guaranteed. Reopen the relevant source before applying. Send documents and card details only to the provider through a verified channel, never to this website.', '記載条件は確認日に公式ページで照合しました。料金の自動更新や利用資格の保証ではありません。申込前に該当する出典を再確認してください。書類やカード情報は確認済みの提供元の窓口だけに提出し、このサイトには送らないでください。'),
  },
  caution: l('Общая справочная информация, не индивидуальная финансовая или юридическая консультация. Решение о счёте, карте, проездном или скидке принимает соответствующая организация. Подписки, комиссии, сроки действия и исключения проверяй до оплаты.', 'General information, not personal financial or legal advice. The provider decides account, card, pass and discount eligibility. Check recurring charges, fees, expiry and exclusions before paying.', '一般情報であり個別の金融・法律相談ではありません。口座・カード・定期券・割引の可否は提供元が判断します。支払い前に継続課金・手数料・期限・対象外条件を確認してください。'),
  sources: [...new Map(e.sections.flatMap(section => section.sources).map(source => [source.url, source])).values()],
  related: e.related,
  action: { title: l('Мои сохранённые материалы', 'My saved guides', '保存したガイド'), href: 'account.html#saved' },
});
