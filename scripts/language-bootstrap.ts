import {build} from 'vite';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {LanguageStartup} from '../frontend/bootstrap/LanguageStartup';

export const bootstrapOutputs=[
 {source:'frontend/bootstrap/head-entry.ts',artifact:'language-head-compat.js',mirror:'assets/js/theme-init.js',name:'JSGLanguageHeadModule'},
 {source:'frontend/bootstrap/ready-entry.ts',artifact:'language-ready-compat.js',mirror:'assets/js/language-ready.js',name:'JSGLanguageReadyModule'},
] as const;
export async function buildLanguageBootstrap(){
 const outputs=[];
 for(const item of bootstrapOutputs){
  await build({configFile:false,publicDir:false,build:{outDir:'dist/client',emptyOutDir:false,target:'es2022',lib:{entry:item.source,name:item.name,formats:['iife'],fileName:()=> 'assets/'+item.artifact}}});
  const header=`/* GENERATED from ${item.source}. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n`;
  outputs.push({...item,text:header+(await readFile('dist/client/assets/'+item.artifact,'utf8')).replaceAll('\r\n','\n').trimEnd()+'\n'});
 }
 const markup=renderToStaticMarkup(createElement(LanguageStartup));
 await mkdir('dist/data',{recursive:true});await writeFile('dist/data/language-startup.html',markup);
 return{outputs,markup};
}
export async function verifyLanguageBootstrap(){
 const built=await buildLanguageBootstrap();
 for(const output of built.outputs)if((await readFile(output.mirror,'utf8')).replaceAll('\r\n','\n')!==output.text)throw Error('Language bootstrap mirror is stale: '+output.mirror);
 return built.markup;
}
/** Add the real framework-SSR recovery view, not a runtime HTML template.
 * Retain all existing markup and load ordering except cache revision tags. */
export function composeLanguageStartup(source:string,markup:string){
 if(source.includes('data-language-startup="'))throw Error('Startup document is already composed');
 if((source.match(/<body\b[^>]*>/g)||[]).length!==1||!source.includes('assets/js/theme-init.js'))throw Error('Missing startup document boundary');
 return source.replace(/<body\b[^>]*>/,tag=>tag+'\n'+markup).replace(/(<script\b[^>]*\bsrc=")([^"]*assets\/js\/(?:theme-init|language-ready)\.js)([^"]*)(")/g,(_tag:string,start:string,path:string,query:string,end:string)=>start+path+query+(query?'&amp;':'?')+'bootstrap=react-ssr-v1'+end);
}
export async function composeLanguagePages(markup:string){
 for(const file of ['index.html','guide.html','services.html','videos.html','map.html','travel.html','move.html','account.html','personal-route.html','life.html']){
  const native=file==='account.html'||file==='personal-route.html';
  const source=await readFile(native?file:'dist/pages/'+file,'utf8');
  await writeFile('dist/pages/'+file,composeLanguageStartup(source,markup));
 }
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1]))await buildLanguageBootstrap();
