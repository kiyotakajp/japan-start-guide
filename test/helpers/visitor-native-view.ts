import {visitorCurrencies} from '../../frontend/visitor/data';
import type {VisitorViewFactory} from '../../frontend/visitor/view';

/** Compatibility presentation for not-yet-React legacy pages only. Travel never
 * imports this adapter; its dialog is genuine JSX in the existing page tree. */
export const legacyVisitorView:VisitorViewFactory=(main,refs,actions,dispose)=>{
  const doc=main.ownerDocument;
  const el=<K extends keyof HTMLElementTagNameMap>(tag:K,cls='')=>{const node=doc.createElement(tag);if(cls)node.className=cls;return node;};
  const button=(cls:string)=>{const node=el('button',cls);node.type='button';return node;};
  const field=(name:string,input:HTMLInputElement|HTMLSelectElement)=>{const label=el('label'),caption=el('span');input.name=name;label.append(caption,input);return{label,caption,input};};
  const dialog=el('dialog','visitor-currency');dialog.id='currencyConverter';dialog.setAttribute('aria-labelledby','currencyTitle');
  const top=el('div','visitor-dialog-top'),title=el('h2'),close=button('visitor-close');title.id='currencyTitle';top.append(title,close);
  const yen=el('input');Object.assign(yen,{type:'number',min:'0',max:'1000000000000',step:'any',value:'100000',inputMode:'decimal'});const amount=field('yen',yen);
  const select=el('select'),target=field('currency',select);for(const code of visitorCurrencies){const option=el('option');option.value=code;select.append(option);}
  const manualLabel=el('label','visitor-manual'),manual=el('input'),manualText=el('span');manual.type='checkbox';manualLabel.append(manual,manualText);
  const rate=el('input');Object.assign(rate,{type:'number',min:'0.000000001',max:'1000000',step:'any',inputMode:'decimal'});const rateField=field('rate',rate);
  const range=el('p','visitor-note'),output=el('output','visitor-result'),status=el('p','visitor-rate-status'),retry=button('visitor-refresh'),source=el('a'),note=el('p','visitor-note');
  output.setAttribute('aria-live','polite');output.setAttribute('aria-atomic','true');source.href='https://frankfurter.dev/';source.target='_blank';source.rel='noopener noreferrer';
  dialog.append(top,range,amount.label,target.label,manualLabel,rateField.label,output,status,retry,source,note);doc.body.append(dialog);
  refs.dialog(dialog);refs.yen(yen);refs.currency(select);refs.manual(manual);refs.rate(rate);refs.close(close);refs.retry(retry);
  const listeners:[EventTarget,string,EventListener][]=[];
  const listen=(node:EventTarget,type:string,work:()=>void)=>{const callback:EventListener=()=>work();listeners.push([node,type,callback]);node.addEventListener(type,callback);};
  listen(yen,'input',()=>actions.input('yen',yen));listen(rate,'input',()=>actions.input('rate',rate));listen(select,'change',()=>actions.currency(select));listen(manual,'change',()=>actions.manual(manual));
  listen(close,'click',()=>actions.close(close));listen(retry,'click',()=>actions.retry(retry));listen(dialog,'close',actions.closed);
  let retired=false;
  return{active:()=>!retired&&main.isConnected&&dialog.isConnected,
    draw(s){if(retired)return false;const c=s.copy;title.textContent=c.title;close.textContent=c.close;range.textContent=s.range;range.hidden=s.rangeHidden;
      amount.caption.textContent=c.amount;target.caption.textContent=c.to;select.value=s.currency;manual.checked=s.manual;manualText.textContent=c.manual;rateField.caption.textContent=c.rate;rateField.label.hidden=!s.manual;
      for(const [index,option]of Array.from(select.options).entries())option.textContent=`${option.value} · ${c.names[index]}`;
      output.textContent=s.result;status.textContent=s.status;retry.textContent=c.auto;retry.disabled=s.retryDisabled;retry.hidden=s.retryHidden;source.textContent=c.source;note.textContent=c.note;return true;},
    retire(){if(retired)return;retired=true;for(const[node,type,callback]of listeners)node.removeEventListener(type,callback);dispose();dialog.remove();}
  };
};
