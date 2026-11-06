/** @jsxRuntime classic */
/** @jsx React.createElement */
/** @jsxFrag Contents */
import type * as ReactTypes from 'react';
import type { Language } from '../lib/i18n';
import type { HeaderState, SiteHeaderController } from './site-header-controller';
export const headerLinks = [
  {href:'index.html',key:'navHome'}, {href:'move.html',key:'navMove'}, {href:'map.html',key:'navMap'},
  {href:'travel.html',key:'navTravel'}, {href:'guide.html',key:'navGuide'}, {href:'videos.html',key:'navVideos'},
  {href:'services.html',key:'navServices'}, {href:'account.html',key:'navAccount'},
] as const;
export const headerCopyKeys = ['uiSkip','uiMenu','uiCloseMenu','uiNavigation','uiLanguage','themeToggleLabel',...headerLinks.map(link=>link.key)] as const;
export type HeaderCopyKey = typeof headerCopyKeys[number];
export interface HeaderOptions { page:string;skipTarget?:string;rootLinks?:boolean;studyLinks?:{map:string;catalogue:string};legacyMetadata?:boolean;guideMetadata?:boolean }
export interface HeaderPreferences {
  language:Language;theme:'light'|'dark';t:(key:HeaderCopyKey)=>string;
  setLanguage:(language:Language)=>void;toggleTheme:()=>void;
}
type Renderer = Pick<typeof ReactTypes,'createElement'>;
const Contents=({children}:{children?:ReactTypes.ReactNode})=>children;
/** Pure JSX shared with the document-level travel tree; imports no dictionary or React runtime. */
export function renderSiteHeader(React:Renderer,options:HeaderOptions,prefs:HeaderPreferences,state:HeaderState,controller:SiteHeaderController,owned=false):ReactTypes.ReactNode {
  const {page,skipTarget='siteMain',rootLinks=false,studyLinks,legacyMetadata=false,guideMetadata=true}=options,{t,language,theme}=prefs;
  const metadata=(key:HeaderCopyKey)=>legacyMetadata?key:undefined;
  const href=(file:string)=>studyLinks && file==='map.html'?studyLinks.map:studyLinks && file==='move.html'?studyLinks.catalogue:rootLinks?`/${file}`:file;
  return <>
    <a className="site-skip-link" href={`#${skipTarget}`} data-travel-chrome-owned={legacyMetadata?'':undefined} data-i18n={metadata('uiSkip')} onClick={event=>{
      if(page!=='guide.html')return;const target=event.currentTarget.ownerDocument.getElementById(skipTarget);if(!target)return;
      event.preventDefault();target.focus({preventScroll:true});target.scrollIntoView({block:'start'});
    }}>{t('uiSkip')}</a>
    <header ref={controller.headerRef} data-travel-chrome-owned={owned?'':undefined}
      className={`header${state.ready?' menu-ready':''}${state.open?' is-menu-open':''}${state.scrolled?' is-scrolled':''}`} onKeyDown={controller.keyDown} onBlur={controller.blur}>
      <div className="container header-inner">
        <a className="logo" href={href('index.html')}>Japan Start Guide<span className="site-brand-dot" aria-hidden="true">.</span></a>
        <button ref={controller.toggleRef} className="site-menu-toggle" type="button" aria-controls="siteNavigation" aria-expanded={state.open} onClick={controller.toggleMenu}>
          <span data-i18n={metadata(state.open?'uiCloseMenu':'uiMenu')}>{t(state.open?'uiCloseMenu':'uiMenu')}</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
        </button>
        <nav className="nav" id="siteNavigation" aria-label={t('uiNavigation')} data-i18n-aria-label={metadata('uiNavigation')}>
          {headerLinks.map(link=><a key={link.href} href={href(link.href)} data-i18n={legacyMetadata&&(link.key!=='navGuide'||guideMetadata)?link.key:undefined} className={link.href===page?'active':undefined} aria-current={link.href===page?'page':undefined} onClick={controller.close}>{t(link.key)}</a>)}
        </nav>
        <div className="header-controls"><div className="lang-buttons" role="group" aria-label={t('uiLanguage')} data-i18n-aria-label={metadata('uiLanguage')}>
          {(['ru','en','jp'] as const).map(code=><button key={code} className={`lang-btn${language===code?' active':''}`} data-lang={code} type="button"
            aria-label={{ru:'Русский',en:'English',jp:'日本語'}[code]} aria-pressed={language===code} onClick={()=>prefs.setLanguage(code)}>{code.toUpperCase()}</button>)}
        </div><button className="theme-toggle" type="button" data-theme={theme} aria-label={t('themeToggleLabel')} title={t('themeToggleLabel')} data-i18n-aria-label={metadata('themeToggleLabel')} data-i18n-title={metadata('themeToggleLabel')} aria-pressed={legacyMetadata?undefined:theme==='dark'} onClick={prefs.toggleTheme}><span className="site-sr-only" data-i18n={metadata('themeToggleLabel')}>{t('themeToggleLabel')}</span></button></div>
      </div>
    </header>
  </>;
}
