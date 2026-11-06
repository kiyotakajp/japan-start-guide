import type {ReactNode} from 'react';
import type {Language} from '../route/languages';
import type {MoveModel} from './model';
import type {InstitutionType,StudentTab,WorkPath} from './types';
import type {RouteVisitorApi} from '../route/RouteVisitorText';
export interface MovePagePresentation{
 model:MoveModel;language:Language;goal:'study'|'work'|null;visitor?:RouteVisitorApi|null;
 studyVisible:boolean;workVisible:boolean;resultVisible:boolean;type:InstitutionType|null;workPath:WorkPath|null;
 studentOpen:boolean;tab:StudentTab;done:readonly unknown[];notice:boolean;
 resultTitle:string;resultText:string;
 slots:{work:ReactNode;filters:ReactNode;cards:ReactNode;requirements:ReactNode;arrival:ReactNode;student:ReactNode};
 actions:{start:()=>void;goal:(goal:'study'|'work')=>void;study:(type:InstitutionType)=>void;work:(path:WorkPath)=>void;back:()=>void;toggleStudent:()=>void;studentTab:(tab:StudentTab)=>void;arrival:(id:string,checked:boolean)=>void};
}
export const retiredInstitutionCopy={
 ru:'Школа по этой ссылке больше не доступна в каталоге. Выбери учебное заведение заново; другая школа автоматически не подставляется.',
 en:'The school in this link is no longer available in the catalogue. Choose an institution again; no other school is selected automatically.',
 jp:'このリンクの学校は現在カタログにありません。学校を選び直してください。別の学校を自動選択することはありません。'
} as const;
