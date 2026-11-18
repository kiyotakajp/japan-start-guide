import test,{afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM,VirtualConsole} from 'jsdom';
import {App} from '../frontend/App';
import {lifeStorageKey,stageStorageKey} from '../frontend/life/types';
import {lifeCopy} from '../frontend/life/copy';
import {emptyLifeState} from '../frontend/life/model';
import {pageConfig} from '../frontend/pages';
import {recipes} from '../frontend/life/recipes';
const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'https://guide.example/life.html',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
const w=dom.window;
for(const key of ['window','document','Node','HTMLElement','HTMLInputElement','Event','MouseEvent','FormData','StorageEvent','navigator'] as const)Object.defineProperty(globalThis,key,{value:key==='window'?w:w[key],configurable:true,writable:true});
Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true,requestAnimationFrame:w.requestAnimationFrame.bind(w),cancelAnimationFrame:w.cancelAnimationFrame.bind(w)});
w.matchMedia=()=>Object.assign(new w.EventTarget(),{matches:false,media:'',onchange:null,addListener(){},removeListener(){}});
w.HTMLElement.prototype.scrollIntoView=function(){};
const {render,cleanup,fireEvent,act}=await import('@testing-library/react');
afterEach(()=>{cleanup();w.localStorage.clear();w.history.replaceState(null,'','/life.html');});
function open(hash=''){w.history.replaceState(null,'','/life.html'+hash);return render(<App page="life"/>);}
function go(hash:string){act(()=>{w.history.replaceState(null,'',hash);w.dispatchEvent(new w.HashChangeEvent('hashchange'));});}

