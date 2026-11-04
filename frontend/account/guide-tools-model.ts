import {salaryKeys,salaryResult} from '../guide/practical-calculations';
import type {SalaryValues} from '../guide/practical-calculations';
import type {Language} from '../lib/preferences';
const object=(value:unknown):Record<string,unknown>|null=>value!==null&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:null;
/** Recompute the snapshot through the guide's canonical formula. Persisted
 * totals are never treated as received income or applied to the ledger. */
export function parseAccountSalary(metadata:unknown):{net:number;remaining:number}|null{
 const saved=object(metadata);if(saved?.version!==1||saved.kind!=='guide-tool')return null;
 const raw=object(saved.values);if(!raw||!salaryKeys.every(key=>typeof raw[key]==='string'))return null;
 const values=Object.fromEntries(salaryKeys.map(key=>[key,raw[key]])) as SalaryValues,result=salaryResult(values);
 return result?{net:result.net,remaining:result.remaining}:null;
}
export function accountSalaryStamp(metadata:unknown,language:Language):string|null{
 const saved=object(metadata),stamp=typeof saved?.savedAt==='string'?new Date(saved.savedAt):null;
 return stamp&&Number.isFinite(stamp.getTime())?stamp.toLocaleDateString(language==='jp'?'ja-JP':language==='en'?'en-US':'ru-RU'):null;
}
