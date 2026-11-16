import {useEffect,useRef,useState} from 'react';
import {LifeProvider,useLife} from './LifeContext';
import {products} from './catalogue';
import {recipes} from './recipes';
import {RecipeCard,RecipeCatalogue,RecipeDetail} from './RecipeViews';
import {ProductCatalogue,ShoppingList,WeeklyMenu} from './ShoppingViews';
import {LifeGuide} from './LifeGuide';
import {basketFor} from './model';
import {stageStorageKey} from './types';

const nav=[['overview','◈'],['recipes','♧'],['products','文'],['guide','⌖'],['menu','▦'],['shopping','☷']] as const;
function Overview(){
 const {c,language,state}=useLife(),count=basketFor(state.meals,state).filter(row=>!row.owned&&!row.checked).length;
 return <section><div className="life-section-heading"><div><p className="life-eyebrow">{c.kicker}</p><h2 id="lifeSectionTitle" tabIndex={-1}>{c.start}</h2><p>{c.startHint}</p></div><span className="life-count">{c.browser}</span></div>
  <div className="life-feature-grid"><a className="life-feature life-feature-menu" href="#menu"><span aria-hidden="true">▦</span><div><p className="life-eyebrow">{c.menu}</p><h3>{c.mealPlan}</h3><p>{c.mealPlanHint}</p><strong>{c.openMenu} →</strong></div></a><a className="life-feature" href="#shopping"><span aria-hidden="true">☷</span><div><p className="life-eyebrow">{c.shopping}</p><h3>{count?`${c.products} · ${count}`:c.empty}</h3><p>{c.emptyHint}</p><strong>{c.shopping} →</strong></div></a></div>
  <div className="life-section-heading"><div><p className="life-eyebrow">{c.recipes}</p><h2>{c.featured}</h2></div><a href="#recipes">{c.allRecipes} →</a></div><div className="life-recipe-grid life-featured-recipes">{recipes.slice(0,3).map(recipe=><RecipeCard recipe={recipe} key={recipe.id}/>)}</div><p className="life-price-note">{c.assumptions}</p>
  <div className="life-feature-grid life-bottom-features"><a href="#products" className="life-feature"><span lang="ja" aria-hidden="true">米</span><div><p className="life-eyebrow">{products.length} {c.totalProducts}</p><h3>{c.productTitle}</h3><p>{c.productHint}</p><strong>{c.openProducts} →</strong></div></a><div className="life-feature"><span aria-hidden="true">あ</span><div><p className="life-eyebrow">{c.other}</p><h3>{c.japanese}</h3><p>{c.japaneseHint}</p><a href="guide.html#jlpt">{c.japaneseLink} ↗</a><div className="life-useful-links"><a href="guide.html#arrival">{c.arrival} →</a><a href="account.html">{c.account} →</a></div></div></div></div>
  <p className="life-small">{language==='ru'?'Раздел открыт для чтения без регистрации. Личные данные для списка покупок не нужны.':language==='en'?'No registration is required for this section. Your shopping list needs no personal details.':'登録なしで利用できる内容です。買い物リストに個人情報は不要です。'}</p>
 </section>;
}
function LifeContent(){
 const {c,state,language,notice,ready,problem,canUndo,restore}=useLife(),[route,setRoute]=useState('overview'),content=useRef<HTMLDivElement>(null);
 const changeRef=useRef(false);
 useEffect(()=>{
  const read=()=>{const raw=window.location.hash.slice(1);setRoute(raw||'overview');};
  read();window.addEventListener('hashchange',read);return()=>window.removeEventListener('hashchange',read);
 },[]);
 useEffect(()=>{
  if(!changeRef.current){changeRef.current=true;return;}
  const heading=content.current?.querySelector<HTMLElement>('#lifeSectionTitle');
  heading?.focus({preventScroll:true});
  heading?.scrollIntoView({block:'start'});
 },[route]);
 const current=route.split('/')[0]??'overview';
 const title=nav.some(([name])=>name===current)||current==='recipe'?current==='recipe'?'recipes':current:'overview';
 const count=basketFor(state.meals,state).filter(row=>!row.owned&&!row.checked).length;
 const planning=()=>{try{window.localStorage.setItem(stageStorageKey,'planning');}catch{/* Optional only. */}};
 return <main id="siteMain" className="life-root" tabIndex={-1}><div className="life-topline"><a href="index.html" onClick={planning}>← {c.planning}</a><span className="life-stage"><i aria-hidden="true"/>{c.stage}</span><a href="#guide">{c.guide} ↗</a></div><header className="life-hero"><div><p className="life-eyebrow">JAPAN START GUIDE · {c.kicker}</p><h1>{c.title}</h1><p>{c.subtitle}</p></div><span className="life-hero-jp" lang="ja" aria-hidden="true">暮らしを、<br/>自分らしく。</span></header>
 <div className="life-layout"><aside className="life-sidebar"><p className="life-eyebrow">{c.stage}</p><nav aria-label={c.title}>{nav.map(([key,symbol])=><a key={key} href={`#${key}`} aria-current={title===key?'page':undefined}><span aria-hidden="true">{symbol}</span>{c[key]}{key==='shopping'&&count>0&&<b>{count}</b>}</a>)}</nav><div className="life-sidebar-note"><span lang="ja">いただきます。</span><p>{c.browser}</p><a href="account.html">{c.account} →</a></div></aside>
 <div className="life-main" ref={content}><div className="life-feedback" aria-live="polite" aria-atomic="true">{notice&&<p>{c[notice]} <a href="#shopping">{c.shopping} →</a></p>}</div>{problem&&<p className="life-warning" role="status">{c.storageError}</p>}
  {current==='recipe'?<RecipeDetail key={route} id={route.slice('recipe/'.length)}/>:current==='recipes'?<RecipeCatalogue/>:current==='products'?<ProductCatalogue key={route} {...(route.startsWith('products/')?{selected:route.slice('products/'.length)}:{})}/>:current==='guide'?<LifeGuide/>:current==='menu'?<WeeklyMenu/>:current==='shopping'?<ShoppingList/>:<Overview/>}
  <div className="life-bottom-bar"><p>{c.localOnly}</p>{canUndo&&<button className="life-button life-quiet" type="button" disabled={!ready} onClick={restore}>{c.undo} ↶</button>}</div>
 </div></div><p className="life-bottom-note">{language==='ru'?'Переезд не заканчивается прилётом. Продолжай свой маршрут здесь.':language==='en'?'The journey continues after arrival. Make this chapter your own.':'到着してからも、あなたの道は続きます。'}</p></main>;
}
export function LifePage(){return <LifeProvider><LifeContent/></LifeProvider>;}
