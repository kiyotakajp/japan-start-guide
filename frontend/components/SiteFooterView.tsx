/** @jsxRuntime classic */
/** @jsx React.createElement */
import type * as ReactTypes from 'react';
export const footerCopyKeys = ['uiFooterNote','uiFooterNav','navGuide','navContacts'] as const;
export type FooterCopyKey = typeof footerCopyKeys[number];
export function renderSiteFooter(React:Pick<typeof ReactTypes,'createElement'>,t:(key:FooterCopyKey)=>string,guideLink=true):ReactTypes.ReactNode {
  return <footer className="footer"><div className="container site-footer-inner">
    <a className="site-footer-brand" href="index.html">Japan Start Guide</a><p>{t('uiFooterNote')}</p>
    <nav aria-label={t('uiFooterNav')}>
      {guideLink && <a href="guide.html">{t('navGuide')}</a>}<a href="index.html#contacts">{t('navContacts')}</a>
      <a href="https://www.youtube.com/@muss0n" target="_blank" rel="noopener noreferrer">YouTube ↗</a>
    </nav><span>© 2026</span>
  </div></footer>;
}
