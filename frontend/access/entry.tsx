import {installAccessPage} from './runtime';
export type {AccessRuntime,AccessBinding} from './runtime';
if(typeof window!=='undefined')installAccessPage(window);
