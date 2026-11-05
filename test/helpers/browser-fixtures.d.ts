import type {Context} from 'node:vm';
import type {JSDOM} from 'jsdom';
export function runBrowserScript(source:string,context:Context):unknown;
export function browserFixtures():{track<T extends JSDOM>(dom:T):T;closeAll:()=>void};
