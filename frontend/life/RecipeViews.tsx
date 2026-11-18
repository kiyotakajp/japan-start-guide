import {useState} from 'react';
import {productById} from './catalogue';
import {allergens} from './copy';
import {addMeal,matchingRecipes,recipeCost,scaledStep} from './model';
import {recipes,recipeById} from './recipes';
import {useLife} from './LifeContext';
import type {Recipe} from './types';

export function RecipeCard({recipe}:{recipe:Recipe}){
 const {c,language,money,state}=useLife();
 return <article className={`life-recipe-card${recipe.image?'':' life-recipe-compact'}`}>
  <a href={`#recipe/${recipe.id}`} className="life-recipe-cover" tabIndex={-1} aria-hidden="true">{recipe.image?<img src={`/assets/images/everyday/${recipe.image}`} width="768" height="512" loading="lazy" decoding="async" alt=""/>:<span lang="ja">{recipe.japanese}</span>}</a>
  <div className="life-recipe-content"><p className="life-japanese" lang="ja">{recipe.japanese}</p><h3><a href={`#recipe/${recipe.id}`}>{recipe.name[language]}</a></h3><div className="life-meta"><span>≈ {money(recipeCost(recipe,state))} / {c.portion}</span><span>{recipe.minutes} {c.minutes}</span></div><div className="life-card-bottom"><span className="life-tag">{recipe.difficulty==='easy'?c.easy:c.practice}</span><a href={`#recipe/${recipe.id}`}>{c.cook} <span aria-hidden="true">↗</span></a></div></div>
 </article>;
}
export function RecipeCatalogue(){
 const {c,language,state}=useLife();
 const [query,setQuery]=useState(''),[minutes,setMinutes]=useState(120),[pan,setPan]=useState(false),[max,setMax]=useState(Infinity);
 const rows=matchingRecipes(query,minutes,pan,state,max);
 const reset=()=>{setQuery('');setMinutes(120);setPan(false);setMax(Infinity);};
 return <section aria-labelledby="lifeSectionTitle"><div className="life-section-heading"><div><p className="life-eyebrow">{c.featured}</p><h2 id="lifeSectionTitle" tabIndex={-1}>{c.recipes}</h2></div><span className="life-count">{rows.length} / {recipes.length}</span></div>
  <div className="life-filters"><label className="life-search"><span>{c.search}</span><input type="search" value={query} onChange={event=>setQuery(event.target.value)} maxLength={120} placeholder={language==='ru'?'Например, курица или たまご':language==='en'?'For example, chicken or たまご':'例：鶏肉・たまご'}/></label>
   <label><span>{c.time}</span><select value={minutes} onChange={event=>setMinutes(Number(event.target.value))}><option value={120}>{c.anyTime}</option>{[15,20,35].map(n=><option value={n} key={n}>{c.upTo} {n} {c.minutes}</option>)}</select></label>
   <label><span>{c.maxCost}</span><select value={max} onChange={event=>setMax(Number(event.target.value))}><option value={Infinity}>{c.anyPrice}</option>{[200,300,500].map(n=><option value={n} key={n}>≤ {n} ¥</option>)}</select></label>
   <label className="life-check"><input type="checkbox" checked={pan} onChange={event=>setPan(event.target.checked)}/>{c.pan}</label><button className="life-button life-quiet" type="button" onClick={reset}>{c.reset}</button>
  </div><p className="life-small">{c.riceNote}</p><p className="life-price-note">{c.assumptions} <a href="#products">{c.products} →</a></p>
  {rows.length?<div className="life-recipe-grid">{rows.map(recipe=><RecipeCard recipe={recipe} key={recipe.id}/>)}</div>:<p className="life-empty" role="status">{c.noResults}</p>}
 </section>;
}
export function RecipeDetail({id}:{id:string}){
 const {c,language,state,ready,change,notify,money,unit}=useLife(),[servings,setServings]=useState(1);
 const recipe=recipeById.get(id);
 if(!recipe)return <section><h2 id="lifeSectionTitle" tabIndex={-1}>{c.notFound}</h2><a href="#recipes">{c.back} →</a></section>;
 const add=()=>{
  const next=addMeal(state,recipe.id,servings);
  if(next===state){notify('addLimit');return;}
  change(previous=>addMeal(previous,recipe.id,servings));notify('added');
 };
 return <article className="life-detail"><a className="life-back" href="#recipes">← {c.back}</a><div className="life-detail-top">
  <div><p className="life-japanese" lang="ja">{recipe.japanese}</p><h2 id="lifeSectionTitle" tabIndex={-1}>{recipe.name[language]}</h2><div className="life-meta"><span>{recipe.minutes} {c.minutes}</span><span>{recipe.equipment==='pan'?c.pan:recipe.equipment==='pot'?c.pot:c.noEquipment}</span><span>{recipe.difficulty==='easy'?c.easy:c.practice}</span></div><p className="life-detail-price">≈ {money(recipeCost(recipe,state)*servings)} <small>/ {language==='jp'?`${servings}人分`:`${servings} ${c.portion}`}</small></p><p className="life-small">{c.used}</p>
   <div className="life-actions"><label>{c.servings}<select value={servings} onChange={event=>setServings(Number(event.target.value))}>{[1,2,3,4,5,6].map(n=><option key={n}>{n}</option>)}</select></label><button className="life-button life-primary" type="button" disabled={!ready} onClick={add}>{c.add} +</button><a href="#shopping">{c.shopping} →</a></div>
  </div>{recipe.image&&<figure><img src={`/assets/images/everyday/${recipe.image}`} width="768" height="512" alt={recipe.name[language]} decoding="async"/><figcaption>{c.photo}</figcaption></figure>}
 </div><p className="life-price-note">{c.assumptions}</p><div className="life-detail-columns"><section className="life-panel"><h3>{c.ingredients}</h3><ul className="life-ingredients">{recipe.ingredients.map(row=>{const product=productById.get(row.product)!;return <li key={row.product}><a href={`#products/${product.id}`}>{product.name[language]}<small lang="ja">{product.japanese} · {product.reading}</small></a><strong>{row.amount*servings} {unit(product.unit)}</strong></li>;})}</ul></section><section className="life-panel"><h3>{c.steps}</h3><ol className="life-steps">{recipe.steps.map((step,i)=><li key={i}><span aria-hidden="true">0{i+1}</span><p>{scaledStep(step[language],servings)}</p></li>)}</ol></section></div>
 <aside className="life-safety"><h3>{c.tips}</h3><p>{recipe.tip[language]}</p>{recipe.ingredients.some(row=>row.product==='rice')&&<p>{c.riceNote}</p>}<p><strong>{c.allergens}: </strong>{recipe.allergens.map(key=>allergens[key]?.[language]??key).join(', ')}.</p><p>{c.allergenNote}</p><a href="#guide">{c.safety} →</a></aside>
 <p className="life-small">{language==='ru'?'Собственные упрощённые адаптации домашней кухни, не копии рецептов производителя.':language==='en'?'Our simplified home-cooking adaptations, not copies of a manufacturer’s recipes.':'家庭料理を簡単にした独自のアレンジです。メーカーのレシピを転載したものではありません。'}</p>
 </article>;
}
