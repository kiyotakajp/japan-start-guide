export interface VisitorPriceFrame {
  label:string;amount:number;low:number;title:string;
}
export interface VisitorPriceHandle {node:HTMLButtonElement;active:()=>boolean;update:(value:VisitorPriceFrame)=>void;retire:()=>void}
export interface VisitorTermHandle {node:HTMLSpanElement;retire:(preserve?:boolean)=>void}
export interface VisitorEnhancementView {
  price:(parent:HTMLElement,value:VisitorPriceFrame)=>VisitorPriceHandle|null;
  term:(text:string,reading:string)=>VisitorTermHandle|null;
  retire:()=>void;
}
export interface VisitorEnhancementRuntime {createVisitorEnhancements?:(main:HTMLElement)=>VisitorEnhancementView|null}
