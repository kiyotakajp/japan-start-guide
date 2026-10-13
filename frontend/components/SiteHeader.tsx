import { useEffect, useRef, useState } from 'react';
import { usePreferences } from '../lib/i18n';
import type { MessageKey } from '../lib/i18n';

const links: readonly { href: string; key: MessageKey }[] = [
  { href: 'index.html', key: 'navHome' },
  { href: 'move.html', key: 'navMove' },
  { href: 'map.html', key: 'navMap' },
  { href: 'travel.html', key: 'navTravel' },
  { href: 'guide.html', key: 'navGuide' },
  { href: 'videos.html', key: 'navVideos' },
  { href: 'services.html', key: 'navServices' },
  { href: 'account.html', key: 'navAccount' },
];

export function SiteHeader({ page, skipTarget = 'siteMain', rootLinks = false, studyLinks }: { page: string; skipTarget?: string; rootLinks?: boolean; studyLinks?: { map: string; catalogue: string } }) {
  const { language, theme, setLanguage, toggleTheme, t } = usePreferences();
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const scrollState = useRef(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const pointerActive = useRef(false);
  const href = (file: string) => studyLinks && file === 'map.html' ? studyLinks.map : studyLinks && file === 'move.html' ? studyLinks.catalogue : rootLinks ? `/${file}` : file;

  useEffect(() => {
    setReady(true);
    const close = () => setOpen(false);
    const click = (event: MouseEvent) => {
      if (event.target instanceof Node && !header.current?.contains(event.target)) close();
    };
    const down = () => { pointerActive.current = true; };
    const up = () => { pointerActive.current = false; };
    const media = window.matchMedia('(max-width: 1240px)');
    const syncScroll = () => {
      const next = window.scrollY > 16;
      if (next === scrollState.current) return;
      scrollState.current = next;
      setScrolled(next);
    };
    syncScroll();
    window.addEventListener('scroll', syncScroll, { passive: true });
    document.addEventListener('click', click);
    document.addEventListener('pointerdown', down, true);
    document.addEventListener('pointerup', up, true);
    document.addEventListener('pointercancel', up, true);
    media.addEventListener('change', close);
    return () => {
      document.removeEventListener('click', click);
      document.removeEventListener('pointerdown', down, true);
      document.removeEventListener('pointerup', up, true);
      document.removeEventListener('pointercancel', up, true);
      media.removeEventListener('change', close);
      window.removeEventListener('scroll', syncScroll);
    };
  }, []);

  return <>
    <a className="site-skip-link" href={`#${skipTarget}`} onClick={event => {
      // Guide hashes identify articles; skipping navigation must not replace them.
      if (page !== 'guide.html') return;
      const target = document.getElementById(skipTarget);
      if (!target) return;
      event.preventDefault(); target.focus({ preventScroll: true }); target.scrollIntoView({ block: 'start' });
    }}>{t('uiSkip')}</a>
    <header ref={header} className={`header${ready ? ' menu-ready' : ''}${open ? ' is-menu-open' : ''}${scrolled ? ' is-scrolled' : ''}`}
      onKeyDown={event => {
        if (event.key === 'Escape' && open) {
          event.preventDefault(); setOpen(false); toggle.current?.focus();
        }
      }}
      onBlur={event => {
        if (!pointerActive.current && event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}>
      <div className="container header-inner">
        <a className="logo" href={href('index.html')}>Japan Start Guide<span className="site-brand-dot" aria-hidden="true">.</span></a>
        <button ref={toggle} className="site-menu-toggle" type="button" aria-controls="siteNavigation" aria-expanded={open} onClick={() => setOpen(value => !value)}>
          <span>{t(open ? 'uiCloseMenu' : 'uiMenu')}</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
        <nav className="nav" id="siteNavigation" aria-label={t('uiNavigation')}>
          {links.map(link => <a key={link.href} href={href(link.href)} className={link.href === page ? 'active' : undefined} aria-current={link.href === page ? 'page' : undefined} onClick={() => setOpen(false)}>{t(link.key)}</a>)}
        </nav>
        <div className="header-controls">
          <div className="lang-buttons" role="group" aria-label={t('uiLanguage')}>
            {(['ru', 'en', 'jp'] as const).map(code => <button key={code} className={`lang-btn${language === code ? ' active' : ''}`} data-lang={code} type="button" aria-label={{ ru: 'Русский', en: 'English', jp: '日本語' }[code]} aria-pressed={language === code} onClick={() => setLanguage(code)}>{code.toUpperCase()}</button>)}
          </div>
          <button className="theme-toggle" type="button" data-theme={theme} aria-label={t('themeToggleLabel')} title={t('themeToggleLabel')} aria-pressed={theme === 'dark'} onClick={toggleTheme}><span className="site-sr-only">{t('themeToggleLabel')}</span></button>
        </div>
      </div>
    </header>
  </>;
}
