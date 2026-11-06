import {build} from 'vite';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
export const documentChromeHeader='/* GENERATED from frontend/components/document-chrome-entry.ts. Edit TypeScript/JSX sources; see docs/REACT_MIGRATION.md. */\n';
export async function buildDocumentChromeCompatibility(){
 await build({configFile:false,publicDir:false,build:{outDir:'dist/client',emptyOutDir:false,target:'es2022',lib:{entry:'frontend/components/document-chrome-entry.ts',name:'JSGDocumentChromeModule',formats:['iife'],fileName:()=> 'assets/site-ui-compat.js'}}});
 return documentChromeHeader+(await readFile('dist/client/assets/site-ui-compat.js','utf8')).replaceAll('\r\n','\n').trimEnd()+'\n';
}
export async function verifyDocumentChromeCompatibility(){
 if((await readFile('assets/js/site-ui.js','utf8')).replaceAll('\r\n','\n')!==await buildDocumentChromeCompatibility())throw Error('Document chrome compatibility mirror is stale; regenerate from the declared TypeScript entry.');
 // Historical isolated VM tests borrow real factories without loading account
 // data or a second production boot. This file is never a served client asset.
 await build({configFile:false,publicDir:false,define:{'process.env.NODE_ENV':JSON.stringify('production')},build:{outDir:'dist/test',emptyOutDir:false,target:'es2022',lib:{entry:'test-react/helpers/document-chrome-runtime.ts',name:'JSGDocumentChromeTestRuntime',formats:['iife'],fileName:()=> 'document-chrome-runtime.js'}}});
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1]))await buildDocumentChromeCompatibility();
