import { useLayoutEffect } from 'react';
import type { PropsWithChildren } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SiteHeader } from './components/SiteHeader';
import { SiteFooter } from './components/SiteFooter';
import { PreferencesProvider, usePreferences } from './lib/i18n';
import { pageConfig } from './pages';
import type { Page } from './pages';

function Metadata({ page }: { page: Page }) {
  const { t, language } = usePreferences();
  const config=pageConfig[page],metadata='metadata' in config?config.metadata[language]:{title:t(config.title),description:t(config.description)};
  useLayoutEffect(() => {
    document.title = metadata.title;
    for (const selector of ['meta[name="description"]', 'meta[property="og:description"]', 'meta[name="twitter:description"]']) {
      document.querySelector(selector)?.setAttribute('content',metadata.description);
    }
    for (const selector of ['meta[property="og:title"]', 'meta[name="twitter:title"]']) {
      document.querySelector(selector)?.setAttribute('content',metadata.title);
    }
  }, [page,language,metadata.title,metadata.description]);
  return null;
}

export function PageShell({ page, children }: PropsWithChildren<{ page: Page }>) {
  return <ErrorBoundary><PreferencesProvider>
    <Metadata page={page} />
    <SiteHeader page={pageConfig[page].file} />
    {children}
    <SiteFooter />
  </PreferencesProvider></ErrorBoundary>;
}
