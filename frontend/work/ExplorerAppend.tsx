import type {ExplorerAppendFrame} from './explorer-model';
export type ExplorerAppendAttach=(index:number,node:HTMLElement|null)=>void;
/** Wrapper-free compatibility contents. Modern quiz/result owners already use
 * their shared React tree; these retained helpers only append, never replace. */
export function ExplorerAppend({data,attach}:{data:ExplorerAppendFrame;attach:ExplorerAppendAttach}){
 if(data.kind==='field')return <>{data.paragraphs.map((line,index)=><p key={index} ref={node=>attach(index,node)} className={line.caution?'work-caution':undefined}>{line.text}</p>)}<a ref={node=>attach(data.paragraphs.length,node)} href={data.source.url} target="_blank" rel="noopener noreferrer">{data.source.title}</a></>;
 return <>{data.blocks&&<details ref={node=>attach(0,node)} className="work-fold work-beginner-result"><summary>{data.overview}</summary>{data.blocks.map(block=><div key={block.key} className="work-explanation"><h4>{block.title}</h4><p>{block.text}</p></div>)}</details>}<details ref={node=>attach(1,node)} className="work-glossary"><summary>{data.terms}</summary>{data.glossary.map((line,index)=><p key={index}>{line}</p>)}{data.sources.map((source,index)=><a key={index} href={source.url} target="_blank" rel="noopener noreferrer">{source.title}</a>)}</details></>;
}
