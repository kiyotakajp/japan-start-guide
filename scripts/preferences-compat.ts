import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
export const preferencesCompatHeader='/* GENERATED from frontend/preferences/entry.ts. Edit TypeScript sources; see docs/REACT_MIGRATION.md. */\n';
/** Preserve classic script URLs without a second authored preference controller. */
export async function buildPreferencesCompatibility():Promise<string>{
  await build({configFile:false,publicDir:false,build:{outDir:'dist/client',emptyOutDir:false,target:'es2022',
    lib:{entry:'frontend/preferences/entry.ts',name:'JSGPreferencesCompatModule',formats:['iife'],fileName:()=> 'assets/preferences-compat.js'}}});
  return preferencesCompatHeader+(await readFile('dist/client/assets/preferences-compat.js','utf8')).replaceAll('\r\n','\n').trimEnd()+'\n';
}
export async function verifyPreferencesCompatibility(){
  const built=await buildPreferencesCompatibility(),mirror=(await readFile('assets/js/script.js','utf8')).replaceAll('\r\n','\n');
  if(built!==mirror)throw Error('Preference compatibility mirror is stale. Build scripts/preferences-compat.ts, update assets/js/script.js from its artifact and header, then rerun the full build.');
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1]))await buildPreferencesCompatibility();
