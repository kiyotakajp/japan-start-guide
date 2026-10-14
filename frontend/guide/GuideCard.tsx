import { usePreferences } from '../lib/i18n';
import { categories, guideHref } from './content';
import type { Guide } from './content';
import { guideCopy } from './copy';
import { guideReading, readingCopy } from './expanded-content';
import type { GuideSaveStatus } from './useGuideSaves';
import { visaTopics } from './visa-taxonomy';

export function GuideCard({ guide, status, onSave }: { guide: Guide; status: GuideSaveStatus; onSave: () => void }) {
  const { language } = usePreferences();
  const c = guideCopy[language], reading = guideReading[guide.id];
  const label = status === 'saving' ? c.saving : status === 'saved' ? c.saved : c.save;
  return <article className="guide-card-shell" data-guide-card={guide.id}>
    <a className={`guide-card guide-card-${guide.category}`} href={guideHref(guide.id)} aria-labelledby={`guide-card-title-${guide.id}`}>
      <span className="guide-card-media">
        <img src={guide.image} alt="" width="1200" height="400" loading="lazy" decoding="async" />
        <span className="guide-card-category">{guide.visaTopic ? visaTopics[guide.visaTopic][language] : categories[guide.category][language]}</span>
      </span>
      <div className="guide-card-body">
        <h2 id={`guide-card-title-${guide.id}`}>{guide.title[language]}</h2>
        <ul className="guide-card-topics">{reading.topics[language].split(/[·・]/).map(topic => <li key={topic}>{topic.trim()}</li>)}</ul>
        <span className="guide-card-action">{readingCopy[language].read} <span aria-hidden="true">→</span></span>
      </div>
    </a>
    <button className="guide-card-bookmark" type="button" aria-label={`${label}: ${guide.title[language]}`} title={label} disabled={status === 'saving' || status === 'saved'} data-saved={status === 'saved'} aria-describedby={status ? `guide-card-status-${guide.id}` : undefined} onClick={onSave}>
      <svg viewBox="0 0 24 24" aria-hidden="true" fill={status === 'saved' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M6 3h12v18l-6-4-6 4V3Z" /></svg>
    </button>
    <div className="guide-card-save-status" id={`guide-card-status-${guide.id}`} role="status" aria-live="polite">{status && <p>{c[status]} {status !== 'saving' && status !== 'failed' && <a href="account.html#saved">{c.account} →</a>}</p>}</div>
  </article>;
}
