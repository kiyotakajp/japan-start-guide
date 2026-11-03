import type { TripCalculatorRuntime } from './calculator';
import { renderSiteHeader } from '../components/SiteHeaderView';
import { renderSiteFooter } from '../components/SiteFooterView';
import type { HeaderPreferences } from '../components/SiteHeaderView';
import type { FooterCopyKey } from '../components/SiteFooterView';
import type { SiteHeaderController } from '../components/site-header-controller';
export function renderTravelChrome(runtime:TripCalculatorRuntime,headerHost:HTMLElement,footerHost:HTMLElement,prefs:HeaderPreferences,
  footerText:(key:FooterCopyKey)=>string,controller:SiteHeaderController) {
  return [runtime.createPortal(renderSiteHeader(runtime,{page:'travel.html'},prefs,controller.snapshot(),controller,true),headerHost,'travel-header'),
    runtime.createPortal(renderSiteFooter(runtime,footerText,false),footerHost,'travel-footer')];
}
