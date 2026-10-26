import type { GuideId, Localized } from './content';
import type { PlannerId } from './planning-documents';

type SearchTopic = {
  id: string; title: Localized; query: Localized; aliases: readonly string[];
  articles: readonly GuideId[]; tools: readonly PlannerId[];
};
const l = (ru: string, en: string, jp: string): Localized => ({ ru, en, jp });

// Curated navigation synonyms, not inferred legal/medical equivalences.
export const searchTopics: readonly SearchTopic[] = [
  { id: 'commuter-passes', title: l('Проездные и транспорт', 'Commuter passes', '通学定期券'), query: l('проездной', 'commuter pass', '通学定期券'),
    aliases: ['проездной', 'проездные', 'проездного', 'тэйки', 'тейки', 'тэйкикэн', 'teikiken', 'commuter pass', '通学定期券', '定期券', 'suica', 'pasmo', 'icoca'],
    articles: ['commuter-passes'], tools: [] },
  { id: 'student-discounts', title: l('Скидки студентам', 'Student discounts', '学生割引'), query: l('скидки студентам', 'student discounts', '学割'),
    aliases: ['студенческие скидки', 'скидки студентам', 'спотифай', 'spotify', 'убер', 'uber', 'prime student', 'student discounts', '学割', '学生割引'],
    articles: ['student-discounts'], tools: [] },
  { id: 'loyalty-points', title: l('Бонусные карты и баллы', 'Loyalty points', 'ポイントカード'), query: l('бонусные карты', 'loyalty points', 'ポイントカード'),
    aliases: ['бонусные карты', 'бонусная карта', 'баллы', 'баллов', 'поинты', 'поинтов', 'rakuten', 'ракутен', 'ponta', 'понта', 'paypay', 'пейпей', 'dポイント', 'vポイント', 'ポイントカード', 'loyalty points'],
    articles: ['loyalty-points'], tools: [] },
  { id: 'bank-accounts-cards', title: l('Банки, дебетовые и кредитные карты', 'Bank accounts and cards', '銀行口座とカード'), query: l('банковский счёт', 'bank account', '銀行口座'),
    aliases: ['банковский счёт', 'банковский счет', 'открыть счёт', 'открыть счет', 'кредитка', 'кредитную карту', 'дебетовая карта', 'дебетовую', 'ючо', 'юучо', 'bank account', 'credit card', 'debit card', '銀行口座', 'クレジットカード', 'デビットカード', 'ゆうちょ'],
    articles: ['bank-accounts-cards'], tools: [] },
  { id: 'insurance', title: l('Медицинская страховка', 'Health insurance', '医療保険'), query: l('медстраховка', 'health insurance', '健康保険'),
    aliases: ['медстраховка', 'медстраховку', 'медстраховки', 'медстрахование', 'страховка', 'страховки', 'страховку', 'страхование', 'hoken', 'health insurance', '健康保険', '国保'],
    articles: ['insurance-pension'], tools: [] },
  { id: 'part-time', title: l('Подработка', 'Part-time work', 'アルバイト'), query: l('арубайто', 'part-time', 'アルバイト'),
    aliases: ['арубайто', 'арбайто', 'байто', 'arubaito', 'baito', 'подработка', 'подработку', 'подработки', 'подработке', 'part-time', 'アルバイト', 'バイト'],
    articles: ['job-search', 'visa-work', 'visa-study-travel'], tools: ['student-work'] },
  { id: 'residence-card', title: l('Карта резидента', 'Residence card', '在留カード'), query: l('зайрю', 'residence card', '在留カード'),
    aliases: ['зайрю', 'дзайрю', 'зайрю-карта', 'дзайрю-карта', 'zairyu', 'zairyuu', 'residence card', '在留カード'],
    articles: ['arrival', 'visa-resident-rules'], tools: [] },
  { id: 'resume', title: l('Японское резюме', 'Japanese CV', '履歴書'), query: l('резюме', 'resume', '履歴書'),
    aliases: ['резюме', 'cv', 'resume', 'rirekisho', 'рирэкисё', 'рирекисё', '履歴書', '職務経歴書'],
    articles: ['resume'], tools: [] },
  { id: 'pension', title: l('Пенсия и взносы', 'Pension contributions', '年金・保険料'), query: l('ненкин', 'pension', '年金'),
    aliases: ['ненкин', 'нэнкин', 'nenkin', 'пенсия', 'пенсию', 'пенсии', 'pension', '年金'],
    articles: ['insurance-pension', 'leaving-japan'], tools: ['family-life'] },
  { id: 'housing', title: l('Аренда жилья', 'Renting a home', '住まいの賃貸'), query: l('аренда', 'rental', '賃貸'),
    aliases: ['аренда', 'аренду', 'аренды', 'квартира', 'квартиру', 'квартиры', 'жильё', 'жилье', 'rental', 'housing', '賃貸', '家賃'],
    articles: ['daily-life'], tools: ['rental-help'] },
  { id: 'taxes', title: l('Налоги и декларация', 'Taxes and returns', '税金・確定申告'), query: l('налоги', 'tax', '確定申告'),
    aliases: ['налоги', 'налог', 'налогов', 'декларация', 'декларацию', 'какутэйсинкоку', 'kakuteishinkoku', 'tax', 'taxes', '確定申告', '税金'],
    articles: ['tax-calendar'], tools: ['income-abroad'] },
  { id: 'jlpt', title: l('JLPT и японский', 'JLPT and Japanese', '日本語・JLPT'), query: l('JLPT', 'JLPT', '日本語能力試験'),
    aliases: ['jlpt', 'джлпт', 'норёку', 'нореку', 'nihongo nouryoku', '日本語能力試験'],
    articles: ['jlpt'], tools: ['jlpt-calendar'] },
  { id: 'coe', title: l('COE и документы', 'COE and documents', 'COE・申請書類'), query: l('COE', 'COE', 'COE'),
    aliases: ['coe', 'соэ', 'коэ', 'certificate of eligibility', '在留資格認定証明書'],
    articles: ['coe', 'visa-documents'], tools: ['documents-helper', 'study-funding'] },
  { id: 'scholarships', title: l('Стипендии и гранты', 'Scholarships and grants', '奨学金'), query: l('стипендии', 'scholarship', '奨学金'),
    aliases: ['стипендия', 'стипендии', 'стипендию', 'грант', 'гранты', 'scholarship', 'scholarships', '奨学金'],
    articles: [], tools: ['scholarships'] },
  { id: 'transfers', title: l('Деньги из России', 'Money from Russia', 'ロシアからの送金'), query: l('SWIFT', 'SWIFT', 'SWIFT'),
    aliases: ['свифт', 'swift', 'unionpay', 'юнионпей', 'юнионпэй'],
    articles: ['money-from-russia'], tools: [] },
  { id: 'renewal', title: l('Продление статуса', 'Residence renewal', '在留期間更新'), query: l('продление', 'renewal', '更新'),
    aliases: ['продление', 'продлить', 'renewal', 'extend', '在留期間更新'],
    articles: ['visa-renewal'], tools: ['preparation-calendar', 'documents-helper'] },
  { id: 'apps', title: l('Приложения и переводчик', 'Apps and translation', 'アプリ・翻訳'), query: l('приложения', 'apps', 'アプリ'),
    aliases: ['приложения', 'приложение', 'переводчик', 'ии-перевод', 'translator', 'translation', 'apps', 'アプリ', '翻訳'],
    articles: [], tools: ['arrival-apps'] },
];

