import type { MessageKey } from './lib/i18n';

export const pageConfig = {
  life: {file:'life.html',bodyClass:'site-refresh life-page',title:'pageTitleHome',description:'metaDescriptionHome',styles:[],metadata:{
    ru:{title:'Япония на каждый день — Japan Start Guide',description:'Простые рецепты, японские продукты, меню ужинов на неделю и расчёт списка покупок. Помощник для жизни после переезда.'},
    en:{title:'Japan, every day — Japan Start Guide',description:'Simple recipes, Japanese ingredients, weekly dinner menus and a shopping basket calculator for life after moving.'},
    jp:{title:'日本の毎日を、もっと身近に — Japan Start Guide',description:'簡単なレシピ、基本の食材、1週間の夕食献立と買い物リストの計算。来日後の生活をサポートします。'},
  }},
  guide: { file: 'guide.html', bodyClass: 'site-refresh guide-page', title: 'pageTitleGuide', description: 'metaDescriptionGuide', styles: [] },
  home: { file: 'index.html', bodyClass: 'site-refresh index-page', title: 'pageTitleHome', description: 'metaDescriptionHome', styles: ['home-start.css', 'home-design.css?v=home-reference-v1'] },
  services: { file: 'services.html', bodyClass: 'site-refresh services-page', title: 'pageTitleServices', description: 'metaDescriptionServices', styles: [] },
  videos: { file: 'videos.html', bodyClass: 'videos-page site-refresh', title: 'pageTitleVideos', description: 'metaDescriptionVideos', styles: ['videos.css?v=videos-v1'] },
} as const satisfies Record<string, { file: string; bodyClass: string; title: MessageKey; description: MessageKey; styles: readonly string[];metadata?:Readonly<Record<'ru'|'en'|'jp',{title:string;description:string}>> }>;
export type Page = keyof typeof pageConfig;
export function isPage(value: unknown): value is Page {
  return typeof value === 'string' && Object.hasOwn(pageConfig, value);
}
