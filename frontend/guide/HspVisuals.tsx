type IconName = 'info' | 'trophy' | 'star' | 'calculator' | 'document' | 'book' | 'edit' | 'download' | 'chevron';
export function HspIcon({ name }: { name: IconName }) {
  return <svg className="hsp-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {name === 'info' ? <><circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.2"/></> :
      name === 'trophy' ? <><path d="M7 3h10v7a5 5 0 0 1-10 0V3Zm0 2H3v3a4 4 0 0 0 4 4m10-7h4v3a4 4 0 0 1-4 4M12 15v5m-5 1h10"/><path d="M10 7h4m-2-2v4"/></> :
      name === 'star' ? <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" fill="currentColor" stroke="none"/> :
      name === 'calculator' ? <><rect x="5" y="2" width="14" height="20" rx="3"/><path d="M8 6h8v3H8zM8 13h1m6 0h1m-8 4h1m6 0h1m-4-4v4"/></> :
      name === 'document' ? <><path d="M14 2H5v20h14V7l-5-5Zm0 0v5h5M8 12h8m-8 4h8"/></> :
      name === 'book' ? <><path d="M12 5C8 2 4 3 2 4v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-2-1-6-2-10 1Zm0 0v15M5 7h3m-3 4h3m8-4h3m-3 4h3"/></> :
      name === 'edit' ? <><path d="m15 3 6 6-11 11-7 1 1-7L15 3Zm-9 11 4 4m3-13 6 6M3 21h18"/></> :
      name === 'download' ? <><path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5"/></> : <path d="m6 9 6 6 6-6"/>}
  </svg>;
}

export function HspHeadingArt({ caption }: { caption: string }) {
  return <div className="hsp-heading-art" aria-hidden="true"><span className="hsp-heading-motto">{caption}</span><svg viewBox="0 0 350 195" fill="none" focusable="false">
    <circle cx="264" cy="37" r="18" fill="currentColor" className="hsp-art-sun"/>
    <path d="m35 195 110-95 95 95H35Z" fill="currentColor" className="hsp-art-mountain"/>
    <path d="m145 100-27 35 20-8 8 8 10-7 17 8-28-36Z" fill="currentColor" className="hsp-art-snow"/>
    <path d="M12 195h338v-30l-34-21-29 18-32-7-31 10-29-6-28 24-46-8-46 14-43-9-20 15Z" fill="currentColor" className="hsp-art-hills"/>
    <g className="hsp-art-forest"><path d="m306 119-8 19h4l-10 17h6l-13 20h18v20h6v-20h18l-13-20h6l-10-17h4l-8-19Z"/><path d="m334 132-7 17h4l-10 16h5l-12 18h17v12h5v-12h17l-12-18h5l-10-16h4l-6-17Z"/><path d="m204 151-5 12h3l-8 13h4l-10 14h14v5h4v-5h14l-10-14h4l-8-13h3l-5-12Z"/></g>
    <g fill="currentColor" className="hsp-art-pagoda"><path d="M252 61h2v37h-2zM250 77h6v2h-6zM249 83h8v2h-8zM248 90h10v2h-10zM247 97h12v2h-12z"/><path d="M253 98c-5 10-15 15-25 16l7 4h36l7-4c-10-1-20-6-25-16Zm0 23c-9 9-20 13-33 15l9 5h48l9-5c-13-2-24-6-33-15Zm0 26c-12 10-27 16-42 18l10 5h64l10-5c-15-2-30-8-42-18Z"/><path d="M241 116h24v17h-24zm-5 23h34v20h-34zm-7 29h48v27h-48z"/></g>
    <text x="308" y="59" fill="currentColor" className="hsp-art-japan" fontSize="24">日<tspan x="308" dy="31">本</tspan></text>
  </svg></div>;
}
