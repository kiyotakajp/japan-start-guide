import {createElement} from 'react';
import {createPortal} from 'react-dom';
import {joinTravelTree} from '../travel/view-tree';
import {budgetText} from '../travel/budget-currency';
import {mountAccountLimitNotice} from '../account/limit-travel-binding';
import {createVisitorEnhancements} from '../visitor/enhancement-runtime';
import {mountMovePage} from './owner';
import type {MoveWindow} from './owner';
const root=window as MoveWindow&{JSGMoveView?:unknown};
export {mountMovePage};
/** Sibling presentation services borrow this renderer and portal tree. */
export const moveRuntime=Object.freeze({createElement,createPortal,joinTravelTree,budgetText,mountAccountLimitNotice,createVisitorEnhancements});
if(!root.JSGMoveView){root.JSGMoveView=moveRuntime;mountMovePage(document,root);}
