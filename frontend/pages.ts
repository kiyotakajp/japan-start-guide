import type { MessageKey } from './lib/i18n';

export const pageConfig = {
  guide: { file: 'guide.html', bodyClass: 'site-refresh guide-page', title: 'pageTitleGuide', description: 'metaDescriptionGuide', styles: [] },
  home: { file: 'index.html', bodyClass: 'site-refresh index-page', title: 'pageTitleHome', description: 'metaDescriptionHome', styles: ['home-start.css', 'home-design.css?v=home-reference-v1'] },
  services: { file: 'services.html', bodyClass: 'site-refresh services-page', title: 'pageTitleServices', description: 'metaDescriptionServices', styles: [] },
  videos: { file: 'videos.html', bodyClass: 'videos-page site-refresh', title: 'pageTitleVideos', description: 'metaDescriptionVideos', styles: ['videos.css?v=videos-v1'] },
} as const satisfies Record<string, { file: string; bodyClass: string; title: MessageKey; description: MessageKey; styles: readonly string[] }>;
export type Page = keyof typeof pageConfig;
export function isPage(value: unknown): value is Page {
  return typeof value === 'string' && Object.hasOwn(pageConfig, value);
}
