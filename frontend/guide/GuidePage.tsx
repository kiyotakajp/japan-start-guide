import { useEffect, useRef, useState } from 'react';
import { usePreferences } from '../lib/i18n';
import { categories, filterGuides, guideHref, guides, isGuideId } from './content';
import type { Category, Guide } from './content';
import { guideCopy } from './copy';
import { saveGuide } from './save';
import type { SaveResult } from './save';
import { GuideFeedback } from './GuideFeedback';
import { guideReading, readingCopy } from './expanded-content';
import { referenceChecked } from './reference-model';
import { ResumeDownloads } from './ResumeDownloads';

function Article({ guide }: { guide: Guide }) {
  const { language } = usePreferences();
  const c = guideCopy[language];
  const reading = guideReading[guide.id];
  const r = readingCopy[language];
  const references = [...new Map([...reading.sections.flatMap(section => section.sources), ...guide.sources].map(source => [source.url, source])).values()];
  function jumpTo(id: string) {
    const heading = document.getElementById(`guide-section-${id}`);
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: 'start', behavior: 'auto' });
  }
  const [status, setStatus] = useState<SaveResult | 'saving' | null>(null);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  async function save() {
    if (controller.current) return;
    const request = new AbortController(); controller.current = request;
    const timeout = setTimeout(() => request.abort(), 15000);
    setStatus('saving');
    try {
      const result = await saveGuide(guide, language, request.signal);
      setStatus(result);
    } finally { clearTimeout(timeout); controller.current = null; }
  }
  return <article className="guide-article" aria-labelledby="guide-heading">
    <a className="guide-back" href="#guides">← {c.back}</a>
    <header className="guide-article-head">
      <div><p className="guide-kicker">{categories[guide.category][language]}</p>
        <h1 id="guide-heading" tabIndex={-1}>{guide.title[language]}</h1>
        <p className="guide-summary">{reading.intro[language]}</p>
        <p className="guide-meta">{guide.audience[language]} · {c.checked}: <time dateTime={referenceChecked}>{referenceChecked.split('-').reverse().join('.')}</time></p>
      </div>
      <img src={guide.image} alt="" width="1200" height="400" />
    </header>
    <div className="guide-reading">
      <div>
        <section className="guide-overview" aria-labelledby="guide-overview-title">
          <h2 id="guide-overview-title">{r.overview}</h2>
          <dl className="guide-facts">{reading.facts.map((fact, index) => <div key={index}><dt>{fact.label[language]}</dt><dd>{fact.value[language]}</dd></div>)}</dl>
        </section>
        <nav className="guide-toc" aria-label={r.contents}>
          <p className="guide-kicker">{r.contents}</p>
          <ol>{reading.sections.map((section, index) => <li key={section.id}><button type="button" onClick={() => jumpTo(section.id)}><span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>{section.title[language]}</button></li>)}</ol>
          {guide.id === 'resume' && <button type="button" className="guide-toc-download" onClick={() => jumpTo('downloads')}>↓ {r.documents}</button>}
        </nav>
        {guide.id === 'resume' && <ResumeDownloads />}
        {reading.sections.map((section, index) => <section className="guide-reference-section" key={section.id} aria-labelledby={`guide-section-${section.id}`}>
          <h2 id={`guide-section-${section.id}`} tabIndex={-1}><span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>{section.title[language]}</h2>
          {section.lead && <p className="guide-reference-lead">{section.lead[language]}</p>}
          {section.table && <div className="guide-table-wrap" role="region" aria-label={section.title[language]} tabIndex={0}><table className="guide-table">
            <caption className="guide-visually-hidden">{section.title[language]}</caption>
            <thead><tr>{section.table.headers.map((cell, i) => <th scope="col" key={i}>{cell[language]}</th>)}</tr></thead>
            <tbody>{section.table.rows.map((row, i) => <tr key={i}>{row.map((cell, j) => j === 0 ? <th scope="row" key={j}>{cell[language]}</th> : <td key={j}>{cell[language]}</td>)}</tr>)}</tbody>
          </table></div>}
          {section.rows && <dl className="guide-definitions">{section.rows.map((row, i) => <div key={i}><dt>{row.term[language]}</dt><dd>{row.text[language]}</dd></div>)}</dl>}
          {section.example && <div className="guide-worked-example"><h3>{r.example}</h3><p>{section.example[language]}</p></div>}
          <div className="guide-section-sources"><span>{r.source}:</span>{section.sources.map(source => <a href={source.url} key={source.url} target="_blank" rel="noopener noreferrer">{source.title} ↗</a>)}</div>
        </section>)}
        <details className="guide-detail guide-next"><summary>{r.next}</summary>
        <ol className="guide-steps">{guide.steps.map((step, index) => <li key={index}>
          <span aria-hidden="true">{index + 1}</span><div><h3>{step.title[language]}</h3><p>{step.text[language]}</p>
            {step.links && <div className="guide-step-links">{step.links.map(link => <a href={link.url} key={link.url} target="_blank" rel="noopener noreferrer">{link.title} ↗</a>)}</div>}
          </div>
        </li>)}</ol></details>
        <section className="guide-review" aria-labelledby="guide-review-title">
          <h2 id="guide-review-title">{r.checklist}</h2>
          <p className="guide-meta">{r.checklistNote}</p>
          <ul>{reading.checklist.map((item, index) => <li key={index}>{item[language]}</li>)}</ul>
        </section>
        <details className="guide-detail"><summary>{guide.detail.title[language]}</summary><p>{guide.detail.text[language]}</p></details>
        {guide.examples && <details className="guide-detail guide-examples"><summary>{guide.examples.title[language]}</summary>
          <p>{guide.examples.note[language]}</p>
          {guide.examples.items.map((item, index) => <section key={index}><h3>{item.title[language]}</h3><p lang="ja">{item.japanese}</p>
            {language !== 'jp' && <p className="guide-example-reading" lang="ja-Latn">{item.romaji}</p>}<p>{item.meaning[language]}</p></section>)}
        </details>}
        <p className="guide-caution">{guide.caution[language]}</p>
        <div className="guide-actions"><a className="btn btn-primary" href={guide.action.href}>{guide.action.title[language]} →</a>
          <button className="btn btn-secondary" type="button" disabled={status === 'saving' || status === 'saved'} onClick={save}>{status === 'saving' ? c.saving : status === 'saved' ? c.saved : c.save}</button>
        </div>
        <div className="guide-save-status" role="status" aria-live="polite">{status && status !== 'saving' && <p>{c[status]} {status !== 'failed' && <a href="account.html#saved">{c.account} →</a>}</p>}</div>
        <GuideFeedback guide={guide} />
      </div>
      <aside className="guide-aside">
        <h2>{c.related}</h2>
        {guide.related.map(id => { const item = guides.find(g => g.id === id)!; return <a className="guide-related" href={guideHref(id)} key={id}><img src={item.image} alt="" width="90" height="30" /><span>{item.title[language]} <span aria-hidden="true">↗</span></span></a>; })}
        <details className="guide-source-list"><summary>{c.sources} · {references.length}</summary><ul className="guide-sources">{references.map(source => <li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.title} ↗</a></li>)}</ul></details>
        <p className="guide-meta">{c.note}</p>
      </aside>
    </div>
  </article>;
}

