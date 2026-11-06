import {bindTravelChrome} from '../travel/chrome';
import type {DocumentChromeRuntime} from '../travel/TravelChrome';
import type {LegacyI18n} from '../preferences/legacy';
import {availableTravelControl} from '../travel/controls';
import {headerLinks} from './SiteHeaderView';

type Host=Window & typeof globalThis & {
 appI18n?:LegacyI18n;JSGMoveView?:DocumentChromeRuntime;JSGTravelView?:DocumentChromeRuntime;
 JSGRouteLanguages?:{housingReactRuntime?:{documentChromeRuntime?:DocumentChromeRuntime}};
 JSGAccountReact?:{documentChromeRuntime?:DocumentChromeRuntime};
};
/** The stable classic URL borrows the page's loaded React module instances.
 * This facade includes no React/ReactDOM, dictionary or preference writer. */
export function mountDocumentChrome(doc:Document,win:Host){
 if(win.document!==doc||doc.querySelector('#react-root'))return null;
 const header=doc.querySelector('.site-refresh .header');
 if(header?.hasAttribute("data-travel-chrome-owned"))return null;
 const page=win.location.pathname.split('/').pop()?.toLowerCase();
 if(page!=='personal-route.html'&&!headerLinks.some(link=>link.href===page))return null;
 const runtime=win.JSGMoveView??win.JSGTravelView??win.JSGRouteLanguages?.housingReactRuntime?.documentChromeRuntime??win.JSGAccountReact?.documentChromeRuntime;
 if(!runtime||typeof runtime.createElement!=='function'||typeof runtime.createPortal!=='function'||typeof runtime.joinTravelTree!=='function'||!win.appI18n)return null;
 const api=win.appI18n;
 const control=(selector:string,action:()=>void)=>{const button=doc.querySelector<HTMLElement>('.header '+selector);if(button&&availableTravelControl(button))action();};
 return bindTravelChrome(doc,{language:api.getLanguage,translate:api.t,
  setLanguage:language=>control(`[data-lang="${language}"]`,()=>api.changeLanguage(language)),
  toggleTheme:()=>control('.theme-toggle',api.toggleTheme),
  // Preserve direct body children: legacy footer-flex selectors depend on that
  // relationship. Move only complete React-owned siblings, never their content.
  afterPaint(headerHost,footerHost){
   const skip=doc.querySelector('.site-skip-link[data-travel-chrome-owned]'),header=doc.querySelector('.header[data-travel-chrome-owned]'),footer=doc.querySelector('.footer[data-travel-chrome-owned]');
   if(skip&&header&&headerHost.previousElementSibling!==header)headerHost.before(skip,header);
   if(footer&&footerHost.previousElementSibling!==footer)footerHost.before(footer);
  }},runtime,{
  page:page!,skipTarget:page==='account.html'?'accountMain':'siteMain',legacyMetadata:true,
  guideMetadata:Boolean(doc.querySelector('.header .nav a[href="guide.html"][data-i18n]')),
 });
}
mountDocumentChrome(document,window as Host);
