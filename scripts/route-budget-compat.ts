import {readFile,writeFile} from 'node:fs/promises';
import {build} from 'vite';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
export const routeBudgetHeader='/* GENERATED from frontend/route/route-budget-entry.ts. Edit TypeScript sources; see docs/REACT_MIGRATION.md. */\n';
export async function buildRouteBudgetCompatibility(){
 await build({configFile:false,publicDir:false,build:{outDir:'dist/client',emptyOutDir:false,target:'es2022',lib:{entry:'frontend/route/route-budget-entry.ts',name:'JSGRouteBudgetCompatModule',formats:['iife'],fileName:()=> 'assets/route-budget-compat.js'}}});
 return routeBudgetHeader+(await readFile('dist/client/assets/route-budget-compat.js','utf8')).replaceAll('\r\n','\n').trimEnd()+'\n';
}
export async function verifyRouteBudgetCompatibility(){if((await readFile('assets/js/route-budget.js','utf8')).replaceAll('\r\n','\n')!==await buildRouteBudgetCompatibility())throw Error('Route budget mirror is stale; regenerate from the typed entry');}
export function composeRouteBudgetDocument(source:string){
 const scripts=[...source.matchAll(/<script\b[^>]*\bsrc="([^"]*assets\/js\/route-budget\.js[^"]*)"[^>]*><\/script>/g)];
 if(scripts.length!==1||scripts[0]![1]!.includes('route-budget=typescript-live-v1'))throw Error('Missing, duplicate or already composed route-budget script');
 const previous=scripts[0]![1]!,next=previous+(previous.includes('?')?'&amp;':'?')+'route-budget=typescript-live-v1';
 return source.replace(scripts[0]![0],scripts[0]![0].replace(previous,next));
}
export async function composeRouteBudgetDocuments(){const path='dist/pages/personal-route.html';await writeFile(path,composeRouteBudgetDocument(await readFile(path,'utf8')));}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1]))await buildRouteBudgetCompatibility();
