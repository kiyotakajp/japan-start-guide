import {createPortal} from 'react-dom';
import type {Ref} from 'react';
import {QuizActions} from './QuizFrame';
import type {QuizFrameData} from './QuizFrame';

/** Complete semantic targets, rendered with the document's existing renderer.
 * The layout adapter may move the whole resume paragraph, never its children. */
export function QuizFrameScaffold({footer,parent,data,controls,note,onNext,onBack}:{
 footer:HTMLElement;parent:HTMLElement;data:QuizFrameData|null;
 controls:Ref<HTMLSpanElement>;note:Ref<HTMLParagraphElement>;onNext:()=>void;onBack:()=>void;
}){
 return <>{createPortal(<span className="quiz-frame-controls" data-quiz-frame-root="" ref={controls}>
   {data?<QuizActions data={data} onNext={onNext} onBack={onBack}/>:null}
  </span>,footer,'quiz-controls')}{createPortal(<p className="quiz-resume" data-quiz-frame-root="" ref={note}>{data?.copy.resume??null}</p>,parent,'quiz-resume')}</>;
}
