import {useId,useState} from 'react';
import {products} from './catalogue';
import {recipes,recipeById} from './recipes';
import {basketFor,basketTotals,menuMeals} from './model';
import {days} from './copy';
import {useLife} from './LifeContext';
import type {BasketRow,Product} from './types';

export function PriceEditor({product}:{product:Product}){
 const {c,language,state,change,ready,unit}=useLife(),price=state.prices[product.id]??product.planningPrice,size=state.packSizes[product.id]??product.pack;
 const [invalid,setInvalid]=useState<'prices'|'packSizes'|null>(null),errorId=useId();
 const input=(field:'prices'|'packSizes',raw:string,element:HTMLInputElement)=>{
  const value=raw.trim()===''?NaN:Number(raw),minimum=field==='prices'?0:1;
  if(!Number.isFinite(value)||value<minimum||value>1_000_000||!Number.isInteger(value)){
   element.value=String(field==='prices'?price:size);setInvalid(field);return;
  }
  setInvalid(null);change(previous=>({...previous,[field]:{...previous[field],[product.id]:value}}));
 };
 return <fieldset className="life-price-editor" disabled={!ready}><legend className="site-sr-only">{product.name[language]}</legend><label>{c.price}<input key={`price:${price}`} type="number" min="0" max="1000000" step="1" inputMode="numeric" defaultValue={price} aria-invalid={invalid==='prices'||undefined} aria-describedby={invalid==='prices'?errorId:undefined} onBlur={event=>input('prices',event.target.value,event.target)} onKeyDown={event=>{if(event.key==='Enter')event.currentTarget.blur();}}/></label><label>{c.size} · {unit(product.unit)}<input key={`size:${size}`} type="number" min="1" max="1000000" step="1" inputMode="numeric" defaultValue={size} aria-invalid={invalid==='packSizes'||undefined} aria-describedby={invalid==='packSizes'?errorId:undefined} onBlur={event=>input('packSizes',event.target.value,event.target)} onKeyDown={event=>{if(event.key==='Enter')event.currentTarget.blur();}}/></label>{invalid&&<p id={errorId} className="life-input-error" role="status">{language==='ru'?`Введи целое число от ${invalid==='prices'?0:1} до 1 000 000. Прежнее значение сохранено.`:language==='en'?`Enter a whole number from ${invalid==='prices'?0:1} to 1,000,000. The previous value is kept.`:`${invalid==='prices'?0:1}〜1,000,000の整数を入力してください。以前の値は変更していません。`}</p>}</fieldset>;
}
export function ProductCatalogue({selected}:{selected?:string}){
 const {c,language,state,change,ready,unit}=useLife(),[query,setQuery]=useState('');
 const rows=products.filter(product=>(!selected||product.id===selected)&&[...Object.values(product.name),product.japanese,product.reading,...(product.aliases??[])].join(' ').toLowerCase().includes(query.toLowerCase().trim()));
 return <section><div className="life-section-heading"><div><p className="life-eyebrow">{c.productTitle}</p><h2 id="lifeSectionTitle" tabIndex={-1}>{c.products}</h2></div><span className="life-count">{rows.length} / {products.length}</span></div>
  {selected?<a className="life-back" href="#products">← {c.products}</a>:<label className="life-search life-product-search"><span>{c.searchProduct}</span><input type="search" value={query} onChange={event=>setQuery(event.target.value)} maxLength={120}/></label>}
  <p className="life-price-note">{c.assumptions}</p><p className="life-small">{c.assumptionDate}</p><p className="life-small">{language==='ru'?'Для расчёта вводи итоговую цену с налогом. Размер упаковки и съедобный вес проверь у своей покупки.':language==='en'?'Enter the final tax-inclusive price. Check your actual pack size and edible weight.':'税込みの合計価格を入力し、実際の内容量と可食部の重量を確認してください。'}</p>
  {rows.length?<div className="life-product-grid">{rows.map(product=><article className="life-product-card life-panel" key={product.id}><div className="life-product-word" lang="ja"><strong>{product.japanese}</strong><span>{product.reading}</span></div><h3>{product.name[language]}</h3><p>{product.tip[language]}</p><p className="life-small">{c.pack}: {state.packSizes[product.id]??product.pack} {unit(product.unit)} · {Object.hasOwn(state.prices,product.id)?c.ownPrice:c.modelPrice}</p><PriceEditor product={product}/><label className="life-check"><input type="checkbox" disabled={!ready} checked={state.owned.includes(product.id)} onChange={event=>{const checked=event.target.checked;change(previous=>({...previous,owned:checked?[...previous.owned,product.id]:previous.owned.filter(id=>id!==product.id)}));}}/>{c.owned}</label></article>)}</div>:<p className="life-empty" role="status">{c.noResults}</p>}
 </section>;
}
export function BasketTotals({rows}:{rows:readonly BasketRow[]}){
 const {c,money,language}=useLife(),totals=basketTotals(rows);
 return <><dl className="life-totals"><div><dt>{c.used}</dt><dd>≈ {money(totals.used)}</dd></div><div><dt>{c.checkout}</dt><dd>≈ {money(totals.checkout)}</dd></div><div><dt>{c.remaining}</dt><dd>≈ {money(totals.remaining)}</dd></div></dl><p className="life-small">{c.costExplanation}</p><p className="life-small">{language==='ru'?'Отмечай «Уже есть дома», только если имеющегося количества хватит на все выбранные блюда.':language==='en'?'Mark “Already at home” only when you have enough for every selected dish.':'「家にある」は、選んだ料理すべてに足りる量がある場合に付けてください。'}</p></>;
}
export function WeeklyMenu(){
 const {c,language,state,change,ready,notify}=useLife(),meals=menuMeals(state.menu,state.people),rows=basketFor(meals,state);
 const append=()=>{
  const merged=state.meals.map(meal=>({...meal}));
  for(const meal of meals){const found=merged.find(item=>item.recipe===meal.recipe);if(found)found.servings+=meal.servings;else merged.push({...meal});}
  if(merged.some(item=>item.servings>42)){notify('weekLimit');return;}
  change(previous=>({...previous,meals:merged,checked:[]}));notify('weekAdded');
 };
 return <section><p className="life-eyebrow">{c.menu}</p><h2 id="lifeSectionTitle" tabIndex={-1}>{c.weekTitle}</h2><p className="life-intro">{c.weekNote}</p><label className="life-people">{c.people}<select disabled={!ready} value={state.people} onChange={event=>{const people=Number(event.target.value);change(previous=>({...previous,people}));}}>{[1,2,3,4,5,6].map(n=><option key={n}>{n}</option>)}</select></label>
  <div className="life-week">{state.menu.map((id,i)=><div className="life-week-day" key={i}><span className="life-day-number" aria-hidden="true">0{i+1}</span><label><strong>{days[language][i]}</strong><select aria-label={days[language][i]} disabled={!ready} value={id} onChange={event=>{const recipe=event.target.value;change(previous=>({...previous,menu:previous.menu.map((old,index)=>index===i?recipe:old)}));}}><option value="">{c.skip}</option>{recipes.map(recipe=><option value={recipe.id} key={recipe.id}>{recipe.name[language]}</option>)}</select></label>{id&&<a href={`#recipe/${id}`} aria-label={`${c.cook}: ${recipeById.get(id)?.name[language]}`}>↗</a>}</div>)}</div>
  <BasketTotals rows={rows}/><p className="life-price-note">{c.assumptions}</p><div className="life-actions"><button className="life-button life-primary" disabled={!ready||!meals.length} onClick={append}>{c.weekAdd} +</button><a href="#shopping">{c.shopping} →</a></div>
 </section>;
}
export function ShoppingList(){
 const {c,language,state,change,ready,money,unit}=useLife(),[confirm,setConfirm]=useState(false);
 const rows=basketFor(state.meals,state);
 return <section><div className="life-section-heading"><div><p className="life-eyebrow">{c.meals}</p><h2 id="lifeSectionTitle" tabIndex={-1}>{c.shopping}</h2></div><span className="life-count">{rows.filter(row=>!row.owned&&!row.checked).length}</span></div>
  {!state.meals.length?<div className="life-empty"><h3>{c.empty}</h3><p>{c.emptyHint}</p><a href="#recipes" className="life-button life-primary">{c.allRecipes} →</a></div>:<>
   <div className="life-selected-meals">{state.meals.map(meal=><div key={meal.recipe}><a href={`#recipe/${meal.recipe}`}>{recipeById.get(meal.recipe)!.name[language]}</a><span>× {meal.servings}</span><button type="button" disabled={!ready} aria-label={`${c.remove}: ${recipeById.get(meal.recipe)!.name[language]}`} onClick={()=>change(previous=>({...previous,meals:previous.meals.filter(item=>item.recipe!==meal.recipe)}))}>×</button></div>)}</div>
   <BasketTotals rows={rows}/><p className="life-price-note">{c.assumptions}</p><div className="life-shopping-rows">{rows.map(row=><article key={row.product.id} className={`life-shopping-row${row.owned?' is-owned':''}${row.checked?' is-checked':''}`}><div className="life-shopping-name"><label className="life-check"><input type="checkbox" disabled={!ready||row.owned} checked={row.checked} aria-label={`${c.checked}: ${row.product.name[language]}`} onChange={event=>{const checked=event.target.checked;change(previous=>({...previous,checked:checked?[...previous.checked,row.product.id]:previous.checked.filter(id=>id!==row.product.id)}));}}/><strong>{row.product.name[language]}</strong></label><span lang="ja">{row.product.japanese} · {row.product.reading}</span></div><div className="life-shopping-amount"><strong>{row.amount} {unit(row.product.unit)}</strong><span>{row.packs} {c.packs} × {row.packSize} {unit(row.product.unit)}</span><b>{row.owned?'—':money(row.purchaseCost)}</b></div><PriceEditor product={row.product}/><label className="life-check"><input type="checkbox" disabled={!ready} checked={row.owned} onChange={event=>{const checked=event.target.checked;change(previous=>({...previous,owned:checked?[...previous.owned,row.product.id]:previous.owned.filter(id=>id!==row.product.id)}));}}/>{c.owned}: {row.product.name[language]}</label></article>)}</div>
   {!confirm?<button className="life-button life-quiet" disabled={!ready} type="button" onClick={()=>setConfirm(true)}>{c.clear}</button>:<div className="life-confirm" role="group" aria-label={c.clear}><p>{c.clearAsk}</p><button className="life-button" onClick={()=>{change(previous=>({...previous,meals:[],checked:[]}));setConfirm(false);}}>{c.confirm}</button><button className="life-button life-quiet" onClick={()=>setConfirm(false)}>{c.cancel}</button></div>}
  </>}<p className="life-storage-note">{c.localOnly}</p>
 </section>;
}
