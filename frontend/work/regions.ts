import type { Language } from '../lib/i18n';

export type Localized = Record<Language, string>;
export const text = (ru: string, en: string, jp: string): Localized => ({ ru, en, jp });
export const checked = '2026-10-01';
export const fields = {
  undecided: text('Пока не знаю', 'Not sure yet', 'まだ未定'),
  software: text('IT и разработка', 'Software & IT', 'IT・ソフトウェア'),
  engineering: text('Инженерия и производство', 'Engineering & manufacturing', '工学・製造'),
  creative: text('Игры и анимация', 'Games & animation', 'ゲーム・アニメ'),
  science: text('Биотехнологии и фармацевтика', 'Biotech & pharmaceuticals', 'バイオ・医薬品'),
  hospitality: text('Гостиницы и общепит', 'Hotels & food service', '宿泊・外食'),
  care: text('Уход за пожилыми', 'Care work', '介護'),
  construction: text('Строительство', 'Construction', '建設'),
  other: text('Другая сфера', 'Another field', 'その他'),
} as const;
export type WorkField = keyof typeof fields;
export const specialties = {
  any: text('Пока без уточнения', 'No specialisation yet', '専門分野は未定'),
  web: text('Сайты и приложения', 'Web & applications', 'Web・アプリ'),
  data: text('Данные и AI', 'Data & AI', 'データ・AI'),
  embedded: text('ПО для оборудования', 'Embedded software', '組み込みソフト'),
  automotive: text('Автомобили и механика', 'Automotive & mechanical', '自動車・機械'),
  robotics: text('Робототехника', 'Robotics', 'ロボット'),
  chips: text('Электроника и микросхемы', 'Electronics & semiconductors', '電子・半導体'),
} as const;
export type Specialty = keyof typeof specialties;
export interface WorkPreferences { field: WorkField; specialty: Specialty }
export const choicesFor = (field: WorkField): Specialty[] => field === 'software' ? ['any', 'web', 'data', 'embedded'] : field === 'engineering' ? ['any', 'automotive', 'robotics', 'chips'] : ['any'];
export function normalizePreferences(value: unknown): WorkPreferences {
  const input = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  const field = Object.keys(fields).find(key => key === input.field) as WorkField | undefined;
  return { field: field ?? 'undecided', specialty: choicesFor(field ?? 'undecided').find(key => key === input.specialty) ?? 'any' };
}
interface Evidence { title: string; url: string; period: Localized }
export interface WorkRegion {
  id: string; city: string; cityId: string; name: Localized; scope: Localized;
  fields: WorkField[]; specialties: Specialty[]; why: Localized; check: Localized; source: Evidence;
}
const descriptionPeriod = text('Описание отраслей; единого отчётного периода нет', 'Industry description; no single reporting period', '産業紹介・統一の統計対象期間なし');
const jetro = (area: string): Evidence => ({ title: 'JETRO · Regional information', url: `https://www.jetro.go.jp/en/invest/region/data/${area}.html`, period: descriptionPeriod });
// Editorial, source-backed industry profiles — not a vacancy feed or an eligibility score.
// A city is only an anchor for the existing map/planner; scope stays explicit in the UI.
export const regions: WorkRegion[] = [
  { id:'tokyo',city:'Tokyo',cityId:'tokyo',name:text('Токио','Tokyo','東京'),scope:text('Токио · регион','Tokyo area','東京都'),fields:['software'],specialties:['web','data'],
    why:text('Концентрация IT-компаний и цифровых сервисов. Стоит рассмотреть для разработки программ и приложений.','A concentration of IT companies and digital services; a starting point for software and application roles.','IT企業・デジタルサービスが集積。ソフトウェアやアプリ開発を調べる候補です。'),
    check:text('Проверь именно команду и место работы: наличие международного офиса не означает работу на английском.','Check the team and worksite: an international office does not imply an English-speaking role.','チームと勤務地を確認。国際的な企業でも英語だけで働けるとは限りません。'),
    source:{title:'Tokyo Metropolitan Government · IT sector',url:'https://www.investtokyo.metro.tokyo.lg.jp/en/industries/it-sector.html',period:descriptionPeriod} },
  { id:'aichi',city:'Nagoya',cityId:'nagoya',name:text('Айти · Нагоя','Aichi · Nagoya','愛知・名古屋'),scope:text('Префектура Айти; Нагоя — точка на карте','Aichi prefecture; Nagoya is the map anchor','愛知県全体・地図の点は名古屋'),fields:['engineering','software'],specialties:['embedded','automotive','robotics'],
    why:text('Автомобильная промышленность, промышленные роботы и авиационное производство. Для ПО здесь выделяем направление оборудования, а не всю веб-разработку.','Automotive, industrial robotics and aerospace clusters. The software match is embedded systems, not all web development.','自動車・産業ロボット・航空宇宙産業。ITではWeb全般でなく、機器向けソフトを候補にしています。'),
    check:text('Завод или офис может находиться вне Нагои, например в Тоёте. Сначала уточни адрес, затем жильё и дорогу.','A plant or office may be outside Nagoya, for example in Toyota. Confirm the address before housing and commuting costs.','工場・オフィスは豊田市など名古屋以外の場合も。住所を確認してから住居・通勤を考えましょう。'),source:jetro('aichi') },
  { id:'kanagawa',city:'Yokohama',cityId:'yokohama',name:text('Канагава · Йокогама','Kanagawa · Yokohama','神奈川・横浜'),scope:text('Префектура Канагава; точка — Йокогама','Kanagawa prefecture; map anchor: Yokohama','神奈川県全体・地図の点は横浜'),fields:['engineering','software','science'],specialties:['embedded','robotics','chips'],
    why:text('Электроника, ICT, робототехника и биотехнологии; представлены компании и исследовательские центры.','Electronics, ICT, robotics and life sciences, with companies and research centres.','電子・ICT・ロボット・ライフサイエンスの企業や研究拠点があります。'),
    check:text('Йокогама, Кавасаки и другие города — разные места работы. Исследовательские роли могут требовать профильной подготовки.','Yokohama, Kawasaki and other cities are different worksites. Research roles may require specialised qualifications.','横浜・川崎など勤務地は別々です。研究職は専門教育が必要な場合があります。'),source:jetro('kanagawa') },
  { id:'fukuoka',city:'Fukuoka',cityId:'fukuoka',name:text('Фукуока','Fukuoka','福岡'),scope:text('Город Фукуока','Fukuoka city','福岡市'),fields:['software','creative'],specialties:['web'],
    why:text('Город выделяет разработку ПО, игры и цифровой контент; поддерживает IT-сообщество и стартапы.','The city highlights software, gaming and digital content, alongside its engineering and startup community.','ソフトウェア・ゲーム・デジタルコンテンツが集積し、エンジニアやスタートアップを支援しています。'),
    check:text('Поддержка стартапов не означает открытые вакансии для новичков. Проверь стек, опыт и язык в объявлении.','Startup support does not mean openings for beginners. Check the stack, experience and language in each listing.','起業支援と未経験者向け採用は別です。技術・経験・言語条件を求人で確認しましょう。'),source:jetro('fukuoka-city') },
  { id:'kyoto',city:'Kyoto',cityId:'kyoto',name:text('Киото','Kyoto','京都'),scope:text('Город Киото','Kyoto city','京都市'),fields:['creative'],specialties:[],
    why:text('Игровые компании и цифровые творческие индустрии, включая анимацию. Это повод изучить работодателей, а не обещание попасть в известную студию.','Game companies and digital creative industries including animation; a reason to research employers, not a promise of a studio job.','ゲーム企業やアニメなどのデジタル産業があります。有名企業への採用を約束するものではありません。'),
    check:text('Разделяй программирование, графику и анимацию: портфолио и требования различаются.','Separate programming, art and animation: portfolio and skill requirements differ.','プログラム・美術・アニメではポートフォリオや条件が異なります。'),
    source:{title:'Invest Kyoto · Digital creative industries',url:'https://investkyoto.city.kyoto.lg.jp/industries/digitalcreative-industry/',period:descriptionPeriod} },
  { id:'osaka',city:'Osaka',cityId:'osaka',name:text('Осака','Osaka','大阪'),scope:text('Город Осака','Osaka city','大阪市'),fields:['science','engineering'],specialties:[],
    why:text('Фармацевтика, медицинские технологии, аккумуляторы и энергетические технологии. Это отраслевой профиль, а не сравнение всех профессий города.','Pharmaceuticals, medical technology, batteries and energy technology; an industry profile, not an assessment of every occupation in the city.','医薬品・医療技術・電池・エネルギー技術の産業紹介です。市内の全職業の比較ではありません。'),
    check:text('Лабораторная, инженерная и производственная работа требуют разных навыков. Уточни обязанности.','Laboratory, engineering and production work require different skills. Check the duties.','研究・技術・製造で必要なスキルは異なります。業務内容を確認してください。'),source:{...jetro('osaka-city'),url:'https://www.jetro.go.jp/invest/region/data/osaka-city.html'} },
  { id:'kumamoto',city:'Kumamoto',cityId:'kumamoto',name:text('Кумамото','Kumamoto','熊本'),scope:text('Префектура Кумамото, не только город','Kumamoto prefecture, not only the city','熊本市だけでなく熊本県全体'),fields:['engineering'],specialties:['chips'],
    why:text('Полупроводниковые предприятия и связанное оборудование. Можно изучать технологические, инженерные и производственные роли отдельно.','Semiconductor manufacturers and related equipment; investigate process, engineering and production roles separately.','半導体製造や関連装置の企業が集積。プロセス・技術・製造の職種を分けて調べましょう。'),
    check:text('Предприятия расположены в разных населённых пунктах. Уточни площадку, сменность и транспорт до неё.','Sites are spread across municipalities. Check the actual plant, shift pattern and transport.','拠点は複数の市町村に分散。実際の工場・勤務時間・交通手段を確認してください。'),source:jetro('kumamoto') },
  { id:'sapporo',city:'Sapporo',cityId:'sapporo',name:text('Саппоро','Sapporo','札幌'),scope:text('Город Саппоро','Sapporo city','札幌市'),fields:['software'],specialties:['web','data'],
    why:text('Город описывает IT-кластер и инициативы в области AI. Альтернатива для изучения работодателей вне столичного региона.','The city documents its IT cluster and AI initiatives; an option for researching employers outside the capital region.','市の資料でIT集積とAIの取り組みが紹介されています。首都圏以外の企業を調べる候補です。'),
    check:text('Не путай Саппоро с соседними городами: упомянутые в источнике дата-центры могут находиться за его пределами.','Do not conflate Sapporo with nearby cities: data centres mentioned in the source can be outside the city.','近隣都市と区別してください。資料内のデータセンターが札幌市外の場合もあります。'),source:{title:'Sapporo City · AI / IT',url:'https://www4.city.sapporo.jp/invest/business/ai-it.php',period:text('Отраслевое описание; показатель выручки в источнике — 2023 финансовый год','Industry description; source revenue figure is FY2023','産業紹介・出典の売上高は2023年度')} },
  { id:'hiroshima',city:'Hiroshima',cityId:'hiroshima',name:text('Хиросима','Hiroshima','広島'),scope:text('Префектура Хиросима, не только город','Hiroshima prefecture, not only the city','広島市だけでなく広島県全体'),fields:['engineering'],specialties:['automotive','chips'],
    why:text('Автомобили, судостроение и полупроводниковая промышленность. Подходит как направление поиска профильных предприятий.','Automotive, shipbuilding and semiconductor industries; a starting point for researching specialist employers.','自動車・造船・半導体産業があり、関連企業を調べる候補です。'),
    check:text('Проверяй муниципалитет и площадку: предприятия префектуры нельзя считать вакансиями в центре Хиросимы.','Check the municipality and site: prefectural businesses are not all jobs in central Hiroshima.','市町村と拠点を確認。県内の企業がすべて広島市中心部にあるわけではありません。'),source:jetro('hiroshima') },
];
export function matchesRegion(region: WorkRegion, input: unknown): boolean {
  const prefs = normalizePreferences(input);
  if (prefs.field === 'undecided') return true;
  if (!region.fields.includes(prefs.field)) return false;
  // Aichi/Kanagawa's software evidence is embedded/ICT, not a generic web/AI claim.
  return prefs.specialty === 'any' || region.specialties.includes(prefs.specialty);
}
export function recommend(input: unknown, preferredCity = ''): WorkRegion[] {
  const prefs = normalizePreferences(input);
  const order = prefs.field === 'software' && prefs.specialty === 'any'
    ? ['tokyo','fukuoka','sapporo','kanagawa','aichi'] : regions.map(region => region.id);
  return regions.filter(region => matchesRegion(region, prefs)).sort((a,b) =>
    Number(b.city.toLowerCase() === preferredCity.toLowerCase()) - Number(a.city.toLowerCase() === preferredCity.toLowerCase()) || order.indexOf(a.id)-order.indexOf(b.id));
}
export const workCities = regions.map(region => ({ id: region.cityId, city: region.city }));
export function mapUrl(value: unknown, city = ''): string {
  const prefs = normalizePreferences(value);
  const params = new URLSearchParams({ mode:'work', field:prefs.field, specialty:prefs.specialty });
  const region = regions.find(item => item.city.toLowerCase() === city.toLowerCase());
  if (region) params.set('city', region.cityId);
  return `/map.html?${params}`;
}