export function GuidePage() {
  const { language } = usePreferences();
  const c = guideCopy[language];
  const r = readingCopy[language];
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [selected, setSelected] = useState('');
  const hasNavigated = useRef(false);
  useEffect(() => {
    const sync = () => { let hash = ''; try { hash = decodeURIComponent(window.location.hash.slice(1)); } catch { hash = 'invalid'; } setSelected(hash === 'guides' ? '' : hash); };
    sync(); window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  const article = isGuideId(selected) ? guides.find(guide => guide.id === selected) : undefined;
  useEffect(() => {
    if (!selected && !hasNavigated.current) return;
    hasNavigated.current = true;
    const frame = requestAnimationFrame(() => {
      const heading = document.getElementById(article ? 'guide-heading' : 'guide-hub-title');
      heading?.focus({ preventScroll: true });
      heading?.scrollIntoView({ block: 'start', behavior: 'auto' });
    });
    return () => cancelAnimationFrame(frame);
  }, [selected, article]);
  const items = filterGuides(query, category, language);
  const reset = () => { setCategory('all'); setQuery(''); };
  return <main id="siteMain" tabIndex={-1} className="guide-main"><div className="container">
    {article ? <Article guide={article} key={article.id} /> : <>
      <header className="guide-hub-heading"><div><p className="guide-kicker">{c.kicker}</p><h1 id="guide-hub-title" tabIndex={-1}>{c.title}</h1><p>{c.intro}</p></div><a className="guide-back" href="personal-route.html">{language === 'ru' ? 'Мой маршрут' : language === 'en' ? 'My route' : 'マイルート'} ↗</a></header>
      {selected && <p role="status" className="guide-caution">{c.missing}</p>}
      <section className="guide-filters" aria-label={c.search}>
        <label htmlFor="guide-search">{c.search}</label>
        <div className="guide-search-row"><input id="guide-search" type="search" autoComplete="off" maxLength={160} value={query} onChange={event => setQuery(event.target.value)} placeholder={c.placeholder} />{(query || category !== 'all') && <button type="button" onClick={reset}>{c.reset}</button>}</div>
        <div className="guide-chips" role="group" aria-label={c.all}>{(['all', ...Object.keys(categories)] as const).map(key => <button key={key} type="button" aria-pressed={category === key} onClick={() => setCategory(key as Category | 'all')}>{key === 'all' ? c.all : categories[key as Category][language]}</button>)}</div>
      </section>
      <p className="guide-count" role="status" aria-live="polite">{c.found} {items.length}</p>
      <div className="guide-grid" id="guides">{items.map(guide => <a className={`guide-card guide-card-${guide.category}`} href={guideHref(guide.id)} key={guide.id}>
        <img src={guide.image} alt="" width="1200" height="400" loading="lazy" decoding="async" />
        <div><span className="guide-kicker">{categories[guide.category][language]}</span><h2>{guide.title[language]}</h2><p className="guide-card-topics">{guideReading[guide.id].topics[language]}</p><span className="guide-card-count">{guideReading[guide.id].sections.length} {r.sections}</span><span className="guide-card-action">{r.read} <span aria-hidden="true">→</span></span></div>
      </a>)}</div>
      {!items.length && <div className="guide-empty"><p>{c.empty}</p><button className="btn btn-secondary" type="button" onClick={reset}>{c.reset}</button></div>}
      <p className="guide-meta guide-disclaimer">{c.note}</p>
    </>}
  </div></main>;
}
