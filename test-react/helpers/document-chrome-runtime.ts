import {browserReactRuntime} from '../../frontend/lib/browser-react-runtime';
(window as Window & {JSGMoveView?:unknown}).JSGMoveView=browserReactRuntime.documentChromeRuntime;