export const normalizeSearch = (text: string) => text.normalize('NFKC').toLowerCase().replaceAll('ё', 'е').trim();
const fuzzyWord = /^[a-zа-я]{5,32}$/u;
export function searchTerms(query: string): string[] | null {
  const value = normalizeSearch(query);
  if (!value) return [];
  if (value.length > 160 || /[<>{}\\]/u.test(value)) return null;
  const terms = value.split(/\s+/u).map(term => term.replace(/^[.,!?…:;()"«»「」]+|[.,!?…:;()"«»「」]+$/gu, '')).filter(Boolean);
  return terms.length ? [...new Set(terms)] : null;
}

// One insertion, deletion, substitution or neighbouring-letter swap. Never fuzz short codes, numbers or kanji.
export function singleTypo(query: string, word: string): boolean {
  if (!fuzzyWord.test(query) || !fuzzyWord.test(word) || Math.abs(query.length - word.length) > 1) return false;
  let start = 0;
  while (start < Math.min(query.length, word.length) && query[start] === word[start]) start++;
  if (start === Math.min(query.length, word.length)) return true;
  if (query.length === word.length) return query.slice(start + 1) === word.slice(start + 1)
    || (query[start] === word[start + 1] && query[start + 1] === word[start] && query.slice(start + 2) === word.slice(start + 2));
  return query.length > word.length ? query.slice(start + 1) === word.slice(start) : query.slice(start) === word.slice(start + 1);
}

