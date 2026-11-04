import {visitorReadingParts} from './readings';
import type {Language} from '../lib/i18n';
/** Declarative counterpart of the retained native reading decoration. */
export function readVisitorText(text:string,language:Language){
  const parts=visitorReadingParts(text,language);if(parts.length===1)return text;
  return parts.map((part,index)=>part.reading?<span key={index} className="visitor-term"><span className="visitor-term-original" lang="ja">{part.text}</span>{' '}<span className="visitor-term-reading">{`(${part.reading})`}</span></span>:part.text);
}
