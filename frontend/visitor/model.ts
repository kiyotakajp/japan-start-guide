import type {Language} from '../lib/i18n';
import {localeFor} from '../travel/budget-currency';
import type {RateState} from '../travel/budget-currency';
import {visitorCopy,visitorCurrencies,visitorRangeCopy} from './data';
import type {VisitorCurrency} from './data';

export const isVisitorCurrency=(value:unknown):value is VisitorCurrency=>visitorCurrencies.some(code=>code===value);
/** The original bounded, explicit-yen parser. Never infer currency from a bare number. */
export function parseVisitorYen(value:string):number[]|null {
  if(typeof value!=='string')return null;
  if(!/[¥￥円]|\bJPY\b|иен/i.test(value)||/万|億|%/.test(value))return null;
  const clean=value.replace(/[¥￥円]|\bJPY\b|иен/gi,'').replace(/[≈~]/g,'').trim(),parts=clean.split(/\s*[–—]\s*/);
  if(parts.length>2)return null;
  const values=parts.map(part=>/^\+?(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)$/.test(part.trim())?Number(part.replace(/[ ,\s]/g,'')):NaN);
  return values.every(value=>Number.isSafeInteger(value)&&value>=0&&value<=1e12)&&(values.length===1||values[0]!<=values[1]!)?values:null;
}
export interface VisitorModel {
  language:Language;currency:VisitorCurrency;amount:string;rate:string;manual:boolean;state:RateState;low:number|null;high:number|null;
}
export function visitorPresentation(s:VisitorModel){
  const copy=visitorCopy[s.language],value=s.amount.trim()===''?NaN:Number(s.amount),item=s.state.rates[s.currency];
  const factor=s.manual?Number(s.rate):item?.rate,valid=typeof factor==='number'&&Number.isFinite(factor)&&factor>0&&factor<=1e6;
  const amountValid=Number.isFinite(value)&&value>=0&&value<=1e12;
  const result=valid&&amountValid?`≈ ${new Intl.NumberFormat(localeFor(s.language),{style:'currency',currency:s.currency,maximumFractionDigits:2}).format(value*factor)}`:'—';
  let status=s.manual?(valid&&amountValid?copy.own:copy.invalid):s.state.loading?copy.loading:item?`${copy.date}: ${item.date} · 1 JPY = ${item.rate} ${s.currency}${s.state.failed||s.state.stale?` · ${copy.stale}`:''}`:copy.error;
  if(!s.manual&&valid&&!amountValid)status=copy.invalid;
  return {copy,result,status,range:`${visitorRangeCopy[s.language]} ${s.low}–${s.high} JPY`,rangeHidden:s.low===null||s.low===s.high,
    retryDisabled:s.state.loading,retryHidden:Boolean(item)&&!s.state.failed&&!s.state.stale&&!s.manual};
}
