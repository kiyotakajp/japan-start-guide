import {z} from 'zod';
const schoolSchema=z.object({question:z.string(),help:z.string(),guide:z.string()});
export interface SchoolLayoutFrame {parent:HTMLElement;copy:z.infer<typeof schoolSchema>;visible:boolean;elements:Record<'main'|'side'|'help',HTMLElement|null>;attach:Record<'main'|'side'|'help',(node:HTMLElement|null)=>void>}
export interface SchoolLayoutTargets {left:HTMLElement|null;advice:HTMLElement|null;study:HTMLElement;catalogue:HTMLElement|null;compare:HTMLElement|null;controls:HTMLElement|null;panel:HTMLElement|null}
export type NextLayoutName='main'|'workMain'|'sidebar'|'controls'|'cities'|'left'|'panel'|'choices'|'workChoices'|'empty'|'guides'|'heading'|'hint';
export interface NextLayoutFrame {parent:HTMLElement;future:HTMLElement;retained:HTMLElement[];guideParent:HTMLElement;choose:string;stage:number;careerEnabled:boolean;eligible:boolean;elements:Record<NextLayoutName,HTMLElement|null>;attach:Record<NextLayoutName,(node:HTMLElement|null)=>void>}
export interface NextLayoutTargets {future:HTMLElement;retained:HTMLElement[];guideParent:HTMLElement;choose:string}
interface Ports {active:()=>boolean;paint:()=>void}
/** Only temporary placement of whole retained targets. No field is cloned or
 * recreated, and original positions are restored when this layout is retired. */
export function createJourneyLayouts(scope:HTMLElement,ports:Ports) {
 let frame:SchoolLayoutFrame|null=null,next:NextLayoutFrame|null=null,retired=false;
 const homes=new Map<HTMLElement,Comment>(),active=()=>!retired&&ports.active();
 const restore=()=>{for(const[element,home]of homes){if(element.isConnected&&home.isConnected)home.replaceWith(element);else home.remove();}homes.clear();};
 return {
  snapshot:()=>({school:frame,next}),
  next(targets:NextLayoutTargets) {
   if(!active()||next||!scope.contains(targets.future)||!scope.contains(targets.guideParent)||targets.retained.some(node=>!scope.contains(node)))return null;
   const keys:NextLayoutName[]=['main','workMain','sidebar','controls','cities','left','panel','choices','workChoices','empty','guides','heading','hint'];
   const elements=Object.fromEntries(keys.map(key=>[key,null])) as NextLayoutFrame['elements'];
   const attach=Object.fromEntries(keys.map(key=>[key,(node:HTMLElement|null)=>{elements[key]=node;}])) as NextLayoutFrame['attach'];
   const view:NextLayoutFrame={parent:scope,...targets,stage:Number(scope.dataset.flowStage??0),careerEnabled:true,eligible:true,elements,attach};next=view;ports.paint();
   return {elements,update(value:{careerEnabled:boolean;eligible:boolean}){if(!active()||next!==view)return false;view.careerEnabled=value.careerEnabled;view.eligible=value.eligible;ports.paint();return true;}};
  },
  visibility(stage:number){if(!active()||!next)return;next.stage=stage;},
  school(value:unknown) {
   if(!active())return null;
   if(!frame){
    const copy=schoolSchema.parse(value),elements:SchoolLayoutFrame['elements']={main:null,side:null,help:null};
    const attach=Object.fromEntries(Object.keys(elements).map(key=>[key,(node:HTMLElement|null)=>{elements[key as keyof typeof elements]=node;}])) as SchoolLayoutFrame['attach'];
    frame={parent:scope,copy,visible:false,elements,attach};ports.paint();
   }
   const current=frame;
   return {place(visible:boolean,targets:SchoolLayoutTargets){
    if(!active()||frame!==current)return false;
    const {main,side,help}=current.elements;if(!main||!side||!help||!scope.contains(main)||!scope.contains(side))return false;
    current.visible=visible;ports.paint();
    if(!visible){restore();return true;}
    for(const[element,home]of homes)if(!element.isConnected){home.remove();homes.delete(element);}
    const place=(element:HTMLElement|null,host:HTMLElement,before?:HTMLElement)=>{
     if(!element||!scope.contains(element))return;
     if(!homes.has(element)){
      const home=scope.ownerDocument.createComment('School layout return position'),studyHome=homes.get(targets.study);
      if(element===targets.catalogue&&main.contains(element)&&studyHome)studyHome.after(home);else element.before(home);
      homes.set(element,home);
     }
     if(before)host.insertBefore(element,before);else host.append(element);
    };
    const focused=scope.ownerDocument.activeElement;
    for(const target of [targets.left,targets.advice,targets.study,targets.catalogue,targets.compare,targets.controls])place(target,main);
    place(targets.panel,side,help);
    if(focused?.isConnected&&focused!==scope.ownerDocument.body&&scope.ownerDocument.activeElement!==focused&&'focus' in focused)(focused as HTMLElement).focus({preventScroll:true});
    return true;
   }};
  },
  retire(){if(retired)return;restore();retired=true;frame=null;next=null;},
 };
}

