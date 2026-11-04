import {visitorTerms} from './data';
import type {Language} from '../lib/i18n';
export interface VisitorReadingPart {text:string;reading?:string}
const pattern=new RegExp(`(?<![\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}ー])(?:${Object.keys(visitorTerms).sort((a,b)=>b.length-a.length).join('|')})(?![\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}ー])`,'gu');
/** One matching rule for native fallback and React text. Never annotate a term
 * twice, split a longer Japanese word or change the authored source text. */
export function visitorReadingParts(text:string,language:Language):VisitorReadingPart[]{
  if(language==='jp')return[{text}];
  const parts:VisitorReadingPart[]=[];let offset=0;
  for(const match of text.matchAll(pattern)){
    const term=match[0],reading=visitorTerms[term]!;
    if(text.slice(match.index+term.length).startsWith(` (${reading})`))continue;
    parts.push({text:text.slice(offset,match.index)},{text:term,reading});offset=match.index+term.length;
  }
  parts.push({text:text.slice(offset)});return parts;
}
export const visitorReadingText=(text:string,language:Language)=>visitorReadingParts(text,language).map(part=>part.reading?`${part.text} (${part.reading})`:part.text).join('');
