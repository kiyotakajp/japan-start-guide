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
    {source:'frontend/account/account-entry.ts',artifact:'account-core-react.js',mirror:'assets/js/account.js',header:'/* GENERATED from frontend/account/account-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'},
    {source:'frontend/account/planner-model-entry.ts',artifact:'planner-model-compat.js',mirror:'assets/js/planner-model.js',header:'/* GENERATED from frontend/account/planner-model-entry.ts. Edit TypeScript sources; see docs/REACT_MIGRATION.md. */\n'},
    {source:'frontend/account/planner-entry.ts',artifact:'account-planner-react.js',mirror:'assets/js/account-planner.js',header:'/* GENERATED from frontend/account/planner-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'},
    {source:'frontend/housing/model-entry.ts',artifact:'housing-data-model.js',mirror:'assets/js/housing-data.js',header:'/* GENERATED from frontend/housing/model-entry.ts. Edit TypeScript sources; see docs/REACT_MIGRATION.md. */\n'},
    {source:'frontend/account/housing-entry.ts',artifact:'account-housing-react.js',mirror:'assets/js/account-housing.js',header:'/* GENERATED from frontend/account/housing-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'},
    {source:'frontend/housing/entry.ts',artifact:'housing-guide-react.js',mirror:'assets/js/housing-guide.js',header:'/* GENERATED from frontend/housing/entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'},
    {source:'frontend/account/arrival-model-entry.ts',artifact:'arrival-model-compat.js',mirror:'assets/js/arrival-model.js',header:arrivalModelHeader},
    {source:'frontend/account/arrival-entry.ts',artifact:'account-arrival-react.js',mirror:'assets/js/account-arrival.js',header:arrivalViewHeader},
    {source:'frontend/account/neighborhood-model-entry.ts',artifact:'school-neighborhood-model.js',mirror:'assets/js/school-neighborhood-model.js',header:'/* GENERATED from frontend/account/neighborhood-model-entry.ts. Edit TypeScript sources; see docs/REACT_MIGRATION.md. */\n'},
    {source:'frontend/account/neighborhood-entry.ts',artifact:'account-neighborhood-entry.js',mirror:'assets/js/account-neighborhood.js',header:'/* GENERATED from frontend/account/neighborhood-entry.ts. Edit TypeScript sources; see docs/REACT_MIGRATION.md. */\n'},
    {source:'frontend/account/admissions-model-entry.ts',artifact:'admissions-model-compat.js',mirror:'assets/js/admissions-model.js',header:'/* GENERATED from frontend/account/admissions-model-entry.ts. Edit TypeScript sources; see docs/REACT_MIGRATION.md. */\n'},
    {source:'frontend/account/admissions-entry.ts',artifact:'account-admissions-react.js',mirror:'assets/js/account-admissions.js',header:'/* GENERATED from frontend/account/admissions-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'},
    {source:'frontend/account/visuals-entry.ts',artifact:'account-visuals-compat.js',mirror:'assets/js/account-visuals.js',header:'/* GENERATED from frontend/account/visuals-entry.ts. Edit TypeScript sources; see docs/REACT_MIGRATION.md. */\n'},
    {source:'frontend/account/route-entry.ts',artifact:'account-route-react.js',mirror:'assets/js/account-route.js',header:'/* GENERATED from frontend/account/route-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'},
    {source:'frontend/account/dashboard-entry.ts',artifact:'account-dashboard-react.js',mirror:'assets/js/account-dashboard.js',header:'/* GENERATED from frontend/account/dashboard-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'},
    {source:'frontend/account/guide-tools-entry.ts',artifact:'account-guide-tools-react.js',mirror:'assets/js/account-guide-tools.js',header:'/* GENERATED from frontend/account/guide-tools-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'},
    {source:'frontend/account/saved-entry.ts',artifact:'account-saved-react.js',mirror:'assets/js/saved-notes.js',header:'/* GENERATED from frontend/account/saved-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'}
  ];
  outputs.push({source:'frontend/account/sync-entry.ts',artifact:'account-sync-compat.js',mirror:'assets/js/account-sync.js',header:'/* GENERATED from frontend/account/sync-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'});
  outputs.push({source:'frontend/work/guide-entry.ts',artifact:'work-guide-compat.js',mirror:'assets/js/work-guide.js',header:'/* GENERATED from frontend/work/guide-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'});
  outputs.push({source:'frontend/work/explorer-entry.ts',artifact:'work-explorer-compat.js',mirror:'assets/js/work-explorer.js',header:'/* GENERATED from frontend/work/explorer-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'});
  outputs.push({source:'frontend/route/planner-entry.ts',artifact:'personal-route-compat.js',mirror:'assets/js/personal-route.js',header:'/* GENERATED from frontend/route/planner-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'});
  outputs.push({source:'frontend/access/entry.tsx',artifact:'site-access-react.js',mirror:'assets/js/site-access.js',header:'/* GENERATED from frontend/access/entry.tsx. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'});
  outputs.push({source:'frontend/route/journey-dates-entry.ts',artifact:'journey-dates-compat.js',mirror:'assets/js/journey-dates.js',header:'/* GENERATED from frontend/route/journey-dates-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'});
  outputs.push({source:'frontend/route/school-inquiry-entry.ts',artifact:'school-inquiry-compat.js',mirror:'assets/js/school-inquiry.js',header:'/* GENERATED from frontend/route/school-inquiry-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'});
  outputs.push({source:'frontend/route/school-compare-entry.ts',artifact:'school-compare-compat.js',mirror:'assets/js/school-compare.js',header:'/* GENERATED from frontend/route/school-compare-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'});
  outputs.push({source:'frontend/work/readiness-entry.ts',artifact:'work-readiness-compat.js',mirror:'assets/js/work-readiness.js',header:'/* GENERATED from frontend/work/readiness-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'});
  outputs.push({source:'frontend/work/plan-entry.ts',artifact:'work-plan-compat.js',mirror:'assets/js/work-plan.js',header:'/* GENERATED from frontend/work/plan-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'});
  outputs.push({source:'frontend/travel/trip-plan-entry.ts',artifact:'trip-plan-compat.js',mirror:'assets/js/trip-plan.js',header:'/* GENERATED from frontend/travel/trip-plan-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'});
  outputs.push({source:'frontend/route/route-flow-entry.ts',artifact:'route-flow-compat.js',mirror:'assets/js/route-flow.js',header:'/* GENERATED from frontend/route/route-flow-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'});
  outputs.push({source:'frontend/route/study-career-entry.ts',artifact:'study-career-compat.js',mirror:'assets/js/study-career.js',header:'/* GENERATED from frontend/route/study-career-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'});
  outputs.push({source:'frontend/route/journey-housing-entry.ts',artifact:'journey-housing-compat.js',mirror:'assets/js/journey-housing.js',header:'/* GENERATED from frontend/route/journey-housing-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'});
  outputs.push({source:'frontend/route/journey-plan-entry.ts',artifact:'journey-plan-compat.js',mirror:'assets/js/journey-plan.js',header:'/* GENERATED from frontend/route/journey-plan-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'});
  for(const name of ['overview','affordability'])outputs.push({source:`frontend/route/${name}-entry.ts`,artifact:`route-${name}-compat.js`,mirror:`assets/js/route-${name}.js`,header:`/* GENERATED from frontend/route/${name}-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n`});
  for(const name of ['journey-next','journey-school','journey-summary'])outputs.push({source:`frontend/route/${name}-entry.ts`,artifact:`${name}-compat.js`,mirror:`assets/js/${name}.js`,header:`/* GENERATED from frontend/route/${name}-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n`});
  const result=[];
  for(const output of outputs){
    const externalReact=output.artifact==='account-admissions-react.js';
    const deferredReact=['account-core-react.js','account-planner-react.js','account-route-react.js','account-saved-react.js','account-dashboard-react.js','account-guide-tools-react.js','account-housing-react.js','housing-guide-react.js'].includes(output.artifact),forwarder=resolve(output.artifact==='housing-guide-react.js'?'frontend/housing/deferred-runtime.ts':'frontend/account/deferred-runtime.ts');
    await build({configFile:false,publicDir:false,define:{'process.env.NODE_ENV':JSON.stringify('production')},...(deferredReact?{resolve:{alias:[{find:'react/jsx-runtime',replacement:forwarder},{find:'react-dom/client',replacement:forwarder},{find:'react-dom',replacement:forwarder},{find:'react',replacement:forwarder}]}}:{}),build:{outDir:'dist/client',emptyOutDir:false,target:'es2022',
      ...(externalReact?{rolldownOptions:{external:['react','react/jsx-runtime','react-dom','react-dom/client'],output:{globals:{react:'JSGAccountReact.react','react/jsx-runtime':'JSGAccountReact.jsx','react-dom':'JSGAccountReact.dom','react-dom/client':'JSGAccountReact.client'}}}}:{}),
      lib:{entry:output.source,name:output.artifact==='site-access-react.js'?'JSGSiteAccessModule':output.artifact==='journey-dates-compat.js'?'JSGJourneyDatesModule':output.artifact==='arrival-model-compat.js'?'JSGArrivalModelModule':output.artifact==='account-arrival-react.js'?'JSGAccountArrivalModule':output.artifact==='school-neighborhood-model.js'?'JSGNeighborhoodModelModule':output.artifact==='account-neighborhood-entry.js'?'JSGNeighborhoodEntryModule':output.artifact==='admissions-model-compat.js'?'JSGAdmissionsModelModule':output.artifact==='account-admissions-react.js'?'JSGAccountAdmissionsModule':output.artifact==='account-visuals-compat.js'?'JSGAccountVisualsModule':'JSGAccountRouteModule',formats:['iife'],fileName:()=>`assets/${output.artifact}`}}});
    result.push({...output,text:output.header+(await readFile(`dist/client/assets/${output.artifact}`,'utf8')).replaceAll('\r\n','\n').trimEnd()+'\n'});
  }
  return result;
}
export async function verifyAccountArrivalCompatibility(){
  for(const output of await buildAccountArrivalCompatibility())if((await readFile(output.mirror,'utf8')).replaceAll('\r\n','\n')!==output.text)throw Error(`Arrival compatibility mirror is stale: ${output.mirror}. Generate with scripts/account-arrival-compat.ts, update from the declared header and artifact, then rerun the build.`);
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1]))await buildAccountArrivalCompatibility();
