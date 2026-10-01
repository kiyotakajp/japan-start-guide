import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { ResultSummary } from '../frontend/route/result-summary';
import type { ResultSummaryProps } from '../frontend/route/result-summary';

const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://guide.example' });
for (const key of ['window', 'document', 'HTMLElement', 'Node', 'Event', 'MouseEvent', 'navigator'] as const) {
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
  } finally { cleanup(); dom.window.close(); }
});
