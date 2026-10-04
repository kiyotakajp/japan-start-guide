import { useState } from 'react';
import { usePreferences } from '../lib/i18n';
import type { Guide } from './content';
import { feedbackCopy, feedbackEmail, feedbackLimit, prepareFeedback } from './feedback';

export function GuideFeedback({ guide }: { guide: Guide }) {
  const { language } = usePreferences();
  const c = feedbackCopy[language];
  const [question, setQuestion] = useState('');
  const [prepared, setPrepared] = useState(false);
  const [status, setStatus] = useState<'empty' | 'copied' | 'fallback' | null>(null);
  const draft = prepared ? prepareFeedback(guide, language, question) : null;
  async function copy() {
    if (!draft) return;
    try { await navigator.clipboard.writeText(draft.body); setStatus('copied'); }
    catch { setStatus('fallback'); }
  }
  return <details className="guide-detail guide-feedback">
    <summary>{c.title}</summary>
    <form onSubmit={event => { event.preventDefault(); const valid = !!prepareFeedback(guide, language, question); setPrepared(valid); setStatus(valid ? null : 'empty'); }}>
      <p id="guide-feedback-hint">{c.hint}</p>
      <label htmlFor="guide-feedback-question">{c.label}</label>
      <textarea id="guide-feedback-question" maxLength={feedbackLimit} rows={3} value={question} aria-describedby="guide-feedback-hint guide-feedback-length"
        onChange={event => { setQuestion(event.target.value.slice(0, feedbackLimit)); setPrepared(false); setStatus(null); }} />
      <span id="guide-feedback-length" className="guide-meta">{question.length} / {feedbackLimit}</span>
      <button className="btn btn-secondary" type="submit">{c.prepare}</button>
    </form>
    <div role="status" aria-live="polite">{status && <p>{c[status]}</p>}{draft && <p>{c.ready}</p>}</div>
    {draft && <div className="guide-feedback-draft">
      <p>{c.recipient}: <a href={'mailto:' + feedbackEmail}>{feedbackEmail}</a></p>
      <div className="guide-actions"><a className="btn btn-primary" href={draft.href}>{c.mail} ↗</a><button className="btn btn-secondary" type="button" onClick={copy}>{c.copy}</button></div>
      <p className="guide-meta">{c.noMail}</p>
      <label htmlFor="guide-feedback-draft">{c.draft}</label>
      <textarea id="guide-feedback-draft" readOnly rows={6} value={draft.body} onFocus={event => event.target.select()} />
    </div>}
  </details>;
}
