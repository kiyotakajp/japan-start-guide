import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { ResultSummary } from '../frontend/route/result-summary';
import type { ResultSummaryProps } from '../frontend/route/result-summary';

const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://guide.example' });
for (const key of ['window', 'document', 'HTMLElement', 'Node', 'Event', 'CustomEvent', 'MouseEvent', 'navigator'] as const) {
  Object.defineProperty(globalThis, key, {value: key === 'window' ? dom.window : dom.window[key], configurable: true});
}
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const { render, fireEvent, cleanup } = await import('@testing-library/react');

test('summary is text-safe, has four blocks and one action, preserves disclosure and respects busy state', () => {
  let calls = 0;
  const props: ResultSummaryProps = {language:'ru',paths:[{title:'<img src=x onerror=alert(1)>',context:'Kyoto'}],costs:[{label:'Known costs',value:'¥123,456 – ¥345,678'}],note:'Not an invoice',pending:['a','b','c','d','a',''],next:{label:'Continue',run:()=>calls++},busy:false};
  const view = render(<ResultSummary {...props} />);
  try {
    assert.equal(view.container.querySelectorAll('[data-result-block]').length, 4);
    assert.equal(view.container.querySelector('img'), null);
    assert.equal(view.container.querySelector('dd > span')?.textContent, props.costs[0]?.value);
    assert.equal(view.container.querySelectorAll('[data-result-block=pending] li').length, 4);
    const details = view.container.querySelector('details')!;
    details.open = true;
    fireEvent.click(view.container.querySelector('[data-result-next]')!); assert.equal(calls, 1);
    view.rerender(<ResultSummary {...props} busy language="en" />);
    assert.equal(details.open, true);
    assert.equal(view.container.querySelector('button')?.disabled, true);
    fireEvent.click(view.container.querySelector('[data-result-next]')!); assert.equal(calls, 1);
    view.rerender(<ResultSummary {...props} language="jp" pending={[]} />);
    assert.equal(view.container.querySelector('details'), null);
    assert.match(view.container.textContent!, /確認すること/);
    const media = {src:'assets/images/schools/real.webp',alt:'School entrance',source:'https://school.example/campus',author:'Photographer',license:'CC BY-SA',licenseUrl:'https://example.org/license'};
    const journeyPaths = [{title:'School',city:'Kyoto',dates:'2028 → 2030',duration:'24 months',media}, {title:'Work',city:'Tokyo',dates:'2030 → 2030',type:'work'}];
    view.rerender(<ResultSummary {...props} journey paths={journeyPaths} costs={[...props.costs,{label:'Incomplete total',value:'¥999,999'}]} />);
    assert.equal(view.container.querySelectorAll('.plan-summary [data-result-block]').length, 5);
    assert.equal(view.container.querySelectorAll('.result-path li').length, 2);
    assert.equal(view.container.querySelector('.plan-stage-photo img')?.getAttribute('src'),media.src);
    assert.equal(view.container.querySelector('.plan-stage-photo img')?.getAttribute('alt'),media.alt);
    assert.equal(view.container.querySelector('.plan-stage-photo a')?.getAttribute('href'),media.source);
    assert.match(view.container.querySelector('figcaption')!.textContent!,/Photographer.*CC BY-SA/);
    assert.match(view.container.querySelector('.plan-stage-dates')!.textContent!,/2028 → 2030.*24 months/);
    assert.match(view.container.querySelector('.plan-estimate-note')!.textContent!,/Not an invoice/);
    assert.equal(view.container.querySelector('.result-total dd > span')?.textContent,'¥999,999');
    let converted = '';
    window.addEventListener('jsg:convert-yen', event => { converted=(event as CustomEvent<{text:string}>).detail.text; }, {once:true});
    fireEvent.click(view.container.querySelector('.result-total .visitor-price')!);
    assert.equal(converted,'¥999,999');
    view.rerender(<ResultSummary {...props} journey busy paths={journeyPaths.slice(0,1)} costs={[{label:'Unknown',value:'Not calculated'}]} />);
    assert.equal(view.container.querySelectorAll('.result-path li').length,1);
    assert.equal(view.container.querySelectorAll('.visitor-price').length,0);
    assert.equal(view.container.querySelector<HTMLButtonElement>('[data-result-next]')!.disabled,true);
  } finally { cleanup(); dom.window.close(); }
});
