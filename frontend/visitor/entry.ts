import {bindVisitorTools} from './binding';
import {installVisitorEntry} from './entry-binding';
import type {VisitorEntryWindow} from './entry-binding';
export {installVisitorEntry};
const host=window as VisitorEntryWindow;
export function mountVisitorTools(doc:Document):ReturnType<typeof bindVisitorTools>{
 return installVisitorEntry(doc,host)?.mount(doc)??null;
}
mountVisitorTools(document);
