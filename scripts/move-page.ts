import {build} from 'vite';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {readFile,mkdir,writeFile} from 'node:fs/promises';

export const moveBootSources=['assets/js/work-explorer.js','assets/js/work-guide.js','assets/js/move.js','assets/js/move-landing.js'] as const;
/** Keep the retained HTML as a fallback/source fixture. The production document
 * changes only the declared consumed boot scripts, not layout, links or data. */
export function composeMovePage(source:string){
 if(source.includes('id="moveReactEntry"'))throw Error('Move page is already composed');
 const consumed=new Set<string>();
 const html=source.replace(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>\s*<\/script>/g,(tag:string,src:string)=>{
  const path=src.split('?')[0]!;
  if(!moveBootSources.some(expected=>expected===path))return tag;
  if(consumed.has(path))throw Error('Duplicate move boot script');consumed.add(path);
  return path==='assets/js/move.js'?'<script id="moveReactEntry" src="assets/js/move.js?v=react-move-v1"></script>':'';
 });
 if(consumed.size!==moveBootSources.length)throw Error('Missing move boot dependency');
 return html;
}

/** Build a shadow for the stable URL; do not rewrite the user's retained
 * assets/js/move.js or move.html compatibility source. */
export async function buildMovePage(){
 await build({configFile:false,publicDir:false,define:{'process.env.NODE_ENV':JSON.stringify('production')},build:{outDir:'dist/client',emptyOutDir:false,target:'es2022',lib:{entry:'frontend/move/entry.tsx',name:'JSGMovePageModule',formats:['iife'],fileName:()=> 'assets/move-page-react.js'}}});
 await mkdir('dist/pages',{recursive:true});
 await writeFile('dist/pages/move.html',composeMovePage(await readFile('move.html','utf8')));
 // A historical VM test asks the old HTML-returning inspection function for a
 // projection. Keep that adapter outside every served/production client asset.
 await build({configFile:false,publicDir:false,define:{'process.env.NODE_ENV':JSON.stringify('production')},resolve:{alias:{'react-dom/server':resolve('node_modules/react-dom/cjs/react-dom-server-legacy.browser.production.js')}},build:{outDir:'dist/test',emptyOutDir:false,target:'es2022',lib:{entry:'test-react/helpers/move-inspection-entry.tsx',name:'JSGMoveInspectionModule',formats:['iife'],fileName:()=> 'move-inspection.js'}}});
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1]))await buildMovePage();
