import {bindVisitorTools} from './binding';
import type {VisitorWindow} from './binding';
import {legacyVisitorView} from './legacy-view';
import {reactVisitorView} from './VisitorCurrency';
import type {VisitorRuntime} from './view';
type Host=VisitorWindow & {JSGTravelView?:VisitorRuntime;JSGVisitorToolsModule?:{mount:typeof mountVisitorTools}};
const host=window as Host;
export function mountVisitorTools(doc:Document){
  const travel=doc.body?.classList.contains('travel-page');
  if(travel&&!host.JSGTravelView)return null;
  return bindVisitorTools(doc,host,travel?reactVisitorView(host.JSGTravelView!):legacyVisitorView);
}
if(host.JSGVisitorToolsModule&&host.JSGVisitorToolsModule.mount!==mountVisitorTools)throw Error('A different visitor controller is already installed');
host.JSGVisitorToolsModule??=Object.freeze({mount:mountVisitorTools});
mountVisitorTools(document);
