import type {AccessRuntime,AccessBinding} from '../../frontend/access/entry';
export function runAccessCases(options:{html:string;script?:string;install?:(runtime:AccessRuntime)=>AccessBinding|undefined|Promise<AccessBinding|undefined>}):Promise<unknown[]>;
