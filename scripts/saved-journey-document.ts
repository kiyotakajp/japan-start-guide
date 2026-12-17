import {readFile,writeFile} from 'node:fs/promises';
import {accountPlanLabels} from '../frontend/account/plan-labels';

/** Keep retained source HTML unchanged. Load the pure account-only calculator
 * synchronously before its consumer, so no provisional total is painted. */
export function composeSavedJourneyDocument(source:string){
  const matches=[...source.matchAll(/<script\b[^>]*\bsrc="([^"]*assets\/js\/account-route\.js[^"]*)"[^>]*><\/script>/g)];
  if(matches.length!==1||source.includes('saved-journey-budget.js')||matches[0]![1]!.includes('journey-budget='))throw Error('Missing, duplicate or already composed saved-journey calculator');
  const tag=matches[0]![0],url=matches[0]![1]!;
  const labels=JSON.stringify(accountPlanLabels()).replaceAll('<','\\u003c');
  return source.replace(tag,()=>`<script type="application/json" id="account-plan-labels">${labels}</script>\n`+
    '<script src="/react-assets/assets/saved-journey-budget.js?v=canonical-v1"></script>\n'+tag.replace(url,url+(url.includes('?')?'&amp;':'?')+'journey-budget=canonical-v1'));
}
export async function composeSavedJourneyPage(){
  const path='dist/pages/account.html';
  await writeFile(path,composeSavedJourneyDocument(await readFile(path,'utf8')));
}
