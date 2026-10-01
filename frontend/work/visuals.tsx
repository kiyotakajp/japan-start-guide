import { useState } from 'react';
import type { Language } from '../lib/i18n';
import { text } from './regions';
import type { WorkField, WorkRegion } from './regions';

// Presentation only: concise labels do not change matching or source evidence.
export const fieldLabels = {
  undecided: text('Пока не знаю', 'Not sure yet', 'まだ未定'),
  software: text('IT / разработка', 'Software / IT', 'IT・開発'),
  engineering: text('Инженерия', 'Engineering', '工学・製造'),
  creative: text('Игры / анимация', 'Games / animation', 'ゲーム・アニメ'),
  science: text('Био / фарма', 'Biotech / pharma', 'バイオ・医薬'),
  hospitality: text('Отели / общепит', 'Hotels / dining', '宿泊・外食'),
  care: text('Уход', 'Care', '介護'),
  construction: text('Строительство', 'Construction', '建設'),
  other: text('Другое', 'Other', 'その他'),
} satisfies Record<WorkField, ReturnType<typeof text>>;
export const primaryFields: WorkField[] = ['undecided', 'software', 'engineering', 'creative', 'science'];
export const otherFields: WorkField[] = ['hospitality', 'care', 'construction', 'other'];

export function WorkIcon({ field }: { field: WorkField }) {
  const paths = {
    undecided: <><circle cx="12" cy="12" r="9"/><path d="m16 8-3 5-5 3 3-5Z"/></>,
    software: <><rect x="3" y="4" width="18" height="13" rx="2"/><path d="m9 8-3 3 3 3m6-6 3 3-3 3M8 21h8m-4-4v4"/></>,
    engineering: <><path d="m4 8 4-4 4 3 4-3 4 4-3 4 3 4-4 4-4-3-4 3-4-4 3-4Z"/><circle cx="12" cy="12" r="3"/></>,
    creative: <><path d="M7 7h10c4 0 7 13 2 13l-4-4H9l-4 4C0 20 3 7 7 7Z M6 11h4m-2-2v4m8-2h.01m2 2h.01"/></>,
    science: <><path d="M9 3h6m-5 0v7l-6 9q-1 2 2 2h12q3 0 2-2l-6-9V3M7 16h10"/><path d="M11 13h.01m2 5h.01"/></>,
    hospitality: <><path d="M4 10h16v10H4ZM3 20h18M6 10V5h12v5M9 5V3h6v2m-7 8v3m4-3v3m4-3v3"/></>,
    care: <path d="M12 20S2 14 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 6-10 12-10 12ZM9 11h6m-3-3v6"/>,
    construction: <><path d="M4 16a8 8 0 0 1 16 0M3 16h18v4H3ZM10 13V4h4v9"/></>,
    other: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
  };
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[field]}</svg>;
}

interface PhotoCredit { author: string; source: string; license: string; licenseUrl: string }
const credits: Record<string, PhotoCredit> = {
  aichi: {author:'Base64',source:'https://commons.wikimedia.org/wiki/File:Nagoya_Castle(Larger).jpg',license:'CC BY-SA 3.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/3.0'},
  kanagawa: {author:'Matthide127',source:'https://commons.wikimedia.org/wiki/File:20250101_Minato_Mirai_21_(Landmark_Tower,_Queen%27s_Square_Yokohama,_Pacifico_Yokohama,_InterContinental_Yokohama_Grand)_122135.jpg',license:'CC0',licenseUrl:'https://creativecommons.org/publicdomain/zero/1.0/deed.en'},
  kumamoto: {author:'Vickerman625 at English Wikipedia',source:'https://commons.wikimedia.org/wiki/File:Kumamoto_Castle.JPG',license:'Public domain',licenseUrl:'https://creativecommons.org/publicdomain/mark/1.0/'},
};
export const regionVisuals = {
  tokyo: {scope:text('Регион Токио','Tokyo area','東京都'), tags:[text('Разработка','Software','開発'),text('Цифровые сервисы','Digital services','デジタルサービス')]},
  aichi: {scope:text('Регион Айти','Aichi prefecture','愛知県'),tags:[text('Автопром','Automotive','自動車'),text('Роботы','Robotics','ロボット'),text('Встроенное ПО','Embedded software','組み込み')]},
  kanagawa: {scope:text('Регион Канагава','Kanagawa prefecture','神奈川県'),tags:[text('Электроника','Electronics','電子'),text('Роботы','Robotics','ロボット'),text('Биотех','Biotech','バイオ')]},
  fukuoka: {scope:text('Город Фукуока','Fukuoka city','福岡市'),tags:[text('Разработка','Software','開発'),text('Игры','Games','ゲーム')]},
  kyoto: {scope:text('Город Киото','Kyoto city','京都市'),tags:[text('Игры','Games','ゲーム'),text('Анимация','Animation','アニメ')]},
  osaka: {scope:text('Город Осака','Osaka city','大阪市'),tags:[text('Фарма','Pharma','医薬品'),text('Медтех','Medtech','医療技術'),text('Энергетика','Energy tech','エネルギー')]},
  kumamoto: {scope:text('Регион Кумамото','Kumamoto prefecture','熊本県'),tags:[text('Полупроводники','Semiconductors','半導体'),text('Оборудование','Equipment','装置')]},
  sapporo: {scope:text('Город Саппоро','Sapporo city','札幌市'),tags:[text('IT','IT','IT'),text('Искусственный интеллект','AI','AI')]},
  hiroshima: {scope:text('Регион Хиросима','Hiroshima prefecture','広島県'),tags:[text('Автопром','Automotive','自動車'),text('Судостроение','Shipbuilding','造船'),text('Полупроводники','Semiconductors','半導体')]},
};
export function visualFor(region: WorkRegion) { return regionVisuals[region.id as keyof typeof regionVisuals]; }
export function photoFor(region: WorkRegion) {
  return credits[region.id] ? `/map-assets/cities/${region.cityId}.jpg` : `/assets/images/travel/${region.cityId}-card.webp`;
}
export function RegionPhoto({ region }: { region: WorkRegion }) {
  const [failed,setFailed] = useState(false);
  return <span className="wr-photo">{failed ? <WorkIcon field={region.fields[0] ?? 'other'}/> : <img src={photoFor(region)} alt="" width="88" height="80" loading="lazy" decoding="async" onError={() => setFailed(true)}/>}</span>;
}
export function RegionPhotoCredit({ region, language }: { region: WorkRegion; language: Language }) {
  const photo = credits[region.id];
  return photo ? <small className="wr-photo-credit">{text('Фото (кадрирование)', 'Photo (cropped)', '写真（トリミング）')[language]}: <a href={photo.source} target="_blank" rel="noopener noreferrer">{photo.author}</a> · <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer">{photo.license}</a></small> : null;
}
