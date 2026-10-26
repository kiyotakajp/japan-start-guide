import test from 'node:test';
import assert from 'node:assert/strict';
import { everydayEntries, everydayGuides, everydayReading } from '../frontend/guide/everyday-content';
import { everydayChecked, everydayIds, everydaySources } from '../frontend/guide/everyday-model';
import { filterGuides, guides, isGuideId } from '../frontend/guide/content';
import { readingFields } from '../frontend/guide/expanded-content';

const section = (id: typeof everydayIds[number], sectionId: string) => {
  const found = everydayReading[id].sections.find(item => item.id === sectionId);
  assert.ok(found, `${id}: ${sectionId}`);
  return found;
};
const russian = (id: typeof everydayIds[number]) => readingFields(everydayReading[id]).map(field => field.ru).join(' ');

test('four everyday guides have independent review dates and complete source-backed translations', () => {
  assert.equal(everydayChecked, '2026-10-26');
  assert.deepEqual(everydayEntries.map(entry => entry.id), [...everydayIds]);
  for (const guide of everydayGuides) {
    const reading = everydayReading[guide.id as typeof everydayIds[number]];
    assert.equal(guide.checked, everydayChecked);
    assert.equal(reading.checked, everydayChecked);
    assert.equal(guide.category, 'practical');
    assert.equal(reading.sections.length, 4);
    assert.equal(reading.facts.length, 3);
    assert.equal(reading.checklist.length, 3);
    assert.equal(new Set(reading.sections.map(item => item.id)).size, 4);
    for (const field of readingFields(reading)) {
      for (const language of ['ru', 'en', 'jp'] as const) assert.ok(field[language].trim().length > 0);
    }
    for (const item of reading.sections) {
      assert.ok(item.sources.length > 0, item.id);
      for (const source of item.sources) {
        assert.ok(Object.values(everydaySources).includes(source));
        assert.equal(new URL(source.url).protocol, 'https:');
        assert.ok(guide.sources.includes(source));
      }
      if (item.table) for (const row of item.table.rows) assert.equal(row.length, item.table.headers.length);
    }
    assert.match(guide.detail.text.ru, /не автоматическое обновление цен.*не подтверждение/);
    assert.match(guide.caution.ru, /не индивидуальная финансовая или юридическая консультация/);
  }
});

test('commuter passes separate certificate eligibility, IC balance, commuter routes and JR fare discounts', () => {
  const text = russian('commuter-passes');
  assert.match(text, /Обычного студенческого билета может быть недостаточно/);
  assert.match(text, /14 дней/);
  assert.match(text, /IC-карта ≠ безлимитный проездной/);
  assert.match(text, /20%.*базовую стоимость.*более 100 км/);
  assert.match(text, /Надбавка за синкансэн\/экспресс.*не становится автоматически/);
  assert.match(section('commuter-passes', 'pass-budget').example!.ru, /Вымышленный пример.*8 000.*10 000.*2 000.*16 дням.*17-го/);
  assert.ok(section('commuter-passes', 'pass-purchase').sources.includes(everydaySources.jrPass));
});

test('student subscription comparison includes current prices, conditional eligibility and renewal traps', () => {
  const subscriptions = section('student-discounts', 'discount-subscriptions');
  const rows = subscriptions.table!.rows;
  assert.equal(rows.length, 4);
  assert.match(rows[0]![1]!.ru, /580 ¥\/мес/);
  assert.match(rows[0]![2]!.ru, /18\+.*SheerID.*4 лет.*12 месяцев/);
  assert.match(rows[1]![1]!.ru, /298 ¥\/мес.*2 298 ¥\/год.*2026/);
  assert.match(rows[1]![2]!.ru, /только для подходящих заказов.*минимальной суммой/);
  assert.match(rows[2]![1]!.ru, /300 ¥\/мес.*2 950 ¥\/год/);
  assert.match(rows[3]![2]!.ru, /48 месяцев.*временным бонусом/);
  assert.match(russian('student-discounts'), /Языковую школу не считай подходящей заранее/);
  assert.match(russian('student-discounts'), /удаление приложения само по себе не заменяет отмену/);
  assert.ok(subscriptions.sources.includes(everydaySources.uberPrices));
  assert.doesNotMatch(rows[1]![1]!.ru, /349|2 799/);
});

test('loyalty rules distinguish expiry, spending and non-cash points instead of promising universal cashback', () => {
  const rows = section('loyalty-points', 'points-programs').table!.rows;
  assert.equal(rows.length, 5);
  assert.match(rows[0]![2]!.ru, /включая месяц.*трата сама по себе — нет/);
  assert.match(rows[1]![2]!.ru, /01\.12\.2025.*12 месяцев.*Не всякое начисление.*не продлеваются/);
  assert.match(rows[3]![2]!.ru, /несвязанных Recruit\/au-остатков правила отличаются/);
  assert.match(rows[4]![1]!.ru, /нельзя вывести в банк или отправить другу/);
  assert.match(rows[4]![2]!.ru, /обычных нет срока.*期間限定.*ограниченный/);
  assert.match(russian('loyalty-points'), /ポイントを貯めたいです.*ポイントを使いたいです/);
  assert.match(section('loyalty-points', 'points-checkout').example!.ru, /1 000.*1%.*10 баллов.*не 100/);
});

test('bank guide preserves conditional residency, documents, debit restrictions and separate credit screening', () => {
  const text = russian('bank-accounts-cards');
  assert.match(text, /在留カード.*паспорта.*подписи/);
  assert.match(text, /менее 6 месяцев.*Это не единый запрет/);
  assert.match(text, /переход к резидентским настройкам нужно оформить/);
  assert.match(text, /3 месяца или меньше.*сначала продление/);
  assert.match(text, /Yuucho Debit недоступен нерезидентским счетам/);
  assert.match(text, /Olive: наличие дебета не означает одобрение кредитного режима/);
  assert.match(text, /Отдельная заявка и проверка/);
  assert.match(text, /18 лет, кроме школьников старшей школы/);
  assert.match(text, /リボ払い.*не бесплатная рассрочка/);
  assert.match(text, /объявил изменения с 04\.01\.2027/);
  assert.equal(section('bank-accounts-cards', 'bank-shortlist').table!.rows.length, 3);
  assert.equal(section('bank-accounts-cards', 'bank-card-types').table!.rows.length, 4);
});

test('everyday guides are discoverable by common names across languages without escaping category filters', () => {
  const queries = {
    'commuter-passes': ['тейки', 'Suica', 'commuter pass', '通学定期券'],
    'student-discounts': ['спотифай', 'убер', 'Spotify', '学生割引'],
    'loyalty-points': ['бонусные карты', 'пейпей', 'loyalty points', 'ポイントカード'],
    'bank-accounts-cards': ['ючо', 'кредитка', 'bank account', '銀行口座'],
  };
  for (const id of everydayIds) {
    for (const language of ['ru', 'en', 'jp'] as const) {
      for (const query of queries[id]) assert.ok(filterGuides(query, 'practical', language).some(guide => guide.id === id), `${id}: ${query} (${language})`);
      assert.ok(!filterGuides(queries[id][0]!, 'language', language).some(guide => guide.id === id));
    }
    assert.ok(isGuideId(id));
    assert.equal(isGuideId(`${id}/../account.html`), false);
  }
  assert.ok(guides.find(guide => guide.id === 'daily-life')!.related.includes('bank-accounts-cards'));
  assert.ok(guides.find(guide => guide.id === 'money-from-russia')!.related.includes('bank-accounts-cards'));
});
