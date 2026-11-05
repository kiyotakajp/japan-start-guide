import {useLayoutEffect} from 'react';
import {createPortal} from 'react-dom';
import {SchoolComparison} from './SchoolComparison';
import type {ComparisonOwnerFrame} from './school-comparison-owner';
/** The complete section can be adopted by the existing flow disclosure. Its
 * controls remain in the original result root and retain focus/details state. */
export function SchoolComparisonHost({frame}:{frame:ComparisonOwnerFrame}){
 useLayoutEffect(()=>{if(frame.section)frame.before.before(frame.section);return()=>{if(frame.section&&frame.section.parentElement!==frame.parent)frame.parent.append(frame.section);};},[frame]);
 return createPortal(<section ref={frame.attach} className="school-compare" id="schoolCompare" aria-labelledby="schoolCompareTitle" data-summary-root="" data-school-comparison-root="">{frame.view&&<SchoolComparison {...frame.view}/>}</section>,frame.parent);
}