test('all eighteen recipe cards and detail pages have their own matching illustration without changing saved shopping',()=>{
 const state=emptyLifeState();state.meals=[{recipe:'udon',servings:2}];const raw=JSON.stringify(state);w.localStorage.setItem(lifeStorageKey,raw);
 const v=open('#recipes');const cards=v.container.querySelectorAll('.life-recipe-card');
 assert.equal(cards.length,18);assert.equal(v.container.querySelectorAll('.life-recipe-compact').length,0);
 for(const [index,recipe] of recipes.entries()){
  assert.equal(recipe.image,recipe.id+'-v1.webp');
  const img=cards[index]!.querySelector('img')!;
  assert.equal(img.getAttribute('src'),'/assets/images/everyday/'+recipe.image);
  assert.equal(img.getAttribute('loading'),'lazy');assert.equal(img.getAttribute('width'),'768');assert.equal(img.getAttribute('height'),'512');
 }
 for(const recipe of recipes){
  go('#recipe/'+recipe.id);const img=v.container.querySelector('.life-detail figure img')!;
  assert.equal(img.getAttribute('src'),'/assets/images/everyday/'+recipe.image);assert.equal(img.getAttribute('alt'),recipe.name.ru);
  assert.match(v.container.querySelector('figcaption')!.textContent!,/создана с ИИ/);
 }
 assert.equal(w.localStorage.getItem(lifeStorageKey),raw);
});
test('new recipe scales dry pasta, appends to an older basket and survives reload in every language',()=>{
 const state=emptyLifeState();state.meals=[{recipe:'curry',servings:1}];state.prices.rice=999;state.owned=['rice'];
 w.localStorage.setItem(lifeStorageKey,JSON.stringify(state));w.localStorage.setItem('jsg-personal-route-v1','keep route');
 const v=open('#recipe/tuna-pasta');fireEvent.change(v.getByLabelText('Порций'),{target:{value:'3'}});assert.ok(v.getByText('300 г'));assert.ok(v.getByText('600 г'));
 assert.ok(v.getByText(/На одну порцию учтено 100 г сухих спагетти/));assert.equal(v.queryByText(lifeCopy.ru.riceNote),null);
 fireEvent.click(v.getByRole('button',{name:'日本語'}));assert.equal(v.container.querySelector('.life-detail-price small')!.textContent,'/ 3人分');
 fireEvent.click(v.getByRole('button',{name:'Русский'}));
 fireEvent.click(v.getByRole('button',{name:/В список покупок/}));const saved=JSON.parse(w.localStorage.getItem(lifeStorageKey)!);
 assert.deepEqual(saved.meals,[{recipe:'curry',servings:1},{recipe:'tuna-pasta',servings:3}]);assert.equal(saved.prices.rice,999);assert.deepEqual(saved.owned,['rice']);
 go('#menu');for(const select of v.container.querySelectorAll('.life-week-day select'))assert.equal(select.querySelectorAll('option').length,19);
 cleanup();const next=open('#shopping');assert.ok(next.getByRole('button',{name:'Убрать блюдо: Паста с тунцом и помидорами'}));
 for(const lang of ['jp','en','ru'] as const){fireEvent.click(next.getByRole('button',{name:lang==='ru'?'Русский':lang==='en'?'English':'日本語'}));assert.ok(next.getByRole('heading',{name:lifeCopy[lang].shopping}));}
 assert.equal(w.localStorage.getItem('jsg-personal-route-v1'),'keep route');assert.deepEqual(JSON.parse(w.localStorage.getItem(lifeStorageKey)!).meals,saved.meals);
});
test('deep recipe links scale portions, add shopping and preserve every unrelated storage key',()=>{
 w.localStorage.setItem('jsg-personal-route-v1','untouched route draft');w.localStorage.setItem('other-project','untouched');
 const v=open('#recipe/oyakodon');fireEvent.change(v.getByLabelText('Порций'),{target:{value:'2'}});
 assert.ok(v.getByText('240 г'));assert.ok(v.getByText(/200 мл воды/));
 fireEvent.click(v.getByRole('button',{name:/В список покупок/}));
 const saved=JSON.parse(w.localStorage.getItem(lifeStorageKey)!);assert.deepEqual(saved.meals,[{recipe:'oyakodon',servings:2}]);assert.equal(w.localStorage.getItem('jsg-personal-route-v1'),'untouched route draft');assert.equal(w.localStorage.getItem('other-project'),'untouched');
 go('#shopping');assert.ok(v.getByRole('heading',{name:'Список покупок'}));assert.ok(v.getByLabelText('Куплено: Куриное бедро без кости'));
 fireEvent.click(v.getByLabelText('Куплено: Куриное бедро без кости'));assert.ok(JSON.parse(w.localStorage.getItem(lifeStorageKey)!).checked.includes('chicken'));
});
test('shopping prices and sizes commit on blur, survive remount, and never call an account API',()=>{
 const state=emptyLifeState();state.meals=[{recipe:'teriyaki',servings:3}];w.localStorage.setItem(lifeStorageKey,JSON.stringify(state));
 const v=open('#shopping');const rows=v.container.querySelectorAll('.life-shopping-row');const chicken=[...rows].find(row=>row.textContent?.includes('Куриное бедро'))!;
 const inputs=chicken.querySelectorAll<HTMLInputElement>('input[type=number]');fireEvent.change(inputs[0]!,{target:{value:'800'}});fireEvent.blur(inputs[0]!);fireEvent.change(inputs[1]!,{target:{value:'200'}});fireEvent.blur(inputs[1]!);
 const saved=JSON.parse(w.localStorage.getItem(lifeStorageKey)!);assert.equal(saved.prices.chicken,800);assert.equal(saved.packSizes.chicken,200);assert.match(chicken.textContent??'',/2\s?400/);
 cleanup();const next=open('#shopping');assert.ok(next.container.textContent?.includes('2 400'));assert.equal(w.localStorage.getItem('csrfToken'),null);
});
test('clear is confirmed, keeps prices/pantry and can be undone',()=>{
 const state=emptyLifeState();state.meals=[{recipe:'curry',servings:1}];state.prices.rice=999;state.owned=['rice'];w.localStorage.setItem(lifeStorageKey,JSON.stringify(state));
 const v=open('#shopping');fireEvent.click(v.getByRole('button',{name:'Очистить выбранные блюда'}));assert.equal(JSON.parse(w.localStorage.getItem(lifeStorageKey)!).meals.length,1);
 fireEvent.click(v.getByRole('button',{name:'Убрать блюда'}));let saved=JSON.parse(w.localStorage.getItem(lifeStorageKey)!);assert.equal(saved.meals.length,0);assert.equal(saved.prices.rice,999);assert.deepEqual(saved.owned,['rice']);
 fireEvent.click(v.getByRole('button',{name:/Отменить последнее действие/}));saved=JSON.parse(w.localStorage.getItem(lifeStorageKey)!);assert.equal(saved.meals.length,1);
});
test('weekly menu persists people, combines repeated dinners and never replaces earlier shopping',()=>{
 const state=emptyLifeState();state.menu=Array(7).fill('curry');state.meals=[{recipe:'oyakodon',servings:1}];w.localStorage.setItem(lifeStorageKey,JSON.stringify(state));const v=open('#menu');
 fireEvent.change(v.getByLabelText('Человек'),{target:{value:'2'}});fireEvent.click(v.getByRole('button',{name:/Добавить неделю/}));const saved=JSON.parse(w.localStorage.getItem(lifeStorageKey)!);assert.equal(saved.people,2);assert.deepEqual(saved.meals,[{recipe:'oyakodon',servings:1},{recipe:'curry',servings:14}]);
});
test('all three languages work with the same basket, metadata and no user-data rewrite on language changes',()=>{
 const state=emptyLifeState();state.meals=[{recipe:'curry',servings:2}];const raw=JSON.stringify(state);w.localStorage.setItem(lifeStorageKey,raw);
 const v=open('#shopping');for(const lang of ['ru','en','jp'] as const){fireEvent.click(v.getByRole('button',{name:lang==='ru'?'Русский':lang==='en'?'English':'日本語'}));assert.ok(v.getByRole('heading',{name:lifeCopy[lang].shopping}));assert.equal(w.document.title,pageConfig.life.metadata[lang].title);assert.equal(w.localStorage.getItem(lifeStorageKey),raw);}
});
test('corrupt storage has a visible warning; product search and unknown deep links remain safe',()=>{
 w.localStorage.setItem(lifeStorageKey,'{corrupt');const v=open('#products');assert.ok(v.getByText(/Не удалось прочитать/));assert.equal(w.localStorage.getItem(lifeStorageKey),'{corrupt');fireEvent.change(v.getByLabelText('Найти продукт'),{target:{value:'しょうゆ'}});assert.equal(v.container.querySelectorAll('.life-product-card').length,1);
 go('#recipe/missing');assert.ok(v.getByRole('heading',{name:'Такого рецепта пока нет'}));
});
test('home has two reversible entry points; choosing an audience touches only its own key',()=>{
 const v=render(<App page="home"/>);const link=v.getByRole('link',{name:/Уже живу в Японии/});assert.equal(link.getAttribute('href'),'life.html');fireEvent.click(link);assert.equal(w.localStorage.getItem(stageStorageKey),'life');assert.equal(w.localStorage.getItem(lifeStorageKey),null);assert.ok(v.getByRole('link',{name:/Хочу в Японию/}));
});

