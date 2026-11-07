import {visitorReadingParts} from './readings';
import {parseVisitorYen as parseYen} from './model';
import type {Language} from '../lib/i18n';
import type {VisitorEnhancementRuntime,VisitorEnhancementView,VisitorPriceHandle,VisitorTermHandle} from './enhancement-view';
export interface VisitorEnhancementPorts {language:()=>Language;price:()=>string;open:(source:HTMLButtonElement,amount:number,low:number)=>void;active:()=>boolean}
/** Unowned legacy content only. Never traverse or rewrite a React page tree. */
export function enhanceVisitorContent(main:HTMLElement,ports:VisitorEnhancementPorts){
  const document=main.ownerDocument,nativeWindow=document.defaultView;if(!nativeWindow)return{refresh(){},dispose(){}};
  const window=nativeWindow;
  const lang=ports.language,c=()=>({price:ports.price()}),open=ports.open;
  type Host=Window & {JSGMoveView?:VisitorEnhancementRuntime;JSGTravelView?:VisitorEnhancementRuntime;JSGAccountReact?:{documentChromeRuntime?:VisitorEnhancementRuntime};JSGRouteLanguages?:{housingReactRuntime?:{documentChromeRuntime?:VisitorEnhancementRuntime}}};
  let view:VisitorEnhancementView|null=null;
  const renderer=()=>{if(view)return view;const win=window as Host,runtime=win.JSGMoveView??win.JSGTravelView??win.JSGAccountReact?.documentChromeRuntime??win.JSGRouteLanguages?.housingReactRuntime?.documentChromeRuntime;return view=runtime?.createVisitorEnhancements?.(main)??null;};
  let disposed=false,timer:number|null=null;
  const live=()=>!disposed&&ports.active()&&main.isConnected&&!main.closest('[data-travel-react-root],[data-move-page-owned]');
    const prices = new Map<HTMLElement,VisitorPriceHandle>();
    function priceShortcuts() {
        for (const [node, action] of prices) if (!node.isConnected || !node.contains(action.node)) { action.retire(); prices.delete(node); }
        for (const node of main.querySelectorAll<HTMLElement>("strong, b, dd, output, .yen-range, .yen-amount, .route-cost, .price-value, .summary-value, .tuition-amount")) {
if (node.closest("button,a,label,select,textarea,[contenteditable],.account-sync-notice,[data-trip-plan-owned],[data-summary-root],[data-quiz-frame-root],[data-planner-shell-root],[data-questionnaire-field],[data-school-question],[data-questionnaire-content],[data-work-regions-root],[data-housing-currency-root],.journey-housing-report,[data-inline-currency],.visitor-tools,.visitor-reading,.planner-saved-note,.saved-note,.saved-item-note")) continue;
            if (node.matches('.yen-amount') && node.closest('.yen-range')) continue;
            if ([...node.children].some(child => !child.matches(".visitor-price,.yen-amount,.yen-separator"))) continue;
            const raw = [...node.childNodes].filter(child => child.nodeType === 3 || child instanceof window.Element && child.matches('.yen-amount,.yen-separator')).map(child => child.textContent).join("");
            const values = parseYen(raw); const previous = prices.get(node);
            if (!values) { if (previous) { previous.retire(); prices.delete(node); } continue; }
            const data={label:c().price,amount:values.at(-1)!,low:values[0]!,title:values.length===2?`${raw.trim()} · ${values.at(-1)} JPY`:raw.trim()};
            if(previous)previous.update(data);else{const action=renderer()?.price(node,data);if(action){
              // Keep the existing direct target/non-bubbling click protocol.
              const click=()=>{if(action.active())open(action.node,Number(action.node.dataset.amount),Number(action.node.dataset.low));};action.node.addEventListener('click',click);
              prices.set(node,{...action,retire(){action.node.removeEventListener('click',click);action.retire();}});
            }}
        }
    }
    const annotated = new Map<HTMLElement|Text,{original:string;result:string;view?:VisitorTermHandle}>();
    function readings() {
        for (const [node, record] of annotated) {
            if (!node.isConnected || node.textContent !== record.result) { record.view?.retire(true); annotated.delete(node); continue; }
            if (lang() === "jp") {
                if (record.view) {node.replaceWith(document.createTextNode(record.original));record.view.retire();}
                else node.textContent = record.original;
                annotated.delete(node);
            }
        }
        if (lang() === "jp") return;
        const walker = document.createTreeWalker(main, window.NodeFilter.SHOW_TEXT);
        const nodes:Text[] = [];
        while (walker.nextNode()) {
            const node = walker.currentNode;
            if(!(node instanceof window.Text))continue;
            if (annotated.has(node) || node.parentElement?.closest("script,style,textarea,input,option:not([value]),[contenteditable],.account-sync-notice,[data-trip-plan-owned],[data-summary-root],[data-quiz-frame-root],[data-planner-shell-root],[data-questionnaire-field],[data-school-question],[data-questionnaire-content],[data-work-regions-root],[aria-hidden=true],.visitor-tools,.visitor-price,.visitor-term,.planner-saved-note,.saved-note,.saved-item-note")) continue;
            if(node instanceof window.Text)nodes.push(node);
        }
        for (const node of nodes) {
            const original = node.textContent ?? "";
            const parts=visitorReadingParts(original,lang()),result=parts.map(part=>part.reading?`${part.text} (${part.reading})`:part.text).join('');
            if (result === original) continue;
            // Native options must stay plain text; elsewhere keep each short Japanese
            // term and its reading intact rather than splitting a word across lines.
            if (node.parentElement?.closest("option")) { node.textContent = result; annotated.set(node, { original, result }); continue; }
            const fragment = document.createDocumentFragment();
            for (const part of parts) {
                if(!part.reading){fragment.append(document.createTextNode(part.text));continue;}
                const term=part.text,frame=renderer()?.term(term,part.reading);
                if(!frame){fragment.append(document.createTextNode(term));continue;}
                fragment.append(frame.node);
                annotated.set(frame.node, { original: term, result: `${term} (${part.reading})`, view:frame });
            }
            node.replaceWith(fragment);
        }
    }

  const observer=new window.MutationObserver(()=>{if(timer!==null||!live())return;timer=window.setTimeout(()=>{timer=null;refresh();},0);});
  function refresh(){if(!live())return;observer.disconnect();priceShortcuts();readings();if(live())observer.observe(main,{childList:true,subtree:true,characterData:true});}
  refresh();
  return{refresh,dispose(){if(disposed)return;disposed=true;observer.disconnect();if(timer!==null)window.clearTimeout(timer);timer=null;
    for(const action of prices.values())action.retire();prices.clear();
    for(const[node,record]of annotated)if(node.isConnected&&node.textContent===record.result){if(record.view){node.replaceWith(document.createTextNode(record.original));record.view.retire();}else node.textContent=record.original;}else record.view?.retire(true);annotated.clear();view?.retire();view=null;
  }};
}
