import type { ReactNode } from 'react';
import type { PlannerId } from './planning-documents';

// Local vectors: no image downloads, duplicated SVG IDs or decorative accessible names.
const drawings: Record<PlannerId, ReactNode> = {
  'pension-help': <>
    <rect className="tool-art-back" x="22" y="24" width="60" height="73" rx="8"/>
    <rect className="tool-art-paper" x="30" y="17" width="60" height="73" rx="8"/>
    <path d="M42 31h34M42 43h24M42 55h19M42 67h12"/>
    <circle className="tool-art-solid" cx="87" cy="81" r="21"/>
    <path className="tool-art-contrast" d="M87 68v14l9 6m-22-7h3"/>
  </>,
  'japanese-letters': <>
    <path className="tool-art-back" d="M25 48h76v48H25z"/>
    <rect className="tool-art-paper" x="30" y="17" width="55" height="63" rx="5"/>
    <path d="M41 30h32M41 41h24M41 52h17"/>
    <path className="tool-art-paper" d="M17 48 57 75 97 48v47H17V48Z"/>
    <path d="m17 95 30-27m50 27L68 68"/>
    <circle className="tool-art-solid" cx="91" cy="30" r="17"/>
    <path className="tool-art-contrast" d="M91 21v12m0 6v.1"/>
  </>,
  'documents-helper': <>
    <rect className="tool-art-back" x="29" y="20" width="53" height="72" rx="7" transform="rotate(-10 55 56)"/>
    <path className="tool-art-paper" d="M42 22h32l15 15v53a6 6 0 0 1-6 6H42a6 6 0 0 1-6-6V28a6 6 0 0 1 6-6Z"/>
    <path d="M74 22v15h15M48 49h22M48 59h22M48 69h13"/>
    <circle className="tool-art-solid" cx="84" cy="85" r="17"/><path className="tool-art-contrast" d="m76 85 5 5 10-11"/>
  </>,
  'preparation-calendar': <>
    <rect className="tool-art-back" x="24" y="28" width="74" height="66" rx="9" transform="rotate(7 61 61)"/>
    <rect className="tool-art-paper" x="20" y="24" width="74" height="66" rx="8"/>
    <path d="M20 44h74M37 18v15m40-15v15M34 56h8m12 0h8m-28 14h8m12 0h8"/>
    <circle className="tool-art-solid" cx="84" cy="83" r="18"/><path className="tool-art-contrast" d="M84 73v11l7 4"/>
  </>,
  'urgent-help': <>
    <path className="tool-art-back" d="m64 17 34 12v28c0 23-34 43-34 43S30 80 30 57V29l34-12Z"/>
    <path className="tool-art-paper" d="m57 13 31 12v28c0 21-31 39-31 39S26 74 26 53V25l31-12Z"/>
    <path d="M57 34v21m0 10v1" strokeWidth="4"/>
    <circle className="tool-art-solid" cx="88" cy="85" r="16"/><path className="tool-art-contrast" d="M88 77v16m-8-8h16"/>
  </>,
  'after-school': <>
    <path className="tool-art-back" d="M25 62h69v31H25z"/>
    <path className="tool-art-paper" d="M24 68c13-6 25-5 36 1 10-6 23-7 35-1v28c-13-4-24-3-35 2-12-5-24-6-36-2V68Z"/>
    <path d="M60 69v29M34 78l14 2m24 0 13-2"/>
    <path className="tool-art-solid" d="m17 36 43-17 43 17-43 18-43-18Z"/>
    <path d="M35 44v12c16 10 34 10 50 0V44m18-8v28"/>
    <circle className="tool-art-solid" cx="103" cy="68" r="3"/>
  </>,
  'everyday-japanese': <>
    <path className="tool-art-back" d="M49 46h46a8 8 0 0 1 8 8v29a8 8 0 0 1-8 8H84l-14 13V91H49a8 8 0 0 1-8-8V54a8 8 0 0 1 8-8Z"/>
    <path className="tool-art-paper" d="M23 20h49a8 8 0 0 1 8 8v32a8 8 0 0 1-8 8H49L33 81V68H23a8 8 0 0 1-8-8V28a8 8 0 0 1 8-8Z"/>
    <text x="32" y="54" className="tool-art-letter">あ</text><path d="m76 78 8-17 8 17m-13-5h10"/>
  </>,
  'work-problems': <>
    <path className="tool-art-back" d="M25 36h64a8 8 0 0 1 8 8v47H17V44a8 8 0 0 1 8-8Z"/>
    <rect className="tool-art-paper" x="17" y="34" width="80" height="55" rx="8"/>
    <path d="M43 34V24h28v10M17 53c20 11 59 11 80 0M52 55h12v13H52z"/>
    <path className="tool-art-solid" d="M80 71h23v23H91l-11 9V71Z"/><path className="tool-art-contrast" d="M91 77v7m0 5v.1"/>
  </>,
  'hsp-calculator': <>
    <rect className="tool-art-back" x="33" y="16" width="58" height="85" rx="10" transform="rotate(8 62 58)"/>
    <rect className="tool-art-paper" x="27" y="15" width="57" height="85" rx="9"/><rect className="tool-art-back" x="37" y="27" width="37" height="20" rx="4"/>
    <path d="M39 60h5m11 0h5m11 0h2M39 73h5m11 0h5m11 0h2M39 86h5m11 0h5"/>
    <path className="tool-art-solid" d="m91 62 5 10 11 2-8 8 2 12-10-6-10 6 2-12-8-8 11-2 5-10Z"/>
  </>,
  scholarships: <>
    <path className="tool-art-paper" d="M24 45h59v44H24z"/><path d="M36 45v-9h34v9M34 60h25m-25 11h17"/>
    <path className="tool-art-solid" d="m16 29 36-14 36 14-36 15-36-15Z"/><path d="M87 29v21"/>
    <circle className="tool-art-back" cx="83" cy="78" r="23"/><circle className="tool-art-paper" cx="80" cy="75" r="21"/>
    <path d="m73 64 7 9 7-9m-7 9v14m-8-12h16m-16 6h16"/>
  </>,
  'study-funding': <>
    <rect className="tool-art-back" x="17" y="39" width="81" height="56" rx="9"/>
    <path className="tool-art-paper" d="M39 16h46v63l-8-5-8 5-7-5-8 5-7-5-8 5V16Z"/><path d="M50 30h23M50 40h23M50 50h14"/>
    <path className="tool-art-solid" d="M18 59h80v35H27a9 9 0 0 1-9-9V59Z"/>
    <rect className="tool-art-paper" x="76" y="66" width="29" height="19" rx="5"/><path d="m85 75 4 4 8-8"/>
  </>,
  'rental-help': <>
    <path className="tool-art-back" d="m24 49 37-29 35 29v48H24V49Z"/>
    <path className="tool-art-paper" d="m17 46 35-29 35 29v46H17V46Z"/><path d="m11 51 41-34 41 34M30 54h15v15H30zM59 92V65h14v27"/>
    <circle className="tool-art-solid" cx="88" cy="73" r="13"/><path d="m80 83-18 18m8-8 5 5m-10 0 5 5" strokeWidth="5"/>
  </>,
  'student-work': <>
    <rect className="tool-art-back" x="19" y="47" width="78" height="48" rx="8"/><path d="M43 47V35h29v12"/>
    <rect className="tool-art-paper" x="18" y="54" width="78" height="42" rx="7"/><path d="M18 68h78m-43-4h13v10H53z"/>
    <circle className="tool-art-paper" cx="79" cy="36" r="24"/><path d="M79 21v15l10 6" strokeWidth="3"/><circle className="tool-art-solid" cx="79" cy="36" r="3"/>
  </>,
  'jlpt-calendar': <>
    <rect className="tool-art-paper" x="20" y="24" width="72" height="70" rx="8"/><path d="M20 45h72M36 17v16m39-16v16M32 57h9m10 0h9M32 70h9m10 0h9"/>
    <rect className="tool-art-back" x="68" y="51" width="14" height="15" rx="3"/><path d="m71 58 3 3 5-6"/>
    <path className="tool-art-solid" d="m95 64 10 10-26 27-14 4 4-14 26-27Z"/><path className="tool-art-contrast" d="m91 69 9 9"/>
  </>,
  'family-life': <>
    <path className="tool-art-back" d="m55 49 24-20 25 20v45H55V49Z"/>
    <path className="tool-art-paper" d="m17 48 34-28 34 28v47H17V48Z"/><path d="m11 53 40-33 40 33M29 58h13v14H29zM55 95V64h17v31"/>
    <path className="tool-art-solid" d="M83 58c-12-15-29 2 0 21 29-19 12-36 0-21Z"/>
  </>,
  'arrival-apps': <>
    <rect className="tool-art-back" x="37" y="13" width="53" height="92" rx="11" transform="rotate(8 63 59)"/>
    <rect className="tool-art-paper" x="30" y="13" width="53" height="91" rx="11"/><path d="M47 22h19M50 95h12"/>
    <rect className="tool-art-solid" x="40" y="36" width="13" height="13" rx="4"/><rect className="tool-art-back" x="61" y="36" width="13" height="13" rx="4"/>
    <rect className="tool-art-back" x="40" y="57" width="13" height="13" rx="4"/><rect className="tool-art-solid" x="61" y="57" width="13" height="13" rx="4"/>
    <path className="tool-art-paper" d="M79 70h23v20H92l-9 8v-8h-4V70Z"/><path d="M85 77h11m-11 6h7"/>
  </>,
  'income-abroad': <>
    <circle className="tool-art-back" cx="45" cy="38" r="22"/><ellipse cx="45" cy="38" rx="10" ry="22"/><path d="M23 38h44M28 26h34M28 50h34"/>
    <rect className="tool-art-paper" x="22" y="57" width="80" height="40" rx="8"/><path d="M31 57V44h58v13"/>
    <rect className="tool-art-solid" x="78" y="67" width="27" height="19" rx="5"/><path className="tool-art-contrast" d="M87 76h6"/>
    <path d="m71 40 12-12 8 5 13-15m-12 0h12v12" strokeWidth="3"/>
  </>,
};

export function PlanningArt({ id }: { id: PlannerId }) {
  return <svg className="planning-illustration" data-art={id} viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <circle className="tool-art-halo" cx="60" cy="60" r="51"/>
    <ellipse className="tool-art-shadow" cx="61" cy="105" rx="38" ry="5"/>
    <g className="tool-art-drawing">{drawings[id]}</g>
    <path className="tool-art-spark" d="M105 42v8m-4-4h8M12 80v6m-3-3h6"/>
  </svg>;
}
