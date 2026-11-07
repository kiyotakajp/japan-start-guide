import {createElement,useRef,useLayoutEffect,useState} from 'react';
import {jsx,jsxs,Fragment} from 'react/jsx-runtime';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {readVisitorText} from '../visitor/ReadVisitorText';
import {visitorReadingText} from '../visitor/readings';
import {createPortal} from 'react-dom';
import {joinTravelTree} from '../travel/view-tree';
import {createVisitorEnhancements} from '../visitor/enhancement-runtime';

/** A page exposes its existing module instances to retained early script URLs.
 * Consumers borrow this object; they never install another renderer. */
export const browserReactRuntime=Object.freeze({
 react:Object.freeze({createElement,useRef,useLayoutEffect,useState}),
 jsx:Object.freeze({jsx,jsxs,Fragment}),
 client:Object.freeze({createRoot}),dom:Object.freeze({flushSync}),
 readText:readVisitorText,plainText:visitorReadingText,
 documentChromeRuntime:Object.freeze({createElement,createPortal,joinTravelTree,createVisitorEnhancements})
});
