import { useEffect, useRef, useState } from 'react';
import type { ComponentType } from 'react';
import { usePreferences } from '../lib/i18n';
import { categories, filterGuides, searchGuides, guideHref, guides, isGuideId } from './content';
import type { Category } from './content';
import { guideCopy, guideDiscoveryCopy } from './copy';
import { useGuideSaves } from './useGuideSaves';
import { GuideCard } from './GuideCard';
import { isVisaTopic, visaHubCopy, visaTopics, type VisaTopic } from './visa-taxonomy';
import { PlanningLinks } from './PlanningLinks';
import { isPlannerId, filterPlannerIds, searchPlannerIds } from './planning-documents';
import type { PlannerId } from './planning-documents';
import type { GuideArticleProps } from './article-types';
import { searchCopy, suggestedSearchTopics } from './search-model';

export function GuidePage({ Planner, Article }: { Planner: ComponentType<{ id: PlannerId }>; Article: ComponentType<GuideArticleProps> }) {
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
    {isPlannerId(selected) ? <Planner id={selected} key={selected}/> : article ? <Article guide={article} key={article.id} status={statuses[article.id]} onSave={() => { void save(article); }} /> : <>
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
