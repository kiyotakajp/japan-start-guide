import type {ReactNode} from 'react';
export interface StatusPorts {
 ready:()=>boolean;retry:()=>Promise<void>;text:(value:string)=>ReactNode;t:(key:string)=>string;
}
export interface AccountStatus {
 prepare:()=>void;start:()=>void;fail:()=>void;finish:()=>void;reset:()=>void;
 render:()=>void;retire:()=>void;active:()=>boolean;
}
