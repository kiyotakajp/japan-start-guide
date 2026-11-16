import test from 'node:test';
import assert from 'node:assert/strict';
import {products,productById} from '../frontend/life/catalogue';
import {recipes,recipeById,defaultMenu} from '../frontend/life/recipes';
import {addMeal,basketFor,basketTotals,emptyLifeState,matchingRecipes,menuMeals,normalizeLifeState,parseLifeStorage,recipeCost,scaledStep} from '../frontend/life/model';
import {lifeCopy} from '../frontend/life/copy';
import {sources,shops} from '../frontend/life/guides';

test('food catalogue is complete, stable and localized; prices are explicitly assumptions',()=>{
 assert.equal(products.length,20);assert.equal(recipes.length,12);
 assert.equal(new Set(products.map(row=>row.id)).size,20);assert.equal(new Set(recipes.map(row=>row.id)).size,12);
 for(const product of products){assert.ok(product.pack>0);assert.ok(product.planningPrice>0);assert.ok(product.japanese&&product.reading);for(const lang of ['ru','en','jp'] as const)assert.ok(product.name[lang]&&product.tip[lang]);}
 for(const recipe of recipes){assert.ok(recipe.ingredients.length>=3);assert.ok(recipe.steps.length>=3);for(const row of recipe.ingredients){assert.ok(productById.has(row.product));assert.ok(row.amount>0);}for(const lang of ['ru','en','jp'] as const){assert.ok(recipe.name[lang]);assert.ok(recipe.steps.every(step=>step[lang].length>10));assert.ok(recipe.tip[lang]);}}
 for(const lang of ['ru','en','jp'] as const)assert.deepEqual(Object.keys(lifeCopy[lang]).sort(),Object.keys(lifeCopy.ru).sort());
 assert.match(lifeCopy.ru.assumptions,/не ценники/);assert.match(lifeCopy.en.weekNote,/not a complete diet/);
 for(const source of [...sources,...shops])assert.equal(new URL(source.url).protocol,'https:');
});
test('basket aggregates ingredients before rounding whole packs, without mutating state',()=>{
 const state=emptyLifeState(),before=JSON.stringify(state);
 const rows=basketFor([{recipe:'oyakodon',servings:1},{recipe:'teriyaki',servings:1}],state);
 const chicken=rows.find(row=>row.product.id==='chicken')!;
 assert.equal(chicken.amount,270);assert.equal(chicken.packs,1);assert.equal(chicken.purchaseCost,650);
 const rice=rows.find(row=>row.product.id==='rice')!;assert.equal(rice.amount,150);assert.equal(rice.packs,1);
 assert.equal(JSON.stringify(state),before);assert.ok(basketTotals(rows).checkout>basketTotals(rows).used);
});
test('pantry removes checkout cost, never the economic cost of used ingredients',()=>{
 const state=emptyLifeState(),meal=[{recipe:'oyakodon',servings:1}];
 const original=basketTotals(basketFor(meal,state));
 state.owned=['chicken'];const owned=basketTotals(basketFor(meal,state));
 assert.equal(owned.used,original.used);assert.equal(owned.checkout,original.checkout-650);
 state.checked=['rice'];const checked=basketTotals(basketFor(meal,state));assert.equal(checked.checkout,owned.checkout);assert.equal(checked.remaining,owned.checkout-1800);
});
test('prices and pack sizes are independent; explicit zero is a valid price',()=>{
 const state=emptyLifeState();state.prices.chicken=800;state.packSizes.chicken=200;
 const chicken=basketFor([{recipe:'teriyaki',servings:3}],state).find(row=>row.product.id==='chicken')!;
 assert.equal(chicken.amount,450);assert.equal(chicken.packs,3);assert.equal(chicken.purchaseCost,2400);assert.equal(chicken.portionCost,1800);
 state.prices.chicken=0;assert.equal(basketFor([{recipe:'teriyaki',servings:1}],state).find(row=>row.product.id==='chicken')!.portionCost,0);
});
test('storage schema rejects hostile, unsupported, malformed and unbounded values',()=>{
 assert.equal(parseLifeStorage('{bad').invalid,true);assert.equal(parseLifeStorage('{"version":2}').invalid,true);assert.equal(parseLifeStorage(null).invalid,false);
 const state=normalizeLifeState({version:1,meals:[{recipe:'unknown',servings:1},{recipe:'curry',servings:Infinity},{recipe:'curry',servings:1},{recipe:'curry',servings:2}],prices:{rice:-2,chicken:Infinity,tofu:0,'__proto__':123},packSizes:{rice:0,chicken:200},owned:['rice','rice','missing'],checked:['missing','tofu'],menu:['curry'],people:999});
 assert.deepEqual(state.meals,[{recipe:'curry',servings:3}]);assert.deepEqual(state.owned,['rice']);assert.deepEqual(state.checked,['tofu']);assert.deepEqual(state.prices,{tofu:0});assert.deepEqual(state.packSizes,{chicken:200});assert.equal(state.people,1);assert.deepEqual(state.menu,defaultMenu);assert.equal(Object.getPrototypeOf(state.prices),Object.prototype);
 for(const raw of ['null','[]','42','"hello"'])assert.equal(parseLifeStorage(raw).invalid,true);
});
test('serving limits, invalid IDs and blank days never silently produce extra ingredients',()=>{
 const state=emptyLifeState();assert.equal(addMeal(state,'bad',1),state);assert.equal(addMeal(state,'curry',0),state);assert.equal(addMeal(state,'curry',7),state);
 let next=state;for(let i=0;i<7;i++)next=addMeal(next,'curry',6);assert.equal(next.meals[0]!.servings,42);assert.equal(addMeal(next,'curry',1),next);
 const week=menuMeals(Array(7).fill('curry'),6);assert.equal(week[0]!.servings,42);assert.ok(basketFor(week,state).length>0);assert.deepEqual(menuMeals(['','bad'],1),[]);assert.deepEqual(menuMeals(defaultMenu,NaN),[]);
});
test('filters match Japanese names/readings and ingredient names in every language',()=>{
 const state=emptyLifeState();for(const query of ['курица','chicken','とりももにく','鶏もも肉'])assert.ok(matchingRecipes(query,120,false,state,Infinity).some(row=>row.id==='oyakodon'));
 assert.ok(matchingRecipes('',15,true,state,Infinity).every(row=>row.minutes<=15&&row.equipment==='pan'));
 assert.equal(matchingRecipes('does-not-exist',120,false,state,Infinity).length,0);
 assert.ok(matchingRecipes('',120,false,state,200).every(row=>recipeCost(row,state)<=200));
});
test('scaling changes water, not safe temperatures or timings',()=>{
 assert.equal(scaledStep('250 мл воды, 75 °C минимум 1 минуту',2),'500 мл воды, 75 °C минимум 1 минуту');
 assert.equal(scaledStep('水100mlを加え、75℃で1分。',3),'水300mlを加え、75℃で1分。');
});
test('all supported dinner/household combinations have finite nonnegative totals and round-trip without data loss',()=>{
 for(let people=1;people<=6;people++)for(const recipe of recipes){
  const state=emptyLifeState();state.people=people;state.menu=Array(7).fill(recipe.id);state.meals=menuMeals(state.menu,people);
  const totals=basketTotals(basketFor(state.meals,state));assert.ok(Number.isFinite(totals.checkout)&&totals.checkout>=0);assert.ok(totals.checkout+1e-7>=totals.used);
  assert.deepEqual(normalizeLifeState(JSON.parse(JSON.stringify(state))),state);assert.ok(recipeById.has(state.menu[0]!));
 }
});
