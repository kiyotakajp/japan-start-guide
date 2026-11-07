import {createElement} from 'react';
import {createPortal} from 'react-dom';
import {joinTravelTree} from '../travel/view-tree';
import {createVisitorEnhancementView} from './VisitorEnhancements';
/** Expose the existing module instances; never install another renderer. */
export const createVisitorEnhancements=(main:HTMLElement)=>createVisitorEnhancementView(main,{createElement,createPortal,joinTravelTree});
