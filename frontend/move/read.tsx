import {readVisitorText} from '../visitor/ReadVisitorText';
import {visitorReadingText} from '../visitor/readings';
import type {Language} from '../route/languages';
import type {RouteVisitorApi} from '../route/RouteVisitorText';
/** Presentation only: reuse the canonical reading matcher once the shared
 * visitor service is ready. Never walk or rewrite React-owned DOM. */
export const moveRead=(text:string|null|undefined,language:Language,visitor:RouteVisitorApi|null)=>text==null?null:visitor?readVisitorText(text,visitor.readingLanguage??language):text;
/** Native option elements must contain plain text, not span children. */
export const moveReadOption=(text:string,language:Language,visitor:RouteVisitorApi|null)=>visitor?visitorReadingText(text,visitor.readingLanguage??language):text;
