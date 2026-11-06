import type {originalMoveFixture} from './move-original-fixture.js';
import type {InstitutionFilters} from '../../frontend/move/types';
import type {Language} from '../../frontend/route/languages';
import type {StudyContext} from '../../frontend/route/study-context';
type Fixture=ReturnType<typeof originalMoveFixture>;
export function moveContentTree(html:string):unknown[];
export function moveContentCases(fixture:Fixture,render:Fixture['ui']&{setLanguage?:(language:Language)=>void;setState?:(state:InstitutionFilters)=>void;setContext?:(context:Partial<StudyContext>)=>void}):{kind:string;tree:unknown[]}[];
