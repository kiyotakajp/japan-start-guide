import type {Language} from '../lib/preferences';

export type LocalText=Readonly<Record<Language,string>>;
export const text=(ru:string,en:string,jp:string):LocalText=>({ru,en,jp});
export type Unit='g'|'ml'|'pc';
export type FoodGroup='staples'|'protein'|'vegetables'|'seasoning';
export interface Product {
 id:string;name:LocalText;japanese:string;reading:string;group:FoodGroup;
 unit:Unit;pack:number;planningPrice:number;tip:LocalText;
 aliases?:readonly string[];
}
export interface Ingredient {product:string;amount:number}
export interface Recipe {
 id:string;name:LocalText;japanese:string;minutes:number;difficulty:'easy'|'practice';
 equipment:'pan'|'pot'|'none';ingredients:readonly Ingredient[];
 steps:readonly LocalText[];tip:LocalText;allergens:readonly string[];image?:string;
}
export interface Meal {recipe:string;servings:number}
/** Deliberately browser-only, unrelated to saved routes or account records. */
export interface LifeState {version:1;meals:Meal[];prices:Record<string,number>;packSizes:Record<string,number>;owned:string[];checked:string[];menu:string[];people:number}
export interface BasketRow {product:Product;amount:number;packSize:number;packs:number;price:number;portionCost:number;purchaseCost:number;owned:boolean;checked:boolean}
export const lifeStorageKey='jsg-everyday-food-v1';
export const stageStorageKey='jsg-visitor-stage-v1';
