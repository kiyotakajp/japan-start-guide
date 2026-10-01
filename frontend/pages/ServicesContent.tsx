import { usePreferences } from '../lib/i18n';
import type { FormEvent, MouseEvent } from 'react';
import type { MessageKey } from '../lib/i18n';
import type { ServiceId } from './services-model';

interface Props {
  selected: ServiceId | null;
  selectService: (id: ServiceId) => void;
  requestOpen: boolean;
  openRequest: (event: MouseEvent<HTMLAnchorElement>) => void;
  submit: (event: FormEvent<HTMLFormElement>) => void;
  status: MessageKey | null;
  email: string | null;
}

export function ServicesContent({ selected, selectService, requestOpen, openRequest, submit, status, email }: Props) {
  const { t } = usePreferences();
  return (
  <main id="siteMain" tabIndex={-1}>
    <section className="page-hero services-hero">
      <div className="container services-hero-grid">
        <div>
          <h1>{t("servicesPageTitle")}</h1>
          <p className="page-hero-text">{t("servicesPageText")}</p>
          <div className="services-hero-actions">
            <a href="#servicesList" className="btn btn-primary">{t("servicesHeroBtn")}</a>
            <a href="#serviceRequestForm" className="btn btn-secondary" data-service-form-link="" onClick={openRequest} aria-controls="serviceRequestForm" aria-expanded={requestOpen}>{t("servicesContactBtn")}</a>
          </div>
        </div>
        <div className="services-hero-card services-hero-card--stacked">
          <div className="services-hero-card-media">
            <img src="assets/images/services/hero-help-card.webp" alt={t("servicesHeroImageAlt")} decoding="async" fetchPriority="high" />
          </div>
          <div className="services-hero-card-body">
            <h3>{t("servicesHeroCardTitle")}</h3>
            <p>{t("servicesHeroCardText")}</p>
          </div>
        </div>
      </div>
    </section>
    <section id="servicesList" className="section services-section">
      <div className="container">
        <div className="services-head">
          <h2>{t("servicesChooseTitle")}</h2>
          <p className="section-text">{t("servicesChooseText")}</p>
        </div>
        <div className="services-grid">
          <article data-service-card="transfer" className={"service-card" + (selected === "transfer" ? ' active' : '')}>
            <div className="service-card-media">
              <img src="assets/images/services/transfer-card.webp" alt={t("serviceTransferImageAlt")} loading="lazy" decoding="async" />
            </div>
            <p className="service-kicker">{t("serviceTransferBadge")}</p>
            <h3>{t("serviceTransferTitle")}</h3>
            <p>{t("serviceTransferText")}</p>
            <div className="service-price">
              <span className="service-price-label">{t("servicePriceLabel")}</span>
              <strong className="service-price-value">{t("servicePriceValue")}</strong>
              <small className="service-price-note">{t("serviceTransferPriceNote")}</small>
            </div>
            <button className="service-more-btn" type="button" data-service-target="transfer" aria-controls="service-details-transfer" aria-expanded={selected === "transfer"} onClick={() => selectService("transfer")}>{t("serviceDetailsBtn")}</button>
          </article>
          <article data-service-card="documents" className={"service-card" + (selected === "documents" ? ' active' : '')}>
            <div className="service-card-media">
              <img src="assets/images/services/documents-card.webp" alt={t("serviceDocumentsImageAlt")} loading="lazy" decoding="async" />
            </div>
            <p className="service-kicker">{t("serviceDocumentsBadge")}</p>
            <h3>{t("serviceDocumentsTitle")}</h3>
            <p>{t("serviceDocumentsText")}</p>
            <div className="service-price">
              <span className="service-price-label">{t("servicePriceLabel")}</span>
              <strong className="service-price-value">{t("servicePriceValue")}</strong>
              <small className="service-price-note">{t("serviceDocumentsPriceNote")}</small>
            </div>
            <button className="service-more-btn" type="button" data-service-target="documents" aria-controls="service-details-documents" aria-expanded={selected === "documents"} onClick={() => selectService("documents")}>{t("serviceDetailsBtn")}</button>
          </article>
          <article data-service-card="consultation" className={"service-card" + (selected === "consultation" ? ' active' : '')}>
            <div className="service-card-media">
              <img src="assets/images/services/consultation-card.webp" alt={t("serviceConsultImageAlt")} loading="lazy" decoding="async" />
            </div>
            <p className="service-kicker">{t("serviceConsultBadge")}</p>
            <h3>{t("serviceConsultTitle")}</h3>
            <p>{t("serviceConsultText")}</p>
            <div className="service-price">
              <span className="service-price-label">{t("servicePriceLabel")}</span>
              <strong className="service-price-value">{t("servicePriceValue")}</strong>
              <small className="service-price-note">{t("serviceConsultPriceNote")}</small>
            </div>
            <button className="service-more-btn" type="button" data-service-target="consultation" aria-controls="service-details-consultation" aria-expanded={selected === "consultation"} onClick={() => selectService("consultation")}>{t("serviceDetailsBtn")}</button>
          </article>
        </div>
        <div className="service-details-area">
          <article data-service-panel="transfer" className="service-detail-panel" id="service-details-transfer" hidden={selected !== "transfer"}>
            <div className="service-detail-top">
              <span className="service-detail-icon" aria-hidden="true">
                {"🚗"}
              </span>
              <div>
                <h2>{t("serviceTransferDetailTitle")}</h2>
              </div>
            </div>
            <p className="section-text">{t("serviceTransferDetailText")}</p>
            <div className="service-detail-grid">
              <div className="service-detail-box">
                <h3>{t("serviceIncludesTitle")}</h3>
                <ul>
                  <li>{t("serviceTransferItem1")}</li>
                  <li>{t("serviceTransferItem2")}</li>
                  <li>{t("serviceTransferItem3")}</li>
                  <li>{t("serviceTransferItem4")}</li>
                  <li>{t("serviceTransferItem5")}</li>
                </ul>
              </div>
              <div className="service-detail-box service-note-box">
                <h3>{t("serviceGoodForTitle")}</h3>
                <p>{t("serviceTransferGoodFor")}</p>
              </div>
            </div>
          </article>
          <article data-service-panel="documents" className="service-detail-panel" id="service-details-documents" hidden={selected !== "documents"}>
            <div className="service-detail-top">
              <span className="service-detail-icon" aria-hidden="true">
                {"📄"}
              </span>
              <div>
                <h2>{t("serviceDocumentsDetailTitle")}</h2>
              </div>
            </div>
            <p className="section-text">{t("serviceDocumentsDetailText")}</p>
            <div className="service-detail-grid">
              <div className="service-detail-box">
                <h3>{t("serviceIncludesTitle")}</h3>
                <ul>
                  <li>{t("serviceDocumentsItem1")}</li>
                  <li>{t("serviceDocumentsItem2")}</li>
                  <li>{t("serviceDocumentsItem3")}</li>
                  <li>{t("serviceDocumentsItem4")}</li>
                  <li>{t("serviceDocumentsItem5")}</li>
                </ul>
              </div>
              <div className="service-detail-box service-note-box">
                <h3>{t("serviceGoodForTitle")}</h3>
                <p>{t("serviceDocumentsGoodFor")}</p>
              </div>
            </div>
          </article>
          <article data-service-panel="consultation" className="service-detail-panel" id="service-details-consultation" hidden={selected !== "consultation"}>
            <div className="service-detail-top">
              <span className="service-detail-icon" aria-hidden="true">
                {"💬"}
              </span>
              <div>
                <h2>{t("serviceConsultDetailTitle")}</h2>
              </div>
            </div>
            <p className="section-text">{t("serviceConsultDetailText")}</p>
            <div className="service-detail-grid">
              <div className="service-detail-box">
                <h3>{t("serviceCanAskTitle")}</h3>
                <ul>
                  <li>{t("serviceConsultItem1")}</li>
                  <li>{t("serviceConsultItem2")}</li>
                  <li>{t("serviceConsultItem3")}</li>
                  <li>{t("serviceConsultItem4")}</li>
                  <li>{t("serviceConsultItem5")}</li>
                </ul>
              </div>
              <div className="service-detail-box service-note-box">
                <h3>{t("serviceGoodForTitle")}</h3>
                <p>{t("serviceConsultGoodFor")}</p>
              </div>
            </div>
          </article>
        </div>
        <div className="services-contact-card services-contact-card-dark">
          <div>
            <h2>{t("servicesContactTitle")}</h2>
            <p className="section-text">{t("servicesContactText")}</p>
          </div>
          <a href="#serviceRequestForm" className="btn btn-primary" data-service-form-link="" onClick={openRequest} aria-controls="serviceRequestForm" aria-expanded={requestOpen}>{t("servicesContactBtn")}</a>
        </div>
        <div id="serviceRequestForm" className="service-request-section" hidden={!requestOpen}>
          <div className="service-request-card">
            <div className="service-request-head">
              <h2 id="serviceRequestTitle">{t("servicesRequestTitle")}</h2>
              <p className="section-text">{t("servicesRequestText")}</p>
            </div>
            <form id="serviceRequestFormElement" className="service-request-form" onSubmit={submit}>
              <label>
                <span>{t("serviceRequestNameLabel")}</span>
                <input id="serviceRequestName" name="name" type="text" autoComplete="name" required={true} placeholder={t("serviceRequestNamePlaceholder")} />
              </label>
              <label>
                <span>{t("serviceRequestMethodLabel")}</span>
                <select id="serviceRequestMethod" name="contact_method" required={true}>
                  <option value="">{t("serviceRequestMethodDefault")}</option>
                  <option value="Telegram">{t("serviceRequestMethodTelegram")}</option>
                  <option value="Instagram">{t("serviceRequestMethodInstagram")}</option>
                  <option value="Email">{t("serviceRequestMethodEmail")}</option>
                  <option value="LINE">{t("serviceRequestMethodLine")}</option>
                  <option value="WhatsApp">{t("serviceRequestMethodWhatsapp")}</option>
                  <option value="Other">{t("serviceRequestMethodOther")}</option>
                </select>
              </label>
              <label>
                <span>{t("serviceRequestContactLabel")}</span>
                <input id="serviceRequestContact" name="contact" type="text" autoComplete="off" required={true} placeholder={t("serviceRequestContactPlaceholder")} />
              </label>
              <label className="service-request-full">
                <span>{t("serviceRequestQuestionLabel")}</span>
                <textarea id="serviceRequestQuestion" name="question" rows={6} required={true} placeholder={t("serviceRequestQuestionPlaceholder")} />
              </label>
              <div className="service-request-actions service-request-full">
                <button className="btn btn-primary" type="submit">{t("serviceRequestSubmitBtn")}</button>
                <a className="btn btn-secondary" href="https://t.me/Russiatojapan" target="_blank" rel="noopener noreferrer">{t("serviceRequestTelegramBtn")}</a>
                <p id="serviceRequestStatus" className="service-request-status" aria-live="polite">{status ? t(status) : null}{email && <a href={email}>{t("serviceRequestSubmitBtn")}</a>}</p>
              </div>
              <p className="service-request-privacy service-request-full">{t("serviceRequestPrivacy")}</p>
            </form>
          </div>
        </div>
      </div>
    </section>
  </main>
  );
}
