import {createPortal} from 'react-dom';
import type {Ref} from 'react';
import {plannerShellCopy} from './PlannerShell';
import type {PlannerShellData} from './PlannerShell';

/** The complete visible status, not text inside an imperatively built notice. */
export function PlannerStorageNotice({app,language,target}:{app:HTMLElement;language:PlannerShellData['language'];target:Ref<HTMLParagraphElement>}){
 return createPortal(<p id="routeStorageWarning" className="route-privacy" role="status" data-planner-shell-root="" ref={target}>{plannerShellCopy[language].storage}</p>,app,'planner-storage');
}
