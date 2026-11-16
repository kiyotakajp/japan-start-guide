import type { ReactNode } from 'react';
import { usePreferences } from '../lib/i18n';
import { guideCopy } from '../guide/copy';
import { homeCopy } from './home-copy';
import {AudienceGateway} from '../life/AudienceGateway';

const icons = {
  study: <><path d="m2 9 10-5 10 5-10 5L2 9Zm4 2v6c4 3 8 3 12 0v-6M22 9v7" /></>,
  work: <><rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3M3 12c6 3 12 3 18 0M12 12v4"/></>,
  map: <><path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Zm6-2v16m6-14v16"/></>,
  shield: <><path d="m12 3 8 3v5c0 5-8 10-8 10S4 16 4 11V6l8-3Z"/><path d="m8 11 3 3 5-6"/></>,
  people: <><circle cx="9" cy="7" r="3"/><path d="M3 21v-4a6 6 0 0 1 12 0v4m1-17a3 3 0 0 1 0 6m2 4a5 5 0 0 1 3 5v2"/></>,
  list: <><path d="M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1"/></>,
  compass: <><circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5L16 8Z"/></>,
  check: <><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></>,
  play: <><circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4V8Z"/></>,
  heart: <path d="M20.5 5.5c-3-3-6-1-8.5 1.5C9.5 4.5 6.5 2.5 3.5 5.5-1 10 7 17 12 21c5-4 13-11 8.5-15.5Z"/>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
} satisfies Record<string, ReactNode>;
function Icon({ name }: { name: keyof typeof icons }) {
  return <svg className="home-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>;
}
function fallbackVideoPreview(image: HTMLImageElement) {
  if (image.src.endsWith('/maxresdefault.jpg')) image.src = 'https://i.ytimg.com/vi/PptECX9lbSs/hqdefault.jpg';
}

