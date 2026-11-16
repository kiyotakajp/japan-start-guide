import {products,productById} from './catalogue';
import {defaultMenu,recipes,recipeById} from './recipes';
import type {BasketRow,LifeState,Meal,Recipe} from './types';

export const emptyLifeState=():LifeState=>({version:1,meals:[],prices:{},packSizes:{},owned:[],checked:[],menu:[...defaultMenu],people:1});
const record=(value:unknown):Record<string,unknown>=>value!==null&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
const number=(value:unknown,min:number,max:number):value is number=>typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max;
const ids=(value:unknown)=>Array.isArray(value)?[...new Set(value.filter((id):id is string=>typeof id==='string'&&productById.has(id)))].slice(0,products.length):[];
export function normalizeLifeState(value:unknown):LifeState {
 const source=record(value),state=emptyLifeState();
 if(source.version!==1)return state;
 if(Array.isArray(source.meals))for(const value of source.meals.slice(0,60)){
  const item=record(value);
  if(typeof item.recipe==='string'&&recipeById.has(item.recipe)&&number(item.servings,1,42)&&Number.isInteger(item.servings)){
   const found=state.meals.find(meal=>meal.recipe===item.recipe);
   if(found)found.servings=Math.min(42,found.servings+item.servings);else state.meals.push({recipe:item.recipe,servings:item.servings});
  }
 }
 for(const product of products){
  const price=record(source.prices)[product.id],packSize=record(source.packSizes)[product.id];
  if(number(price,0,1_000_000))state.prices[product.id]=price;
  if(number(packSize,1,1_000_000))state.packSizes[product.id]=packSize;
 }
 state.owned=ids(source.owned);state.checked=ids(source.checked);
 if(Array.isArray(source.menu)&&source.menu.length===7)state.menu=source.menu.map(id=>typeof id==='string'&&recipeById.has(id)?id:'');
 if(number(source.people,1,6)&&Number.isInteger(source.people))state.people=source.people;
 return state;
}
export function parseLifeStorage(raw:string|null):{state:LifeState;invalid:boolean}{
 if(!raw)return {state:emptyLifeState(),invalid:false};
 try{const value:unknown=JSON.parse(raw);return {state:normalizeLifeState(value),invalid:record(value).version!==1};}
 catch{return {state:emptyLifeState(),invalid:true};}
}
export function addMeal(state:LifeState,recipe:string,servings:number):LifeState {
 if(!recipeById.has(recipe)||!Number.isInteger(servings)||servings<1||servings>6)return state;
 const existing=state.meals.find(item=>item.recipe===recipe);
 if(existing&&existing.servings+servings>42)return state;
 return {...state,checked:[],meals:existing?state.meals.map(item=>item.recipe===recipe?{...item,servings:item.servings+servings}:item):[...state.meals,{recipe,servings}]};
}
export function basketFor(meals:readonly Meal[],state:Pick<LifeState,'prices'|'packSizes'|'owned'|'checked'>):BasketRow[]{
 const amounts=new Map<string,number>();
 for(const meal of meals){
  const recipe=recipeById.get(meal.recipe);
  if(!recipe||!Number.isInteger(meal.servings)||meal.servings<1||meal.servings>42)continue;
  for(const row of recipe.ingredients)amounts.set(row.product,(amounts.get(row.product)??0)+row.amount*meal.servings);
 }
 return products.flatMap(product=>{
  const amount=amounts.get(product.id);if(!amount)return [];
  const ownPrice=state.prices[product.id],ownSize=state.packSizes[product.id];
  const price=number(ownPrice,0,1_000_000)?ownPrice:product.planningPrice;
  const packSize=number(ownSize,1,1_000_000)?ownSize:product.pack;
  const packs=Math.ceil((amount-1e-8)/packSize),owned=state.owned.includes(product.id);
  return [{product,amount,packSize,packs,price,portionCost:amount/packSize*price,purchaseCost:owned?0:packs*price,owned,checked:state.checked.includes(product.id)}];
 });
}
export const basketTotals=(rows:readonly BasketRow[])=>({used:rows.reduce((sum,row)=>sum+row.portionCost,0),checkout:rows.reduce((sum,row)=>sum+row.purchaseCost,0),remaining:rows.filter(row=>!row.checked).reduce((sum,row)=>sum+row.purchaseCost,0)});
export const recipeCost=(recipe:Recipe,state:LifeState)=>basketTotals(basketFor([{recipe:recipe.id,servings:1}],state)).used;
/** Only explicit liquid measurements scale; safety temperatures and timings do not. */
export const scaledStep=(step:string,servings:number)=>step.replace(/(\d+)(\s*(?:мл|ml))/g,(_match:string,amount:string,suffix:string)=>String(Number(amount)*servings)+suffix);
export function menuMeals(menu:readonly string[],servings:number):Meal[]{
 if(!Number.isInteger(servings)||servings<1||servings>6)return [];
 const meals:Meal[]=[];
 for(const id of menu.slice(0,7))if(recipeById.has(id)){
  const existing=meals.find(item=>item.recipe===id);
  if(existing)existing.servings+=servings;else meals.push({recipe:id,servings});
 }
 return meals;
}
export function matchingRecipes(query:string,limitMinutes:number,panOnly:boolean,state:LifeState,maxPrice:number):readonly Recipe[]{
 const needle=query.trim().toLocaleLowerCase().slice(0,120);
 return recipes.filter(recipe=>recipe.minutes<=limitMinutes&&(!panOnly||recipe.equipment==='pan')&&recipeCost(recipe,state)<=maxPrice&&(!needle||[
  recipe.japanese,...Object.values(recipe.name),...recipe.ingredients.flatMap(row=>{const p=productById.get(row.product);return p?[p.japanese,p.reading,...Object.values(p.name),...(p.aliases??[])]:[];})
 ].join(' ').toLocaleLowerCase().includes(needle)));
}
