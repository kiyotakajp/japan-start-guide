import {createElement,useRef,useLayoutEffect} from 'react';
import {jsx,jsxs,Fragment} from 'react/jsx-runtime';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {readVisitorText} from '../visitor/ReadVisitorText';
import {visitorReadingText} from '../visitor/readings';

/** The classic account URLs share these exact production module instances.
 * Later genuine React panels externalize their imports rather than shipping
 * another renderer, hook dispatcher or Japanese-reading dictionary. */
export const accountReactApi=Object.freeze({
  react:Object.freeze({createElement,useRef,useLayoutEffect}),
  jsx:Object.freeze({jsx,jsxs,Fragment}),
  client:Object.freeze({createRoot}),dom:Object.freeze({flushSync}),
  readText:readVisitorText,plainText:visitorReadingText
});
