import {createWorkExplorerModel} from './explorer-model';
import type {ExplorerModels,ExplorerSettings} from './explorer-model';
import {createExplorerAppendBinding} from './explorer-append-binding';
import type {ExplorerAppendWindow} from './explorer-append-binding';
import type {Language} from '../route/languages';
interface Runtime extends ExplorerModels,ExplorerAppendWindow {JSGRouteLanguages:NonNullable<ExplorerAppendWindow['JSGRouteLanguages']>&{workChoices:(host:HTMLElement,select:HTMLSelectElement,language:Language,data:unknown,onChoose:(value:string)=>void,compact:boolean)=>void;workSectors:(host:HTMLElement,select:HTMLSelectElement,data:unknown,onChoose:(value:string)=>void)=>void};JSGWorkExplorer?:unknown}
const root=globalThis as unknown as Runtime,model=createWorkExplorerModel(root);let binding:ReturnType<typeof createExplorerAppendBinding>|undefined;
const append=()=>binding??=createExplorerAppendBinding(root);
function quizOptions(group:HTMLElement,select:HTMLSelectElement,language:Language,onSelect:(value:string)=>void,settings:ExplorerSettings={}){
 if(select.name==='workTarget')root.JSGRouteLanguages.workChoices(group,select,language,model.workChoiceData(language,settings),onSelect,Boolean(settings.excludeTargets?.length));
 else if(select.name==='workSector')root.JSGRouteLanguages.workSectors(group,select,model.sectorChoiceData(language),onSelect);else return false;return true;
}
function fieldBody(parent:HTMLElement,id:string,language:Language){const frame=model.fieldFrame(id,language);if(frame)append().append(parent,frame);}
function explainResult(parent:HTMLElement,id:string,language:Language){append().append(parent,model.resultFrame(id,language));}
root.JSGWorkExplorer=Object.freeze({sectors:model.sectors,paths:model.paths,label:model.label,workChoiceData:model.workChoiceData,sectorChoiceData:model.sectorChoiceData,quizOptions,fieldBody,explainResult,fieldOptions:model.fieldOptions,pathLabel:model.pathLabel});
