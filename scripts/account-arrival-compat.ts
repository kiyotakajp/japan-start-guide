import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';

export const arrivalModelHeader='/* GENERATED from frontend/account/arrival-model-entry.ts. Edit TypeScript sources; see docs/REACT_MIGRATION.md. */\n';
export const arrivalViewHeader='/* GENERATED from frontend/account/arrival-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n';
/** Preserve the existing private account URLs and script order. The model is
 * authored once; the view borrows its installed API rather than bundling copy. */
export async function buildAccountArrivalCompatibility(){
  const outputs:{source:string;artifact:string;mirror:string;header:string}[]=[
    {source:'frontend/account/arrival-model-entry.ts',artifact:'arrival-model-compat.js',mirror:'assets/js/arrival-model.js',header:arrivalModelHeader},
    {source:'frontend/account/arrival-entry.ts',artifact:'account-arrival-react.js',mirror:'assets/js/account-arrival.js',header:arrivalViewHeader}
  ];
  const result=[];
  for(const output of outputs){
    await build({configFile:false,publicDir:false,define:{'process.env.NODE_ENV':JSON.stringify('production')},build:{outDir:'dist/client',emptyOutDir:false,target:'es2022',
      lib:{entry:output.source,name:output.artifact.startsWith('arrival-model')?'JSGArrivalModelModule':'JSGAccountArrivalModule',formats:['iife'],fileName:()=>`assets/${output.artifact}`}}});
    result.push({...output,text:output.header+(await readFile(`dist/client/assets/${output.artifact}`,'utf8')).replaceAll('\r\n','\n').trimEnd()+'\n'});
  }
  return result;
}
export async function verifyAccountArrivalCompatibility(){
  for(const output of await buildAccountArrivalCompatibility())if((await readFile(output.mirror,'utf8')).replaceAll('\r\n','\n')!==output.text)throw Error(`Arrival compatibility mirror is stale: ${output.mirror}. Generate with scripts/account-arrival-compat.ts, update from the declared header and artifact, then rerun the build.`);
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1]))await buildAccountArrivalCompatibility();
