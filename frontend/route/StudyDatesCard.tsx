import {createPortal} from 'react-dom';
import {useLayoutEffect,useRef} from 'react';
import type {RefObject} from 'react';
import {z} from 'zod';

export const courseQuoteSchema=z.object({kind:z.enum(['exact','reference','missing']),text:z.string(),visible:z.boolean(),off:z.boolean()}).strict();
export const datesCardSchema=z.object({title:z.string(),hidden:z.boolean(),off:z.boolean()}).strict();
export type CourseQuoteData=z.infer<typeof courseQuoteSchema>;
export type DatesCardData=z.infer<typeof datesCardSchema>;
export interface StudyDatesTargets {
 basic:HTMLFieldSetElement;fields:HTMLElement;course:HTMLElement;schoolLink:HTMLAnchorElement;
 receipt:HTMLElement;calendar:HTMLElement;tariff:()=>HTMLElement|null;
}
function CourseQuote({value,elementRef}:{value:CourseQuoteData;elementRef:RefObject<HTMLParagraphElement|null>}) {
 return <p ref={elementRef} className={'flow-course-status'+(value.off?' flow-off':'')} hidden={!value.visible} data-flow-at="1" data-fee-status={value.kind} data-study-course-status-owned="" data-summary-root="">{value.text}</p>;
}
/** A quote outside the journey design still has the same React owner. */
export function StudyCourseQuote({targets,value}:{targets:StudyDatesTargets;value:CourseQuoteData}) {
 const ref=useRef<HTMLParagraphElement>(null);
 useLayoutEffect(()=>{const node=ref.current;if(node&&targets.receipt.parentElement===targets.basic&&node.nextSibling!==targets.receipt)targets.receipt.before(node);});
 return createPortal(<CourseQuote value={value} elementRef={ref}/>,targets.basic);
}
/** Compose existing React-controlled output outlets, never form fields. The
 * layout effect only places retained hosts; JSX owns the card and quote text. */
export function StudyDatesCard({targets,value,quote}:{targets:StudyDatesTargets;value:DatesCardData;quote:CourseQuoteData|null}) {
 const ref=useRef<HTMLElement>(null),title=useRef<HTMLHeadingElement>(null),status=useRef<HTMLParagraphElement>(null);
 useLayoutEffect(()=>{
  const card=ref.current;if(!card||!targets.basic.isConnected)return;
  if(targets.calendar.parentElement===targets.basic&&card.nextSibling!==targets.calendar)targets.basic.insertBefore(card,targets.calendar);
  const ordered=[title.current,targets.course,targets.receipt,status.current,targets.schoolLink].filter((node):node is HTMLElement=>Boolean(node));
  let next:Node|null=null;for(const node of ordered.reverse()){if(node.parentNode!==card||node.nextSibling!==next)card.insertBefore(node,next);next=node;}
  const tariff=targets.tariff();if(tariff){if(!tariff.hasAttribute('data-flow-layout-owned'))tariff.classList.add('dates-tariff');if(targets.calendar.nextSibling!==tariff)targets.calendar.after(tariff);}
  targets.fields.classList.add('dates-fields');targets.course.classList.add('dates-cost-note');
 });
 useLayoutEffect(()=>()=>{
  const card=ref.current;if(!card||card.parentElement!==targets.basic)return;
  for(const node of [targets.course,targets.schoolLink,targets.receipt])if(node.parentElement===card)targets.basic.insertBefore(node,card);
 },[targets]);
 return createPortal(<section ref={ref} className={'dates-cost-card'+(value.off?' flow-off':'')} data-flow-at="1" aria-labelledby="dates-cost-title" hidden={value.hidden} data-study-dates-owned="" data-summary-root=""><h3 ref={title} className="dates-cost-title" id="dates-cost-title">{value.title}</h3>{quote&&<CourseQuote value={quote} elementRef={status}/>}</section>,targets.basic);
}
