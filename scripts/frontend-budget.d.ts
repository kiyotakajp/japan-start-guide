import type {Manifest} from 'vite';
export type FrontendPage='home'|'guide'|'services'|'map'|'videos'|'travel'|'life';
export interface ScriptSize {bytes:number;gzip:number}
export interface ScriptGraph extends ScriptSize {files:string[]}
export interface IslandBudget extends ScriptSize {file:string}
export const pageEntries:Record<FrontendPage,string>;
export const gzipBudgets:Record<FrontendPage,number>;
export const rawBudgets:{travel:number};
export const languageBootstrapBudget:ScriptSize;
export const islandBudgets:Record<string,IslandBudget>;
export function measureLanguageBootstrap(directory?:string):Promise<ScriptGraph>;
export function measureIslands(directory?:string):Promise<Record<string,IslandBudget>>;
export function staticChunks(manifest:Manifest,entry:string,seen?:Set<string>):Set<string>;
export function measureFrontend(directory?:string):Promise<{manifest:Manifest;pages:Record<FrontendPage,ScriptGraph>}>;
