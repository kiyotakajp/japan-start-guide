import type {Language} from '../route/languages';
import type {MoveModel} from './model';
export function moveFilterText(model:MoveModel,language:Language,key:string){
 const pack:Readonly<Record<string,string>>=model.editorial.institutionFilterText[language];
 const fallback:Readonly<Record<string,string>>=model.editorial.institutionFilterText.ru;
 return pack[key]||fallback[key]||key;
}
export function moveWorkText(model:MoveModel,language:Language,key:string){
 const pack:Readonly<Record<string,string>>=model.editorial.workStaticText[language];
 const fallback:Readonly<Record<string,string>>=model.editorial.workStaticText.ru;
 return pack[key]||fallback[key]||key;
}
export function moveStudentText(model:MoveModel,language:Language,key:string){
 const pack=model.editorial.studentLifeStaticText[language] as Readonly<Record<string,unknown>>;
 const fallback=model.editorial.studentLifeStaticText.ru as Readonly<Record<string,unknown>>;
 return String(pack[key]||fallback[key]||key);
}
