import {createPortal} from 'react-dom';
import {useLayoutEffect} from 'react';
import {JourneyHousing,JourneyHousingReport} from './JourneyHousing';
import type {HousingOwnerFrame} from './journey-housing-owner';

/** Editor and read-only report share ResultShell's existing React root. JSX owns
 * the production hosts too; older callers may supply whole external targets. */
export function JourneyHousingShell({frame:f}:{frame:HousingOwnerFrame}) {
 useLayoutEffect(()=>{
  const config=f.layout,host=f.targets.host,report=f.targets.report;if(!config||!host||!report)return;
  config.future.after(host);
  return()=>{if(host.parentElement!==f.parent)f.parent.append(host);if(report.parentElement!==config.overview)config.overview.append(report);};
 },[f]);
 const data=f.data;
 if(f.layout)return <>
  {createPortal(<section ref={f.attach.host} className={f.classes.join(' ')} data-flow-at={f.layout.stage} aria-label={f.layout.title} data-housing-currency-root="" data-summary-root="" data-journey-housing-root="" data-journey-housing-owned="">{data&&<JourneyHousing data={data} actions={f.actions}/>}</section>,f.parent)}
  {createPortal(<div ref={f.attach.report} data-summary-root="" data-journey-housing-root="" data-journey-housing-owned="">{data&&<JourneyHousingReport data={data}/>}</div>,f.layout.overview)}
 </>;
 return <>{f.targets.host&&createPortal(data&&<JourneyHousing data={data} actions={f.actions}/>,f.targets.host)}{f.targets.report&&createPortal(data&&<JourneyHousingReport data={data}/>,f.targets.report)}</>;
}
