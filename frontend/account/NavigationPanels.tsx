import {DashboardIcon} from './DashboardPanels';
import {dashboardIcons} from './dashboard-copy';
import {accountViews,viewKey} from './navigation-contract';
import type {AccountView,NavigationPresentation} from './navigation-contract';

/** The retained sidebar, page heading and notice hosts are disjoint. Icon and
 * greeting compatibility attributes remain, but no nested React roots exist. */
export function NavigationSidebar({p}:{p:NavigationPresentation}) {
 const {ports,view}=p,t=ports.t;
 const labels=(key:string)=>ports.text(t(key));
 const button=(name:AccountView,glyph:string,label=viewKey(name))=><button key={name} type="button" data-view={name} aria-current={view===name?'page':undefined} aria-controls={'view-'+name} onClick={event=>p.go(name,event.currentTarget)}><span aria-hidden="true" data-account-dashboard-owned={Object.hasOwn(dashboardIcons,name)?'':undefined}>{Object.hasOwn(dashboardIcons,name)?<DashboardIcon name={name as keyof typeof dashboardIcons}/>:glyph}</span><span data-i18n={label}>{labels(label)}</span></button>;
 return [
  <div key="brand" className="planner-brand"><span className="planner-mark" aria-hidden="true">日</span><div>Japan Start<small data-i18n="plannerSubtitle">{labels('plannerSubtitle')}</small></div></div>,
  <label key="mobile" className="account-field planner-mobile-nav"><span data-i18n="plannerNavigation">{labels('plannerNavigation')}</span><select id="plannerSectionSelect" value={view} onChange={event=>p.go(event.currentTarget.value,event.currentTarget)}>{(['overview','admissions',...accountViews.filter(name=>!['overview','admissions'].includes(name))] as AccountView[]).map(name=><option key={name} value={name} data-i18n={viewKey(name)}>{ports.plainText(t(viewKey(name)))}</option>)}</select></label>,
  <nav key="main" className="planner-nav" data-i18n-aria-label="plannerNavigation" aria-label={t('plannerNavigation')}>{button('overview','▦')}{button('saved','☆','workspaceSaved')}{button('admissions','▤')}{button('tasks','☑')}{button('budget','◴')}{button('documents','▤')}{button('profile','⚙')}</nav>,
  <details key="more" className="planner-more" id="plannerMore" open={p.more} onToggle={event=>p.toggle(event.currentTarget)}><summary data-i18n="moreTools">{labels('moreTools')}</summary><nav className="planner-nav" data-i18n-aria-label="moreTools" aria-label={t('moreTools')}>{button('housing','⌂')}{button('neighborhood','⌖')}</nav></details>,
  <div key="bottom" className="planner-sidebar-bottom"><a href="map.html" className="planner-link" data-i18n="mapExploreLink">{labels('mapExploreLink')}</a><p className="planner-sidebar-note" data-i18n="cloudStorageNote">{labels('cloudStorageNote')}</p><a href="index.html" className="planner-link" data-i18n="backToGuide">{labels('backToGuide')}</a></div>,
  <div key="art" className="dashboard-sidebar-art"><img src="assets/images/home/japan-dusk-v1.webp" width="1536" height="1024" alt="" loading="lazy"/><p data-i18n="dashboardJourney">{labels('dashboardJourney')}</p></div>
 ];
}
export function NavigationHeading({p}:{p:NavigationPresentation}) {
 const {ports,view,ready}=p,t=ports.t,user=ready?ports.user():null;
 return [
  <div key="heading"><span className="account-panel-kicker" data-i18n="plannerSubtitle">{ports.text(t('plannerSubtitle'))}</span><h1 id="plannerViewTitle" tabIndex={-1} data-i18n={p.heading?undefined:viewKey(view)}>{ports.text(p.heading?.title??t(viewKey(view)))}</h1><p id="plannerViewDescription">{ports.text(p.heading?.description??(ready?t(view+'Description',{name:user?.displayName??''}):''))}</p></div>,
  <div key="welcome" className="dashboard-welcome"><button type="button" className="planner-avatar" id="plannerAvatar" data-go-view="profile" data-i18n-aria-label="viewProfile" aria-label={t('viewProfile')} onClick={event=>p.go('profile',event.currentTarget)}>{(user?.displayName||'日').slice(0,1).toLocaleUpperCase()}</button><div><strong id="dashboardGreeting" data-account-dashboard-owned="" data-summary-root="">{ports.text(t('dashboardGreeting',{name:user?.displayName??''}))}</strong><span data-i18n="dashboardWelcome">{ports.text(t('dashboardWelcome'))}</span></div></div>
 ];
}
export function NavigationNotice({text}:{text:string}) {return text;}
