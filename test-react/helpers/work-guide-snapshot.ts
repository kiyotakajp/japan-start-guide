import { createHash } from 'node:crypto';

/** Frozen legacy parity: all visible copy, link attributes and native choices. */
export function workGuideSnapshot(host: Element) {
  const value = {
    text: host.textContent?.replace(/\s+/g, ' ').trim(),
    links: [...host.querySelectorAll('a')].map(link => [link.textContent, link.getAttribute('href'), link.target, link.rel]),
    buttons: [...host.querySelectorAll('button')].map(button => [button.textContent, button.type, button.dataset.workChoose, button.getAttribute('aria-pressed'), button.disabled]),
    sectors: [...host.querySelectorAll<HTMLSelectElement>('select')].map(select => ({
      value: select.value, disabled: select.disabled,
      options: [...select.options].map(option => [option.value, option.textContent]),
    })),
    headings: [...host.querySelectorAll('h3,h4,summary')].map(node => node.textContent),
  };
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}
