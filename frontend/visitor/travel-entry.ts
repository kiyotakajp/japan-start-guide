import {bindVisitorTools} from './binding';
import type {VisitorWindow} from './binding';
import {reactVisitorView} from './VisitorCurrency';
import type {VisitorRuntime} from './view';
const host=window as VisitorWindow & {JSGTravelView:VisitorRuntime};
bindVisitorTools(document,host,reactVisitorView(host.JSGTravelView));