export type SearchDocument = { title: string; text: string; aliases: string; words: ReadonlyMap<number, readonly string[]> };
export type SearchHit<T> = { item: T; typo: boolean; score: number };
export function createSearchDocument(title: string, text: string, kind: 'articles' | 'tools', id: GuideId | PlannerId): SearchDocument {
  const aliases = normalizeSearch(searchTopics.filter(topic => (topic[kind] as readonly string[]).includes(id)).flatMap(topic => topic.aliases).join(' '));
  const normalized = normalizeSearch(text);
  const words = new Map<number, string[]>();
  for (const word of new Set(`${normalized} ${aliases}`.match(/[a-zа-я]+/gu) ?? [])) {
    if (!fuzzyWord.test(word)) continue;
    const bucket = words.get(word.length) ?? [];
    bucket.push(word); words.set(word.length, bucket);
  }
  return { title: normalizeSearch(title), text: normalized, aliases, words };
}

function matchTerms(terms: string[], document: SearchDocument, allowTypos: boolean): { score: number; typo: boolean } | null {
  let score = 0, typo = false;
  for (const term of terms) {
    if (document.title.includes(term)) { score += 6; continue; }
    if (document.aliases.includes(term)) { score += 4; continue; }
    if (document.text.includes(term)) { score += 2; continue; }
    if (!allowTypos || !fuzzyWord.test(term)) return null;
    if ((document.title.match(/[a-zа-я]+/gu) ?? []).some(word => singleTypo(term, word))) { score += 5; typo = true; continue; }
    if ((document.aliases.match(/[a-zа-я]+/gu) ?? []).some(word => singleTypo(term, word))) { score += 3; typo = true; continue; }
    let similar = false;
    for (const length of [term.length, term.length - 1, term.length + 1]) {
      if (document.words.get(length)?.some(word => singleTypo(term, word))) { similar = true; break; }
    }
    if (!similar) return null;
    score++; typo = true;
  }
  return { score, typo };
}

export function searchEntries<T>(query: string, items: readonly T[], getDocument: (item: T) => SearchDocument): SearchHit<T>[] {
  const terms = searchTerms(query);
  if (!terms) return [];
  if (!terms.length) return items.map(item => ({ item, typo: false, score: 0 }));
  const find = (allowTypos: boolean) => items.flatMap(item => {
    const match = matchTerms(terms, getDocument(item), allowTypos);
    return match ? [{ item, ...match }] : [];
  }).sort((a, b) => b.score - a.score);
  const exact = find(false);
  return exact.length ? exact : find(true);
}

export function suggestedSearchTopics(query: string): SearchTopic[] {
  const terms = searchTerms(query) ?? [];
  const score = (topic: SearchTopic) => {
    const words = normalizeSearch([...topic.aliases, ...Object.values(topic.title)].join(' ')).split(/\s+/u);
    return terms.reduce((total, term) => total + Math.max(0, ...words.map(word => {
      if (term === word) return 6;
      if (term.length >= 3 && (word.startsWith(term) || term.startsWith(word))) return 4;
      if (singleTypo(term, word)) return 3;
      // A looser prefix is only a suggestion, never an automatic search match.
      if (fuzzyWord.test(term) && fuzzyWord.test(word) && Math.abs(term.length - word.length) <= 2) {
        let prefix = 0; while (prefix < Math.min(term.length, word.length) && term[prefix] === word[prefix]) prefix++;
        if (prefix >= Math.max(3, Math.min(term.length, word.length) - 3)) return 1;
      }
      return 0;
    })), 0);
  };
  return [...searchTopics].sort((a, b) => score(b) - score(a));
}

export const searchCopy = {
  ru: { similar: 'Учтены возможные опечатки. Проверь, подходит ли найденная тема.', suggestions: 'Попробуй одну из тем', allTopics: 'Искать во всех темах', elsewhere: 'По этому запросу есть результаты в других темах.' },
  en: { similar: 'Possible typos were considered. Check that the topic matches your question.', suggestions: 'Try one of these topics', allTopics: 'Search all topics', elsewhere: 'There are results for this search in other topics.' },
  jp: { similar: '入力ミスの可能性を考慮しています。探している内容か確認してください。', suggestions: 'テーマから探す', allTopics: 'すべてのテーマで検索', elsewhere: '別のテーマに、この検索に合う結果があります。' },
} as const;
