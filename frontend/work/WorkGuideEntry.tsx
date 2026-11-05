export interface WorkGuideEntryData {target:string;heading:string;note:string;choose:string;sswLanguage:string;foodWarning:string;source:readonly [string,string]}
/** Native move-entry content, with no wrapper, copied nodes or second renderer. */
export function WorkGuideEntry({data}:{data:WorkGuideEntryData}){
 return <><h3>{data.heading}</h3><p>{data.note}</p><a className="btn btn-primary" href={`personal-route.html?work=${data.target}`}>{data.choose}</a>
  {data.target==='ssw'&&<><p>{data.sswLanguage}</p><p className="work-caution">{data.foodWarning}</p><a href={data.source[1]} target="_blank" rel="noopener noreferrer">{data.source[0]}</a></>}
 </>;
}
