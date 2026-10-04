import { usePreferences } from '../lib/i18n';
import { guideCopy } from '../guide/copy';

function fallbackVideoPreview(image: HTMLImageElement) {
  if (image.src.endsWith('/maxresdefault.jpg')) image.src = 'https://i.ytimg.com/vi/PptECX9lbSs/hqdefault.jpg';
}

export function HomePage() {
  const { t, language } = usePreferences();
  const guide = guideCopy[language];
  return (
  <main id="siteMain" tabIndex={-1}>
    <section className="hero ui-home-hero">
      <div className="container ui-hero-grid">
        <div className="ui-hero-copy">
          <p className="ui-eyebrow">{t("uiHomeKicker")}</p>
          <h1>{t("heroTitle")}</h1>
          <p className="hero-text">{t("heroText")}</p>
          <div className="home-route-entry">
            <div className="home-route-heading">
              <svg className="home-route-icon" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="m16 8-2.5 5.5L8 16l2.5-5.5L16 8Z" />
              </svg>
              <p>{t("homeRouteTitle")}</p>
            </div>
            <p className="home-route-explanation" id="homeRouteHint">{t("homeRouteHint")}</p>
            <a className="btn btn-primary home-route-button" href="personal-route.html" aria-describedby="homeRouteHint homeRouteNote">
              <span>{t("heroBtnStart")}</span>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M4 12h15m-6-6 6 6-6 6" />
              </svg>
            </a>
            <p className="home-route-note" id="homeRouteNote">{t("homeRouteNote")}</p>
          </div>
          <div className="home-explore-links">
            <a href="map.html">{t("homeMapLink")}</a>
            <a href="#paths">{t("homeBrowse")}</a>
            <a href="videos.html">{t("heroBtnVideo")}</a>
          </div>
        </div>
        <figure className="ui-hero-image">
          <img src="assets/images/travel/kyoto-card.webp" width="1200" height="800" alt={t("uiHeroAlt")} fetchPriority="high" decoding="async" />
          <figcaption>{t("uiHeroCaption")}</figcaption>
        </figure>
      </div>
    </section>
    <section className="section starter-path-section" id="paths">
      <div className="container">
        <div className="ui-section-heading">
          <p className="home-guide-kicker">{t("homeGuideKicker")}</p>
          <h2>{t("pathsTitle")}</h2>
          <p className="section-text">{t("pathsText")}</p>
        </div>
        <div className="journey-grid">
          <a className="journey-card journey-card-study" href="move.html#study">
            <span className="journey-step">{t("pathStudyStep")}</span>
            <h3>{t("pathStudyTitle")}</h3>
            <p>{t("pathStudyText")}</p>
            <span className="journey-link">{t("pathStudyBtn")}</span>
          </a>
          <a className="journey-card journey-card-work" href="move.html#work">
            <span className="journey-step">{t("pathWorkStep")}</span>
            <h3>{t("pathWorkTitle")}</h3>
            <p>{t("pathWorkText")}</p>
            <span className="journey-link">{t("pathWorkBtn")}</span>
          </a>
          <a className="journey-card journey-card-travel" href="travel.html">
            <span className="journey-step">{t("pathTravelStep")}</span>
            <h3>{t("pathTravelTitle")}</h3>
            <p>{t("pathTravelText")}</p>
            <span className="journey-link">{t("pathTravelBtn")}</span>
          </a>
        </div>
        <div className="home-knowledge-link"><div><h3>{guide.title}</h3><p>{guide.homeText}</p></div><a href="guide.html">{guide.open} →</a></div>
      </div>
    </section>
    <section className="section ui-video-feature">
      <div className="container ui-feature-grid">
        <a href="videos.html#student-budget" className="ui-video-preview" aria-label={t("uiVideoImage")}>
          <img src="https://i.ytimg.com/vi/PptECX9lbSs/maxresdefault.jpg" width="1280" height="720" alt={t("uiVideoImage")} loading="lazy" decoding="async"
            onError={event => fallbackVideoPreview(event.currentTarget)}
            onLoad={event => { if (event.currentTarget.naturalWidth > 0 && event.currentTarget.naturalWidth <= 120) fallbackVideoPreview(event.currentTarget); }} />
          <span className="ui-preview-play" aria-hidden="true">
            {"▶"}
          </span>
          <span className="ui-preview-caption">{t("uiVideoCaption")}</span>
        </a>
        <div className="ui-feature-copy">
          <p className="ui-eyebrow">
            {"MAX IN JAPAN"}
          </p>
          <h2>{t("uiVideoTitle")}</h2>
          <p className="section-text">{t("uiVideoText")}</p>
          <a className="btn btn-primary" href="videos.html">{t("uiVideoLink")}</a>
        </div>
      </div>
    </section>
    <section className="section ui-account-section">
      <div className="container">
        <div className="ui-account-banner">
          <div>
            <h2>{t("uiAccountTitle")}</h2>
            <p className="section-text">{t("uiAccountText")}</p>
          </div>
          <a className="btn btn-primary" href="account.html">{t("uiAccountButton")}</a>
        </div>
      </div>
    </section>
    <section className="section ui-about-section" id="project">
      <div className="container ui-about-grid">
        <div>
          <p className="ui-eyebrow">{t("uiAboutKicker")}</p>
          <h2>{t("videoTitle")}</h2>
        </div>
        <div>
          <p className="section-text">{t("videoText")}</p>
          <details className="ui-about-details">
            <summary>{t("uiAboutMore")}</summary>
            <p>{t("videoPlaceholder")}</p>
            <ul className="project-list">
              <li>{t("projectPoint1")}</li>
              <li>{t("projectPoint2")}</li>
              <li>{t("projectPoint3")}</li>
              <li>{t("projectPoint4")}</li>
            </ul>
          </details>
        </div>
      </div>
    </section>
    <section className="section ui-contact-section" id="contacts">
      <div className="container">
        <div className="ui-section-heading">
          <h2>{t("contactsTitle")}</h2>
          <p className="section-text">{t("contactsText")}</p>
        </div>
        <div className="contact-links">
          <a className="social-link" href="https://www.youtube.com/@muss0n" target="_blank" rel="noopener noreferrer">
            <img src="assets/images/ui/social/youtube.svg" alt="" width="24" height="24" loading="lazy" />
            <span>
              {"YouTube ↗"}
            </span>
          </a>
          <a className="social-link" href="https://t.me/Russiatojapan" target="_blank" rel="noopener noreferrer">
            <img src="assets/images/ui/social/telegram.svg" alt="" width="24" height="24" loading="lazy" />
            <span>
              {"Telegram ↗"}
            </span>
          </a>
          <a className="social-link" href="https://github.com/kiyotakajp" target="_blank" rel="noopener noreferrer">
            <img src="assets/images/ui/social/github.svg" alt="" width="24" height="24" loading="lazy" />
            <span>
              {"GitHub ↗"}
            </span>
          </a>
          <a className="social-link" href="mailto:khek.khek123@gmail.com">
            <img src="assets/images/ui/social/email.svg" alt="" width="24" height="24" loading="lazy" />
            <span>
              {"Email ↗"}
            </span>
          </a>
        </div>
      </div>
    </section>
  </main>
  );
}