export function HomePage() {
  const { t, language } = usePreferences();
  const c = homeCopy[language];
  const guide = guideCopy[language];
  const title = t('heroTitle');
  const firstWordEnd = language === 'jp' ? 2 : title.indexOf(' ');
  const paths = [
    { type: 'study', href: 'move.html#study', image: 'assets/images/route-goals/study-v1.webp', title: t('pathStudyTitle'), text: t('pathStudyText'), link: t('pathStudyBtn') },
    { type: 'work', href: 'move.html#work', image: 'assets/images/travel/tokyo-card.webp', title: t('pathWorkTitle'), text: t('pathWorkText'), link: t('pathWorkBtn') },
    { type: 'map', href: 'travel.html', image: 'assets/images/travel/kyoto-card.webp', title: t('pathTravelTitle'), text: t('pathTravelText'), link: t('pathTravelBtn') },
  ] as const;
  return <main id="siteMain" className="home-redesign" tabIndex={-1}>
    <section className="home-hero" aria-labelledby="homeTitle">
      <img className="home-hero-art" src="assets/images/home/japan-dusk-v1.webp" width="1536" height="1024" alt="" fetchPriority="high" decoding="async"/>
      <div className="container home-hero-content">
        <div className="home-hero-copy">
          <h1 id="homeTitle"><span>{title.slice(0, firstWordEnd)}</span>{title.slice(firstWordEnd)}</h1>
          <p className="home-hero-text">{t('heroText')}</p>
          <div className="home-actions">
            <a className="btn btn-primary home-primary" href="personal-route.html" aria-describedby="homeRouteHint homeRouteNote">{t('heroBtnStart')}<Icon name="arrow"/></a>
            <a className="btn home-secondary" href="#paths">{c.learn}</a>
          </div>
          <p className="home-hero-note" id="homeRouteNote">{t('homeRouteNote')}</p>
        </div>
        <ul className="home-trust">{(['study', 'shield', 'people'] as const).map((icon, i) => <li key={icon}><Icon name={icon}/><span>{c.trust[i]}</span></li>)}</ul>
      </div>
    </section>
    <AudienceGateway/>
    <section className="container home-plan home-panel" aria-labelledby="homePlanTitle">
      <div className="home-plan-copy"><p className="home-eyebrow">{t('homeRouteTitle')}</p><h2 id="homePlanTitle">{c.planTitle}</h2><p id="homeRouteHint">{t('homeRouteHint')}</p></div>
      <ol className="home-plan-steps">{c.steps.map(([heading, text], i) => <li key={heading}>
        <div className="home-step-symbol"><span className="home-step-number">{i + 1}</span><Icon name={(['list', 'compass', 'check'] as const)[i]!}/></div><strong>{heading}</strong><p>{text}</p>
      </li>)}</ol>
      <div className="home-plan-action"><a className="btn btn-primary home-primary" href="personal-route.html">{c.start}<Icon name="arrow"/></a><a className="home-text-link" href="map.html">{t('homeMapLink')}</a></div>
    </section>
    <section className="container home-paths" id="paths" aria-labelledby="homePathsTitle">
      <div className="home-section-heading"><div><p className="home-eyebrow">{c.pathsKicker}</p><h2 id="homePathsTitle">{c.pathsTitle}</h2></div><p>{c.pathsNote}</p></div>
      <div className="home-path-grid">{paths.map(path => <a className={`home-path home-path-${path.type}`} href={path.href} key={path.type}>
        <img src={path.image} width="768" height="512" alt="" loading="lazy" decoding="async"/>
        <div className="home-path-content"><Icon name={path.type}/><div><h3>{path.title}</h3><p>{path.text}</p><span>{path.link}</span></div></div>
      </a>)}</div>
    </section>
    <section className="container home-guide home-panel" aria-labelledby="homeGuideTitle">
      <div><p className="home-eyebrow">{c.guideKicker}</p><h2 id="homeGuideTitle">{c.guideTitle}</h2><p>{c.guideText}</p></div>
      <a className="btn btn-primary home-primary" href="guide.html">{guide.open}<Icon name="arrow"/></a>
      <div className="home-guide-decoration" aria-hidden="true"><span lang="ja">知る<br/>旅する<br/>始める</span></div>
    </section>
    <section className="container home-video" aria-labelledby="homeVideoTitle">
      <a href="videos.html#student-budget" className="ui-video-preview home-video-preview" aria-label={t('uiVideoImage')}>
        <img src="https://i.ytimg.com/vi/PptECX9lbSs/maxresdefault.jpg" width="1280" height="720" alt={t('uiVideoImage')} loading="lazy" decoding="async" onError={event => fallbackVideoPreview(event.currentTarget)} onLoad={event => { if (event.currentTarget.naturalWidth > 0 && event.currentTarget.naturalWidth <= 120) fallbackVideoPreview(event.currentTarget); }}/>
        <span className="ui-preview-play" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" focusable="false"><path d="M8 5v14l11-7Z"/></svg></span><span className="ui-preview-caption">{t('uiVideoCaption')}</span>
      </a>
      <div><p className="home-eyebrow">MAX IN JAPAN</p><h2 id="homeVideoTitle">{t('uiVideoTitle')}</h2><p>{t('uiVideoText')}</p><a className="btn btn-primary home-primary" href="videos.html">{t('uiVideoLink')}</a></div>
      <ul className="home-video-benefits">{(['play', 'list', 'heart'] as const).map((icon, i) => <li key={icon}><Icon name={icon}/><span>{c.videoFeatures[i]}</span></li>)}</ul>
    </section>
    <section className="container home-account home-panel" aria-labelledby="homeAccountTitle">
      <div className="home-account-copy"><p className="home-eyebrow">{c.accountKicker}</p><h2 id="homeAccountTitle">{c.accountTitle}</h2><p>{t('uiAccountText')}</p><a className="btn btn-primary home-primary" href="account.html">{t('uiAccountButton')}</a></div>
      <figure className="home-account-demo"><figcaption>{c.demo}</figcaption><div className="home-demo-body">
        <div className="home-demo-nav" aria-hidden="true"><b>Japan Start Guide.</b><span className="is-active"><Icon name="list"/>{c.demoPlan}</span><span><Icon name="heart"/>{c.demoSaved}</span><span><Icon name="work"/>{c.demoBudget}</span></div>
        <div className="home-demo-plan"><div className="home-demo-title"><strong>{c.demoPlan}</strong><small>{c.demoProgress}</small></div><div className="home-demo-progress" aria-hidden="true"><span/></div><ul>{c.tasks.map((task, i) => <li key={task}><span className={i < 2 ? 'is-done' : ''} aria-hidden="true">{i < 2 ? '✓' : ''}</span>{task}</li>)}</ul></div>
        <div className="home-demo-photo"><p>{c.smallStep}</p></div>
      </div></figure>
    </section>
    <section className="container home-about" id="project">
      <details><summary>{t('uiAboutKicker')} · {t('videoTitle')}</summary><p>{t('videoText')}</p><p>{t('videoPlaceholder')}</p><ul>{(['projectPoint1','projectPoint2','projectPoint3','projectPoint4'] as const).map(key => <li key={key}>{t(key)}</li>)}</ul></details>
      <div className="home-contacts" id="contacts"><h2>{t('contactsTitle')}</h2><p>{t('contactsText')}</p><div>
        <a href="https://www.youtube.com/@muss0n" target="_blank" rel="noopener noreferrer">YouTube ↗</a><a href="https://t.me/Russiatojapan" target="_blank" rel="noopener noreferrer">Telegram ↗</a><a href="https://github.com/kiyotakajp" target="_blank" rel="noopener noreferrer">GitHub ↗</a><a href="mailto:khek.khek123@gmail.com">Email ↗</a>
      </div></div>
    </section>
  </main>;
}
