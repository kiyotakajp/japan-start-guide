import { usePreferences } from '../lib/i18n';

export function SiteFooter() {
  const { t } = usePreferences();
  return <footer className="footer"><div className="container site-footer-inner">
    <a className="site-footer-brand" href="index.html">Japan Start Guide</a>
    <p>{t('uiFooterNote')}</p>
    <nav aria-label={t('uiFooterNav')}>
      <a href="guide.html">{t('navGuide')}</a>
      <a href="index.html#contacts">{t('navContacts')}</a>
      <a href="https://www.youtube.com/@muss0n" target="_blank" rel="noopener noreferrer">YouTube ↗</a>
    </nav><span>© 2026</span>
  </div></footer>;
}