test('invalid prices and zero package sizes visibly reject input without corrupting saved totals',()=>{
 const v=open('#products/rice');const inputs=v.container.querySelectorAll<HTMLInputElement>('input[type=number]');
 fireEvent.change(inputs[0]!,{target:{value:'-1'}});fireEvent.blur(inputs[0]!);
 assert.equal(inputs[0]!.getAttribute('aria-invalid'),'true');assert.ok(v.getByText(/Прежнее значение сохранено/));assert.equal(w.localStorage.getItem(lifeStorageKey),null);
 fireEvent.change(inputs[1]!,{target:{value:'0'}});fireEvent.blur(inputs[1]!);assert.equal(inputs[1]!.getAttribute('aria-invalid'),'true');assert.equal(w.localStorage.getItem(lifeStorageKey),null);
 fireEvent.change(inputs[1]!,{target:{value:'500'}});fireEvent.blur(inputs[1]!);assert.equal(v.container.querySelectorAll('input[aria-invalid=true]').length,0);assert.equal(JSON.parse(w.localStorage.getItem(lifeStorageKey)!).packSizes.rice,500);
});

test('another-tab updates and clear-all events refresh the cart without rewriting unrelated storage',()=>{
 const v=open('#shopping');const state=emptyLifeState();state.meals=[{recipe:'curry',servings:1}];
 act(()=>{w.dispatchEvent(new w.StorageEvent('storage',{key:lifeStorageKey,newValue:JSON.stringify(state)}));});
 assert.ok(v.getByRole('button',{name:'Убрать блюдо: Японское карри'}));
 act(()=>{w.dispatchEvent(new w.StorageEvent('storage',{key:null,newValue:null}));});
 assert.ok(v.getByRole('heading',{name:'Пока нет списка покупок'}));assert.equal(w.localStorage.getItem(lifeStorageKey),null);
});
