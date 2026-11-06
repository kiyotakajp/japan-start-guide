import {bindVisitorTools} from './binding';
import type {VisitorWindow} from './binding';
import {legacyVisitorView} from './legacy-view';
import {reactVisitorView} from './VisitorCurrency';
import type {VisitorRuntime} from './view';
type Host=VisitorWindow & {JSGTravelView?:VisitorRuntime;JSGMoveView?:VisitorRuntime;JSGVisitorToolsModule?:{mount:typeof mountVisitorTools}};
const host=window as Host;
export function mountVisitorTools(doc:Document){
  const travel=doc.body?.classList.contains('travel-page');
  const move=doc.body?.classList.contains('move-page')&&doc.querySelector('[data-move-page-owned]');
  if(travel&&!host.JSGTravelView)return null;
  if(move&&!host.JSGMoveView)return null;
  return bindVisitorTools(doc,host,move?reactVisitorView(host.JSGMoveView!):travel?reactVisitorView(host.JSGTravelView!):legacyVisitorView);
}
if(host.JSGVisitorToolsModule&&host.JSGVisitorToolsModule.mount!==mountVisitorTools)throw Error('A different visitor controller is already installed');
host.JSGVisitorToolsModule??=Object.freeze({mount:mountVisitorTools});
mountVisitorTools(document);
