/** @jsxRuntime classic */
/** @jsx React.createElement */
/** @jsxFrag Contents */
import type * as React from 'react';
import type { TripCalculatorRuntime } from './calculator';
import type { LandingState,LandingPresentation } from './landing-binding';
import { landingCopy } from './landing-copy';
import type {TravelFrameData} from './frame-data';

const Contents=({children}:{children?:React.ReactNode})=>children;

export function renderInitialLanding(React:Pick<TripCalculatorRuntime,'createElement'>,data:TravelFrameData['landing'],modeFlags?:LandingState['modeFlags']){
  const noop=()=>{},state:LandingState={...data,mode:'',posterFallback:false,modeFlags:modeFlags??{build:{disabled:false,hidden:false,inert:false},routes:{disabled:false,hidden:false,inert:false}},posterRef:noop,posterCheck:noop,modeRef:noop,chooseMode:noop,activate:noop};
  return{content:renderTravelLandingContent(React,state),modeLabel:data.dictionary.travelPlannerAria,shortcutsLabel:landingCopy.shortcuts[0]};
}

/** Complete authored section children for both direct/SSR and portal trees. */
export function renderTravelLandingContent(React:Pick<TripCalculatorRuntime,'createElement'>,s:LandingState) {
  const dictionary=s.dictionary, c=(key:keyof typeof landingCopy)=>landingCopy[key][{ru:0,en:1,jp:2}[s.language]];
  const icon=(name:string)=><svg className="tl-icon" aria-hidden="true"><use href={`#${name}`}/></svg>;
  const copy=(key:keyof typeof landingCopy)=><span data-travel-copy={key}>{c(key)}</span>;
  return {hero:<>
    <img className="tl-hero-art" src="assets/images/home/japan-dusk-v1.webp" width="1536" height="1024" alt="" fetchPriority="high" decoding="async"/>
    <div className="container tl-hero-inner"><div className="tl-hero-copy">
      <p className="tl-eyebrow" data-travel-copy="eyebrow">{c('eyebrow')}</p><h1 id="travelLandingTitle" data-travel-copy="title">{c('title')}</h1>
      <p className="tl-hero-text" data-travel-copy="intro">{c('intro')}</p>
      <nav className="tl-hero-actions" aria-label={dictionary.travelPlannerAria}>
        <a className="btn tl-primary" href="#travelPlanner">{icon('tl-map')}<span>{dictionary.uiTravelPlan}</span><span aria-hidden="true">→</span></a>
        <a className="btn tl-secondary" href="#tripBudgetCalculator">{icon('tl-budget')}{copy('budgetAction')}</a>
        <a className="btn tl-secondary" href="account.html#saved">{icon('tl-heart')}<span>{dictionary.uiSaved}</span></a>
      </nav></div>
      <p className="tl-hero-aside" data-travel-copy="aside" aria-hidden="true">{c('aside')}</p>
      <div className="tl-stamp" aria-hidden="true"><span lang="ja">日本</span><p data-travel-copy="stamp">{c('stamp')}</p></div>
    </div>
  </>,planning:<div>
    <p className="tl-eyebrow" data-travel-copy="planning">{c('planning')}</p><h2>{dictionary.travelPlannerTitle}</h2><p className="section-text">{dictionary.travelPlannerText}</p>
  </div>,modes:<>{(['build','routes'] as const).map(mode=><button key={mode} className={`travel-mode-card${s.mode===mode?' is-active':''}`} type="button"
    data-travel-target={mode==='build'?'buildTripSection':'readyRoutes'} aria-controls={`${mode==='build'?'buildTripSection':'readyRoutes'} travelMapSection`} aria-expanded={s.mode===mode}
    aria-labelledby={mode==='build'?'travelBuildTitle':'travelRoutesTitle'} aria-describedby={mode==='build'?'travelBuildText':'travelRoutesText'}
    disabled={s.modeFlags[mode].disabled} hidden={s.modeFlags[mode].hidden} inert={s.modeFlags[mode].inert} ref={node=>s.modeRef(mode,node)} onClick={e=>s.chooseMode(e.currentTarget,mode)}>
    <span className="travel-mode-image" aria-hidden="true"><img src={`assets/images/travel/${mode==='build'?'kyoto':'tokyo'}-card.webp`} width="1200" height="800" alt="" loading="lazy" decoding="async"/>
      <span className="tl-mode-badge">{icon(mode==='build'?'tl-compass':'tl-pin')}</span><span className="tl-mode-number">{mode==='build'?'01':'02'}</span></span>
    <span className="travel-mode-content"><strong id={mode==='build'?'travelBuildTitle':'travelRoutesTitle'}>{dictionary[mode==='build'?'buildTripCardTitle':'readyRoutesCardTitle']}</strong>
      <span id={mode==='build'?'travelBuildText':'travelRoutesText'}>{dictionary[mode==='build'?'buildTripCardText':'readyRoutesCardText']}</span>
      <span className="tl-card-arrow" aria-hidden="true">{icon('tl-arrow')}</span><span className="tl-tags" aria-hidden="true">{(mode==='build'?['cities','seasons','pins','flexible'] as const:['routes','estimate','tips'] as const).map(key=><span key={key} data-travel-copy={key}>{c(key)}</span>)}</span>
    </span>
  </button>)}</>,video:<>
    <div className="tl-video-copy"><p className="tl-eyebrow" data-travel-copy="videoEyebrow">{c('videoEyebrow')}</p><h2 id="travelVideoTitle" data-travel-copy="videoTitle">{c('videoTitle')}</h2>
      <p data-travel-copy="videoText">{c('videoText')}</p><a className="btn tl-primary" href="videos.html?topic=travel"><svg className="tl-icon tl-play-icon" aria-hidden="true"><use href="#tl-play"/></svg><span>{dictionary.videoTravelOpen}</span></a></div>
    <a className="tl-video-cover" href="videos.html?topic=travel#when-to-travel" aria-labelledby="travelVideoCaption"><span className="tl-video-media">
      <img data-travel-video-poster="" src={`https://i.ytimg.com/vi/L6GhfrR2G1A/${s.posterFallback?'hqdefault':'maxresdefault'}.jpg`} width="1280" height="720" alt="" referrerPolicy="no-referrer" loading="lazy" decoding="async" ref={s.posterRef} onError={e=>s.posterCheck(e.currentTarget,true)} onLoad={e=>s.posterCheck(e.currentTarget,false)}/>
      <span className="tl-video-play" aria-hidden="true"><svg className="tl-icon tl-play-icon"><use href="#tl-play"/></svg></span></span><span id="travelVideoCaption" data-travel-copy="videoCaption">{c('videoCaption')}</span></a>
  </>,shortcuts:<>
    <a href="#tripBudgetCalculator">{icon('tl-plane')}{copy('flights')}</a><a href="#tripBudgetCalculator">{icon('tl-house')}{copy('stay')}</a>
    <a href="#readyRoutes" onClick={e=>s.activate(e,'routes')}>{icon('tl-train')}{copy('transport')}</a>
    <a href="#buildTripSection" data-travel-build-link="" onClick={e=>s.activate(e,'build')}>{icon('tl-camera')}{copy('places')}</a>
    <a href="travel.html?route=food-night#readyRoutes">{icon('tl-food')}{copy('food')}</a><a href="services.html">{icon('tl-bag')}{copy('services')}</a>
  </>};
}
export type LandingContent=ReturnType<typeof renderTravelLandingContent>;

/** Routing only: the visible sections above have one implementation. */
export function renderTravelLanding(React:TripCalculatorRuntime,s:LandingPresentation):React.ReactNode {
  const parts=renderTravelLandingContent(React,s);
  return (Object.keys(parts) as (keyof LandingContent)[]).map(key=>React.createPortal(parts[key],s.hosts[key],`landing-${key}`));
}
