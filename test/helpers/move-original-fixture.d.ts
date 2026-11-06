import type {MoveModel} from '../../frontend/move/model';
import type {MoveModels,InstitutionFilters} from '../../frontend/move/types';
import type {Language} from '../../frontend/route/languages';
import type {StudyContext} from '../../frontend/route/study-context';
export const moveOriginalSourceHash:string;
export const moveModelFunctions:readonly string[];
export function originalMoveFixture(initialLanguage?:Language,options?:{guide?:boolean}):{
 window:MoveModels;
 model:Omit<MoveModel,'editorial'> & {editorial:Record<string,unknown>;setState:(state:InstitutionFilters)=>void;setContext:(context:Partial<StudyContext>)=>void};
 ui:{requirements:(type:import('../../frontend/move/types').InstitutionType)=>string;filters:(type:import('../../frontend/move/types').InstitutionType)=>string;cards:(type:import('../../frontend/move/types').InstitutionType)=>string;details:(type:import('../../frontend/move/types').InstitutionType,index:number)=>string;work:(path:import('../../frontend/move/types').WorkPath)=>string;student:(tab:import('../../frontend/move/types').StudentTab)=>string;arrival:(done:readonly unknown[])=>string};
 errors:unknown[];setState:(state:InstitutionFilters)=>void;setContext:(context:Partial<StudyContext>)=>void;setLanguage:(language:Language)=>void;close:()=>void;
};
