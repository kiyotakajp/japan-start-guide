import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';

export const visitorCompatHeader='/* GENERATED from frontend/visitor/entry.ts. Edit TypeScript sources; see docs/REACT_MIGRATION.md. */\n';
/** Keep the existing classic URL usable without editing legacy HTML or loading a
 * second React runtime. Production travel imports the real typed React entry. */
export async function buildVisitorCompatibility():Promise<string>{
  await build({configFile:false,publicDir:false,build:{outDir:'dist/client',emptyOutDir:false,target:'es2022',
    lib:{entry:'frontend/visitor/entry.ts',name:'JSGVisitorCompatModule',formats:['iife'],fileName:()=> 'assets/visitor-tools-compat.js'}}});
  return visitorCompatHeader+(await readFile('dist/client/assets/visitor-tools-compat.js','utf8')).replaceAll('\r\n','\n').trimEnd()+'\n';
}
export async function verifyVisitorCompatibility(){
  const built=await buildVisitorCompatibility(),mirror=(await readFile('assets/js/visitor-tools.js','utf8')).replaceAll('\r\n','\n');
  if(built!==mirror)throw Error('Visitor compatibility mirror is stale. Build scripts/visitor-compat.ts, then update assets/js/visitor-tools.js from its generated artifact and rerun the full build.');
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1]))await buildVisitorCompatibility();
