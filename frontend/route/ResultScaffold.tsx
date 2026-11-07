import type { Ref } from 'react';
import {useEffect} from 'react';
import type {ReactNode} from 'react';

/** Retained native controllers reuse an empty toolbar/layout skeleton after
 * the React owner retires. Restore only recorded complete targets after React
 * has removed its portal nodes; interactive children have already retired. */
export function ResultLayoutLifetime({children,release}:{children:ReactNode;release:()=>void}){
  useEffect(()=>release,[release]);
  return children;
}

export const resultTargetTags = { heading:'div',facts:'div',reasons:'div',source:'p',catalogue:'section',advice:'section',work:'details',options:'div',save:'div',guide:'section' } as const;
export type ResultTargetKind = keyof typeof resultTargetTags;
const intro = { 'data-summary-root':'', 'data-result-introduction-root':'' };
/** Complete semantic portal targets. Dynamic contents keep their own committed
 * target boundary so the existing flow can adopt whole cards safely. */
export function ResultScaffold({kind,target,child}:{kind:ResultTargetKind;target:(node:HTMLElement|null)=>void;child:Ref<HTMLDivElement>}) {
  switch(kind){
    case 'heading':return <div className="route-result-head" {...intro} ref={target}/>;
    case 'facts':return <div className="route-facts" {...intro} ref={target}/>;
    case 'reasons':return <div className="route-result-grid" {...intro} ref={target}/>;
    case 'source':return <p className="route-source-note" {...intro} ref={target}/>;
    case 'catalogue':return <section className="route-catalog" data-summary-root="" data-result-catalog-root="" ref={target}/>;
    case 'advice':return <section data-summary-root="" data-result-language-advice="" ref={target}/>;
    case 'work':return <details className="flow-details" data-flow-at="2" data-summary-root="" data-result-work-preparation="" ref={target}/>;
    case 'options':return <div data-summary-root="" data-result-study-options="" ref={target}/>;
    case 'save':return <div className="route-result-actions" ref={target}><div data-summary-root="" data-save-controls-root="" style={{display:'contents'}} ref={child}/></div>;
    case 'guide':return <section id="work-guide" className="work-guide" ref={target}/>;
  }
}
