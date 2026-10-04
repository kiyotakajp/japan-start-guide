import { useEffect, useRef, useState } from 'react';
import { usePreferences } from '../lib/i18n';
import { categories, filterGuides, guideHref, guides, isGuideId } from './content';
import type { Category, Guide } from './content';
import { guideCopy } from './copy';
import { saveGuide } from './save';
import type { SaveResult } from './save';
import { GuideFeedback } from './GuideFeedback';

function Article({ guide }: { guide: Guide }) {
  const { language } = usePreferences();
  const c = guideCopy[language];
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
        <p className="guide-summary">{guide.summary[language]}</p>
        <p className="guide-meta">{guide.audience[language]} · {c.checked}: <time dateTime={guide.checked}>{guide.checked.split('-').reverse().join('.')}</time></p>
      </div>
      <img src={guide.image} alt="" width="1200" height="400" />
    </header>
    <div className="guide-reading">
      <div>
        <h2>{c.steps}</h2>
        <ol className="guide-steps">{guide.steps.map((step, index) => <li key={index}>
          <span aria-hidden="true">{index + 1}</span><div><h3>{step.title[language]}</h3><p>{step.text[language]}</p>
            {step.links && <div className="guide-step-links">{step.links.map(link => <a href={link.url} key={link.url} target="_blank" rel="noopener noreferrer">{link.title} ↗</a>)}</div>}
          </div>
        </li>)}</ol>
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
        <h2>{c.sources}</h2>
        <ul className="guide-sources">{guide.sources.map(source => <li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.title} ↗</a></li>)}</ul>
        <p className="guide-meta">{c.note}</p>
      </aside>
    </div>
  </article>;
}

export function GuidePage() {
  const { language } = usePreferences();
  const c = guideCopy[language];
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
        <div><span className="guide-kicker">{categories[guide.category][language]}</span><h2>{guide.title[language]}</h2><p>{guide.summary[language]}</p><span className="guide-card-action">{c.read} <span aria-hidden="true">→</span></span></div>
      </a>)}</div>
      {!items.length && <div className="guide-empty"><p>{c.empty}</p><button className="btn btn-secondary" type="button" onClick={reset}>{c.reset}</button></div>}
      <p className="guide-meta guide-disclaimer">{c.note}</p>
    </>}
  </div></main>;
}
