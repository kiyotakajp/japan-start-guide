import {useLife} from './LifeContext';
import {guideCards,labels,safetyText,shops,sources} from './guides';
export function LifeGuide(){
 const {c,language}=useLife();
 return <section><p className="life-eyebrow">{c.guide}</p><h2 id="lifeSectionTitle" tabIndex={-1}>{c.guideTitle}</h2><p className="life-intro">{c.guideIntro}</p>
  <div className="life-guide-grid">{guideCards.map((card,index)=><article className="life-panel" key={index}><span className="life-step-index">0{index+1}</span><h3>{card.title[language]}</h3><p>{card.body[language]}</p></article>)}</div>
  <div className="life-section-heading"><h3>{c.guide}</h3></div><div className="life-shop-grid">{shops.map(shop=><article className="life-panel" key={shop.name}><h4>{shop.name}</h4><p>{shop.hint[language]}</p><a href={shop.url} target="_blank" rel="noopener noreferrer">{language==='ru'?'Найти магазин':language==='en'?'Find a store':'店舗を探す'} ↗</a></article>)}</div><p className="life-small">{c.sourcesDate}</p>
  <section className="life-panel life-label-guide"><h3>{c.labelGuide}</h3><dl>{labels.map(row=><div key={row.japanese}><dt><strong lang="ja">{row.japanese}</strong><small lang="ja">{row.reading}</small></dt><dd>{row.meaning[language]}</dd></div>)}</dl></section>
  <section className="life-safety"><h3>{c.safety}</h3><p>{safetyText[language]}</p><p>{c.allergenNote}</p></section>
  <section className="life-sources"><h3>{c.sources}</h3><ul>{sources.map(source=><li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.name} ↗</a></li>)}</ul><p className="life-small">{c.sourcesDate}</p></section>
 </section>;
}
