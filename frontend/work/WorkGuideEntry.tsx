import type {ReactNode} from 'react';
export interface WorkGuideEntryData {target:string;heading:string;note:string;choose:string;sswLanguage:string;foodWarning:string;source:readonly [string,string]}
/** Native move-entry content, with no wrapper, copied nodes or second renderer. */
export function WorkGuideEntry({data,read=(value:string)=>value}:{data:WorkGuideEntryData;read?:(value:string)=>ReactNode}){
 return <><h3>{read(data.heading)}</h3><p>{read(data.note)}</p><a className="btn btn-primary" href={`personal-route.html?work=${data.target}`}>{read(data.choose)}</a>
  {data.target==='ssw'&&<><p>{read(data.sswLanguage)}</p><p className="work-caution">{read(data.foodWarning)}</p><a href={data.source[1]} target="_blank" rel="noopener noreferrer">{read(data.source[0])}</a></>}
 </>;
}
