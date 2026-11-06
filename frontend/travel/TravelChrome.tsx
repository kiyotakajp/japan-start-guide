import type { TripCalculatorRuntime } from './calculator';
import { renderSiteHeader } from '../components/SiteHeaderView';
import { renderSiteFooter } from '../components/SiteFooterView';
import type { HeaderPreferences,HeaderOptions } from '../components/SiteHeaderView';
import type { FooterCopyKey } from '../components/SiteFooterView';
import type { SiteHeaderController } from '../components/site-header-controller';
export type DocumentChromeRuntime=Pick<TripCalculatorRuntime,'createElement'|'createPortal'|'joinTravelTree'>;
export function renderTravelChrome(runtime:DocumentChromeRuntime,headerHost:HTMLElement,footerHost:HTMLElement,prefs:HeaderPreferences,
  footerText:(key:FooterCopyKey)=>string,controller:SiteHeaderController,options:HeaderOptions={page:'travel.html'}) {
  return [runtime.createPortal(renderSiteHeader(runtime,options,prefs,controller.snapshot(),controller,true),options.legacyMetadata?headerHost.ownerDocument.body:headerHost,'travel-header'),
    runtime.createPortal(renderSiteFooter(runtime,footerText,false,options.legacyMetadata),options.legacyMetadata?footerHost.ownerDocument.body:footerHost,'travel-footer')];
}
