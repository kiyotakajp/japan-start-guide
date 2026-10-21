import { useEffect, useRef, useState } from 'react';
import { usePreferences } from '../lib/i18n';
import { categories, filterGuides, searchGuides, guideHref, guides, isGuideId } from './content';
import type { Category, Guide } from './content';
import { guideCopy, guideDiscoveryCopy } from './copy';
import { useGuideSaves } from './useGuideSaves';
import type { GuideSaveStatus } from './useGuideSaves';
import { GuideCard } from './GuideCard';
import { GuideFeedback } from './GuideFeedback';
import { guideReading, readingCopy } from './expanded-content';
import { referenceChecked } from './reference-model';
import { ResumeDownloads } from './ResumeDownloads';
import { PracticalTools, practicalToolLabel } from './PracticalTools';
import { isPracticalId } from './practical-model';
import { isVisaTopic, visaHubCopy, visaHubHref, visaTopics, type VisaTopic } from './visa-taxonomy';
import { PlanningPage } from './PlanningTools';
import { PlanningLinks } from './PlanningLinks';
import { isPlannerId, filterPlannerIds, searchPlannerIds, plannerTitles } from './planning-documents';
import { searchCopy, suggestedSearchTopics } from './search-model';

function Article({ guide, status, onSave }: { guide: Guide; status: GuideSaveStatus; onSave: () => void }) {
  const { language } = usePreferences();
  const c = guideCopy[language];
  const reading = guideReading[guide.id];
  const checked = reading.checked ?? referenceChecked;
  const r = readingCopy[language];
  const references = [...new Map([...reading.sections.flatMap(section => section.sources), ...guide.sources].map(source => [source.url, source])).values()];
  const extraTool = ['admission','eju','attendance'].includes(guide.id) ? 'after-school' : ['jlpt','daily-life','arrival'].includes(guide.id) ? 'everyday-japanese' : ['job-offer','salary','changing-jobs','job-search'].includes(guide.id) ? 'work-problems' : ['visa-talent-business','visa-work','visa-permanent'].includes(guide.id) ? 'hsp-calculator' : null;
  function jumpTo(id: string) {
    const heading = document.getElementById(`guide-section-${id}`);
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: 'start', behavior: 'auto' });
  }
  return <article className="guide-article" aria-labelledby="guide-heading">
    <a className="guide-back" href={guide.visaTopic ? visaHubHref(guide.visaTopic) : guide.category === 'practical' ? '#life' : '#guides'}>← {guide.visaTopic ? visaTopics[guide.visaTopic][language] : guide.category === 'practical' ? categories.practical[language] : c.back}</a>
    <header className="guide-article-head">
      <div><p className="guide-kicker">{categories[guide.category][language]}</p>
        <h1 id="guide-heading" tabIndex={-1}>{guide.title[language]}</h1>
        <p className="guide-summary">{reading.intro[language]}</p>
        <p className="guide-meta">{guide.audience[language]} · {c.checked}: <time dateTime={checked}>{checked.split('-').reverse().join('.')}</time></p>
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
          {isPracticalId(guide.id) && <button type="button" className="guide-toc-download" onClick={() => jumpTo('tool')}>↓ {practicalToolLabel[language]}</button>}
        </nav>
        {guide.id === 'resume' && <ResumeDownloads />}
        {guide.id !== 'insurance-pension' && <PracticalTools id={guide.id} />}
        {reading.sections.map((section, index) => <section className="guide-reference-section" key={section.id} aria-labelledby={`guide-section-${section.id}`}>
          <h2 id={`guide-section-${section.id}`} tabIndex={-1}><span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>{section.title[language]}</h2>
          {section.lead && <p className="guide-reference-lead">{section.lead[language]}</p>}
          {section.table && <div className="guide-table-wrap" role="region" aria-label={section.title[language]} tabIndex={0}><table className="guide-table" role={section.id === 'insurance-phrases' ? 'table' : undefined}>
            <caption className="guide-visually-hidden">{section.title[language]}</caption>
            <thead><tr>{section.table.headers.map((cell, i) => <th scope="col" key={i}>{cell[language]}</th>)}</tr></thead>
            <tbody>{section.table.rows.map((row, i) => <tr key={i}>{row.map((cell, j) => j === 0 ? <th scope="row" key={j}>{cell[language]}</th> : <td key={j}>{cell[language]}</td>)}</tr>)}</tbody>
          </table></div>}
          {section.rows && <dl className="guide-definitions">{section.rows.map((row, i) => <div key={i}><dt>{row.term[language]}</dt><dd>{row.text[language]}</dd></div>)}</dl>}
          {section.example && <div className="guide-worked-example"><h3>{r.example}</h3><p>{section.example[language]}</p></div>}
          <div className="guide-section-sources"><span>{r.source}:</span>{section.sources.map(source => <a href={source.url} key={source.url} target="_blank" rel="noopener noreferrer">{source.title} ↗</a>)}</div>
        </section>)}
        {guide.id === 'insurance-pension' && <PracticalTools id={guide.id} />}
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
          <button className="btn btn-secondary" type="button" disabled={status === 'saving' || status === 'saved'} onClick={onSave}>{status === 'saving' ? c.saving : status === 'saved' ? c.saved : c.save}</button>
        </div>
        <div className="guide-save-status" role="status" aria-live="polite">{status && status !== 'saving' && <p>{c[status]} {status !== 'failed' && <a href="account.html#saved">{c.account} →</a>}</p>}</div>
        <GuideFeedback guide={guide} />
      </div>
      <aside className="guide-aside">
        <h2>{c.related}</h2>
        {['arrival','daily-life','insurance-pension','leaving-japan'].includes(guide.id) && <a className="guide-related guide-tool-related" href="#pension-help">{plannerTitles['pension-help'][language]} →</a>}
        {['arrival','daily-life','insurance-pension','tax-calendar','visa-renewal'].includes(guide.id) && <a className="guide-related guide-tool-related" href="#japanese-letters">{plannerTitles['japanese-letters'][language]} →</a>}
        {['salary','tax-calendar','money-from-russia','job-search','arrival','insurance-pension'].includes(guide.id) && <a className="guide-related guide-tool-related" href="#income-abroad">{plannerTitles['income-abroad'][language]} →</a>}
        {['arrival','daily-life','jlpt','money-from-russia'].includes(guide.id) && <a className="guide-related guide-tool-related" href="#arrival-apps">{plannerTitles['arrival-apps'][language]} →</a>}
        {['visa-family','arrival','daily-life','tax-calendar','insurance-pension','money-from-russia'].includes(guide.id) && <a className="guide-related guide-tool-related" href="#family-life">{plannerTitles['family-life'][language]} →</a>}
        {['jlpt','eju','attendance'].includes(guide.id) && <a className="guide-related guide-tool-related" href="#jlpt-calendar">{plannerTitles['jlpt-calendar'][language]} →</a>}
        {['daily-life','arrival','leaving-japan'].includes(guide.id) && <a className="guide-related guide-tool-related" href="#rental-help">{plannerTitles['rental-help'][language]} →</a>}
        {['attendance','job-search','job-offer','visa-work'].includes(guide.id) && <a className="guide-related guide-tool-related" href="#student-work">{plannerTitles['student-work'][language]} →</a>}
        {['admission','coe','visa-documents','visa-study-travel'].includes(guide.id) && <a className="guide-related guide-tool-related" href="#study-funding">{plannerTitles['study-funding'][language]} →</a>}
        {['admission','coe','eju'].includes(guide.id) && <a className="guide-related guide-tool-related" href="#scholarships">{plannerTitles.scholarships[language]} →</a>}
        {extraTool && <a className="guide-related guide-tool-related" href={`#${extraTool}`}>{plannerTitles[extraTool][language]} →</a>}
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
  const discovery = guideDiscoveryCopy[language];
  const searchText = searchCopy[language];
  const { statuses, save } = useGuideSaves(language);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [visaTopic, setVisaTopic] = useState<VisaTopic | 'all'>('all');
  const [selected, setSelected] = useState('');
  const hasNavigated = useRef(false);
  useEffect(() => {
    const sync = () => {
      let hash = ''; try { hash = decodeURIComponent(window.location.hash.slice(1)); } catch { hash = 'invalid'; }
      const topic = hash.startsWith('visas/') ? hash.slice(6) : '';
      if (hash === 'life') {
        setCategory('practical'); setVisaTopic('all'); setQuery(''); setSelected('');
      } else if (hash === 'visas' || isVisaTopic(topic)) {
        setCategory('visa'); setVisaTopic(isVisaTopic(topic) ? topic : 'all'); setQuery(''); setSelected('');
      } else {
        if (!hash || hash === 'guides') { setCategory('all'); setVisaTopic('all'); }
        setSelected(hash === 'guides' ? '' : hash);
      }
    };
    sync(); window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  const article = isGuideId(selected) ? guides.find(guide => guide.id === selected) : undefined;
  useEffect(() => {
    if (!selected && !hasNavigated.current) return;
    hasNavigated.current = true;
    const frame = requestAnimationFrame(() => {
      const heading = document.getElementById(article ? 'guide-heading' : isPlannerId(selected) ? 'guide-planner-heading' : 'guide-hub-title');
      heading?.focus({ preventScroll: true });
      heading?.scrollIntoView({ block: 'start', behavior: 'auto' });
    });
    return () => cancelAnimationFrame(frame);
  }, [selected, article]);
  const articleMatches = searchGuides(query, category, language, visaTopic);
  const toolMatches = searchPlannerIds(query, category, visaTopic);
  const items = articleMatches.map(hit => hit.item);
  const tools = toolMatches.map(hit => hit.item);
  const noResults = !items.length && !tools.length;
  const hasSimilar = articleMatches.some(hit => hit.typo) || toolMatches.some(hit => hit.typo);
  const elsewhereCount = noResults && query.trim() && category !== 'all'
    ? filterGuides(query, 'all', language).length + filterPlannerIds(query, 'all').length : 0;
  const suggestions = noResults ? suggestedSearchTopics(query).filter(topic =>
    filterGuides(topic.query[language], category, language, visaTopic).length > 0
      || filterPlannerIds(topic.query[language], category, visaTopic).length > 0).slice(0, 3) : [];
  const chooseCategory = (next: Category | 'all') => {
    setCategory(next); setVisaTopic('all');
    window.history.replaceState(null, '', next === 'visa' ? '#visas' : next === 'practical' ? '#life' : '#guides');
  };
  const chooseVisaTopic = (next: VisaTopic | 'all') => {
    setVisaTopic(next);
    window.history.replaceState(null, '', next === 'all' ? '#visas' : `#visas/${next}`);
  };
  const reset = () => { chooseCategory('all'); setQuery(''); };
  return <main id="siteMain" tabIndex={-1} className={`guide-main ${article || isPlannerId(selected) ? 'guide-detail-view' : 'guide-hub-view'}`}><div className="container">
    {isPlannerId(selected) ? <PlanningPage id={selected} key={selected}/> : article ? <Article guide={article} key={article.id} status={statuses[article.id]} onSave={() => { void save(article); }} /> : <>
      <header className="guide-hub-heading"><div><p className="guide-kicker">{c.kicker}</p><h1 id="guide-hub-title" tabIndex={-1}>{c.title}</h1><p>{c.intro}</p></div><div className="guide-heading-aside"><span lang="ja" aria-hidden="true">一歩ずつ、日本へ</span><p>{c.smallSteps}</p><a className="guide-back" href="personal-route.html">{language === 'ru' ? 'Мой маршрут' : language === 'en' ? 'My route' : 'マイルート'} ↗</a></div></header>
      {selected && <p role="status" className="guide-caution">{c.missing}</p>}
      <section className="guide-filters" aria-label={c.search}>
        <div className="guide-chips" role="group" aria-label={c.all}>{(['all', ...Object.keys(categories)] as const).map(key => <button key={key} type="button" aria-pressed={category === key} onClick={() => chooseCategory(key as Category | 'all')}>{key === 'all' ? c.all : categories[key as Category][language]}</button>)}</div>
        <div className="guide-search-row"><label className="guide-visually-hidden" htmlFor="guide-search">{c.search}</label><input id="guide-search" type="search" autoComplete="off" maxLength={160} value={query} onChange={event => setQuery(event.target.value)} placeholder={c.placeholder} aria-describedby={hasSimilar ? 'guide-search-similar' : undefined} /></div>
      </section>
      <div className="guide-results-bar">
        <p className="guide-count" role="status" aria-live="polite"><span className="guide-article-count">{discovery.articleCount} {items.length}</span><span className="guide-tool-count">{discovery.toolCount} {tools.length}</span></p>
        <div className="guide-results-actions">
          {items.length > 0 && tools.length > 0 && <button className="guide-jump-articles" type="button" aria-controls="guide-articles-title" onClick={() => {
            const heading = document.getElementById('guide-articles-title');
            heading?.focus({ preventScroll: true });
            heading?.scrollIntoView({ block: 'start', behavior: 'auto' });
          }}>{discovery.jump} <span aria-hidden="true">↓</span></button>}
          {(query || category !== 'all') && <button className="guide-reset" type="button" onClick={reset}>{c.reset} <span aria-hidden="true">×</span></button>}
        </div>
      </div>
      {hasSimilar && <p className="guide-search-note" id="guide-search-similar" role="status">{searchText.similar}</p>}
      {tools.length > 0 && <PlanningLinks key={`${category}:${visaTopic}:${!!query}`} ids={tools} preview={category === 'all' && !query}/>}
      {category === 'visa' && <section className="guide-visa-hub" aria-labelledby="guide-visa-title">
        <div className="guide-visa-heading"><div><h2 id="guide-visa-title">{visaHubCopy.title[language]}</h2><p>{visaHubCopy.intro[language]}</p></div><a href={guideHref('visa-basics')}>{visaHubCopy.basics[language]} ↗</a></div>
        <div className="guide-visa-topics" role="group" aria-label={categories.visa[language]}>
          {(['all', ...Object.keys(visaTopics)] as (VisaTopic | 'all')[]).map(topic => <button key={topic} type="button" aria-pressed={visaTopic === topic} onClick={() => chooseVisaTopic(topic)}><span>{topic === 'all' ? visaHubCopy.all[language] : visaTopics[topic][language]}</span><span className="guide-visa-badge" aria-hidden="true">{guides.filter(guide => guide.category === 'visa' && (topic === 'all' || guide.visaTopic === topic)).length}</span></button>)}
        </div>
        <p className="guide-meta">{visaHubCopy.note[language]}</p>
      </section>}
      {items.length > 0 && <h2 className="guide-articles-title" id="guide-articles-title" tabIndex={-1}>{discovery.articles}</h2>}
      <div className="guide-grid" id="guides">{items.map(guide => <GuideCard key={guide.id} guide={guide} status={statuses[guide.id]} onSave={() => { void save(guide); }} />)}</div>
      {noResults && <div className="guide-empty">
        <p>{c.empty}</p>
        {elsewhereCount > 0 && <div className="guide-search-elsewhere"><p>{searchText.elsewhere}</p><button className="btn btn-secondary" type="button" onClick={() => {
          chooseCategory('all');
          document.getElementById('guide-search')?.focus({ preventScroll: true });
        }}>{searchText.allTopics} · {elsewhereCount}</button></div>}
        {suggestions.length > 0 && <div className="guide-search-suggestions" role="group" aria-label={searchText.suggestions}>
          <p>{searchText.suggestions}</p>
          <div>{suggestions.map(topic => <button type="button" key={topic.id} onClick={() => {
            setQuery(topic.query[language]);
            document.getElementById('guide-search')?.focus({ preventScroll: true });
          }}>{topic.title[language]} <span aria-hidden="true">→</span></button>)}</div>
        </div>}
        <button className="btn btn-secondary" type="button" onClick={reset}>{c.reset}</button>
      </div>}
      <div className="guide-meta guide-disclaimer"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-11v1"/></svg><p>{c.note}</p></div>
    </>}
  </div></main>;
}
