import {readFile,writeFile} from 'node:fs/promises';
import {build} from 'vite';
export const routeModelNames=['matcher','path'] as const;
export const routeModelHeader=(name:typeof routeModelNames[number])=>`/* GENERATED from frontend/route/${name}-entry.ts. Edit TypeScript sources; see docs/REACT_MIGRATION.md. */\n`;
export async function buildRouteModelCompatibility(){
 const mirrors:Partial<Record<typeof routeModelNames[number],string>>={};
 for(const name of routeModelNames){
  await build({configFile:false,publicDir:false,build:{outDir:'dist/client',emptyOutDir:false,target:'es2022',lib:{entry:`frontend/route/${name}-entry.ts`,name:`JSGRoute${name}CompatModule`,formats:['iife'],fileName:()=>`assets/route-${name}-compat.js`}}});
  mirrors[name]=routeModelHeader(name)+(await readFile(`dist/client/assets/route-${name}-compat.js`,'utf8')).replaceAll('\r\n','\n').trimEnd()+'\n';
 }
 return mirrors as Record<typeof routeModelNames[number],string>;
}
export async function verifyRouteModelCompatibility(){const built=await buildRouteModelCompatibility();for(const name of routeModelNames)if((await readFile(`assets/js/route-${name}.js`,'utf8')).replaceAll('\r\n','\n')!==built[name])throw Error(`Route ${name} mirror is stale; regenerate from its typed entry`);}
export function composeRouteModelDocument(source:string){
 for(const name of routeModelNames){
  const scripts=[...source.matchAll(new RegExp(`<script\\b[^>]*\\bsrc="([^"]*assets/js/route-${name}\\.js[^"]*)"[^>]*></script>`,'g'))];
  if(scripts.length!==1||scripts[0]![1]!.includes('route-models=typescript-live-v1'))throw Error(`Missing, duplicate or already composed route ${name}`);
  const previous=scripts[0]![1]!,next=previous+(previous.includes('?')?'&amp;':'?')+'route-models=typescript-live-v1';
  source=source.replace(scripts[0]![0],scripts[0]![0].replace(previous,next));
 }
 return source;
}
export async function composeRouteModelDocuments(){const path='dist/pages/personal-route.html';await writeFile(path,composeRouteModelDocument(await readFile(path,'utf8')));}
