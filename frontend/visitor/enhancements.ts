import {visitorTerms as terms} from './data';
import {parseVisitorYen as parseYen} from './model';
import type {Language} from '../lib/i18n';
export interface VisitorEnhancementPorts {language:()=>Language;price:()=>string;open:(source:HTMLButtonElement,amount:number,low:number)=>void;active:()=>boolean}
/** Unowned legacy content only. Never traverse or rewrite a React page tree. */
export function enhanceVisitorContent(main:HTMLElement,ports:VisitorEnhancementPorts){
  const document=main.ownerDocument,nativeWindow=document.defaultView;if(!nativeWindow)return{refresh(){},dispose(){}};
  const window=nativeWindow;
  const lang=ports.language,c=()=>({price:ports.price()}),open=ports.open;
  const el=<K extends keyof HTMLElementTagNameMap>(tag:K,text='',cls='')=>{const node=document.createElement(tag);if(text)node.textContent=text;if(cls)node.className=cls;return node;};
  const button=(text:string,cls:string)=>{const node=el('button',text,cls);node.type='button';return node;};
  let disposed=false,timer:number|null=null;
  const live=()=>!disposed&&ports.active()&&main.isConnected&&!main.closest('[data-travel-react-root]');
    const prices = new Map<HTMLElement,HTMLButtonElement>();
    function priceShortcuts() {
        for (const [node, action] of prices) if (!node.isConnected || !node.contains(action)) { action.remove(); prices.delete(node); }
        for (const node of main.querySelectorAll<HTMLElement>("strong, b, dd, output, .yen-range, .yen-amount, .route-cost, .price-value, .summary-value, .tuition-amount")) {
if (node.closest("button,a,label,select,textarea,[contenteditable],[data-summary-root],[data-quiz-frame-root],[data-planner-shell-root],[data-questionnaire-field],[data-school-question],[data-questionnaire-content],[data-work-regions-root],[data-housing-currency-root],.journey-housing-report,[data-inline-currency],.visitor-tools,.visitor-reading,.planner-saved-note,.saved-note,.saved-item-note")) continue;
            if (node.matches('.yen-amount') && node.closest('.yen-range')) continue;
            if ([...node.children].some(child => !child.matches(".visitor-price,.yen-amount,.yen-separator"))) continue;
            const raw = [...node.childNodes].filter(child => child.nodeType === 3 || child instanceof window.Element && child.matches('.yen-amount,.yen-separator')).map(child => child.textContent).join("");
            const values = parseYen(raw); const previous = prices.get(node);
            if (!values) { if (previous) { previous.remove(); prices.delete(node); } continue; }
            if (previous) { previous.textContent = c().price; previous.dataset.amount = String(values.at(-1)!); previous.dataset.low = String(values[0]!); previous.title = values.length === 2 ? `${raw.trim()} · ${values.at(-1)} JPY` : raw.trim(); continue; }
            const action = button(c().price, "visitor-price"); action.dataset.amount = String(values.at(-1)!); action.dataset.low = String(values[0]!);
            action.addEventListener("click", () => open(action, Number(action.dataset.amount), Number(action.dataset.low)));
            action.title = values.length === 2 ? `${raw.trim()} · ${values.at(-1)} JPY` : raw.trim(); node.append(action); prices.set(node, action);
        }
    }
    const termPattern = new RegExp(`(?<![\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}ー])(?:${Object.keys(terms).sort((a, b) => b.length - a.length).join("|")})(?![\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}ー])`, "gu");
    const annotated = new Map<HTMLElement|Text,{original:string;result:string;rich?:boolean}>();
    function readings() {
        for (const [node, record] of annotated) {
            if (!node.isConnected || node.textContent !== record.result) { annotated.delete(node); continue; }
            if (lang() === "jp") {
                if (record.rich) node.replaceWith(document.createTextNode(record.original));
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
            if (annotated.has(node) || node.parentElement?.closest("script,style,textarea,input,option:not([value]),[contenteditable],[data-summary-root],[data-quiz-frame-root],[data-planner-shell-root],[data-questionnaire-field],[data-school-question],[data-questionnaire-content],[data-work-regions-root],[aria-hidden=true],.visitor-tools,.visitor-price,.visitor-term,.planner-saved-note,.saved-note,.saved-item-note")) continue;
            if(node instanceof window.Text)nodes.push(node);
        }
        for (const node of nodes) {
            const original = node.textContent ?? "";
            const result = original.replace(termPattern, (term:string, offset:number, text:string) => text.slice(offset + term.length).startsWith(` (${terms[term]})`) ? term : `${term} (${terms[term]})`);
            if (result === original) continue;
            // Native options must stay plain text; elsewhere keep each short Japanese
            // term and its reading intact rather than splitting a word across lines.
            if (node.parentElement?.closest("option")) { node.textContent = result; annotated.set(node, { original, result }); continue; }
            const fragment = document.createDocumentFragment();
            let offset = 0;
            for (const match of original.matchAll(termPattern)) {
                const term = match[0];
                if (original.slice(match.index + term.length).startsWith(` (${terms[term]})`)) continue;
                fragment.append(document.createTextNode(original.slice(offset, match.index)));
                const wrapper = el("span", "", "visitor-term"), japanese = el("span", term, "visitor-term-original"), roman = el("span", `(${terms[term]})`, "visitor-term-reading");
                japanese.lang = "ja";
                wrapper.append(japanese, document.createTextNode(" "), roman);
                fragment.append(wrapper);
                annotated.set(wrapper, { original: term, result: `${term} (${terms[term]})`, rich: true });
                offset = match.index + term.length;
            }
            fragment.append(document.createTextNode(original.slice(offset)));
            node.replaceWith(fragment);
        }
    }

  const observer=new window.MutationObserver(()=>{if(timer!==null||!live())return;timer=window.setTimeout(()=>{timer=null;refresh();},0);});
  function refresh(){if(!live())return;observer.disconnect();priceShortcuts();readings();if(live())observer.observe(main,{childList:true,subtree:true,characterData:true});}
  refresh();
  return{refresh,dispose(){if(disposed)return;disposed=true;observer.disconnect();if(timer!==null)window.clearTimeout(timer);timer=null;
    for(const [node,action]of prices)if(node.contains(action))action.remove();prices.clear();
    for(const[node,record]of annotated)if(node.isConnected&&node.textContent===record.result){if(record.rich)node.replaceWith(document.createTextNode(record.original));else node.textContent=record.original;}annotated.clear();
  }};
}
