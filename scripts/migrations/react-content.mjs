// One-time mechanical HTML -> TSX conversion. Not part of the production build.
// The reviewed TSX and typed copy become the editable source of these pages.
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { runInContext } from 'node:vm';
import { JSDOM } from 'jsdom';

const keys = new Set(['navHome', 'navMove', 'navMap', 'navTravel', 'navVideos', 'navServices', 'navAccount', 'navContacts', 'uiSkip', 'uiMenu', 'uiCloseMenu', 'uiNavigation', 'uiLanguage', 'themeToggleLabel', 'uiFooterNote', 'uiFooterNav', 'pageTitleHome', 'pageTitleServices', 'metaDescriptionHome', 'metaDescriptionServices', 'serviceRequestEmailName', 'serviceRequestEmailMethod', 'serviceRequestEmailContact', 'serviceRequestEmailQuestion', 'serviceRequestEmailSubject', 'serviceRequestStatusNeed', 'serviceRequestStatusOpeningEmail', 'serviceRequestSubmitBtn']);
const q = JSON.stringify;
const aliases = { class: 'className', for: 'htmlFor', tabindex: 'tabIndex', autocomplete: 'autoComplete', fetchpriority: 'fetchPriority', 'stroke-width': 'strokeWidth', 'stroke-linecap': 'strokeLinecap', 'stroke-linejoin': 'strokeLinejoin' };
const voidTags = new Set(['img', 'input', 'br', 'hr', 'meta', 'link']);
function translate(key) { keys.add(key); return `{t(${q(key)})}`; }
function jsx(node, level = 2) {
  const pad = ' '.repeat(level);
  if (node.nodeType === 3) {
    const value = node.textContent.replace(/\s+/g, ' ').trim();
    return value ? `${pad}{${q(value)}}` : '';
  }
  if (node.nodeType !== 1) return '';
  const tag = node.localName;
  const attrs = [];
  const card = node.getAttribute('data-service-card');
  const panel = node.getAttribute('data-service-panel');
  const target = node.getAttribute('data-service-target');
  for (const { name, value } of node.attributes) {
    if (name.startsWith('data-i18n')) continue;
    if (name === 'class' && (card || panel || node.id === 'serviceRequestForm')) continue;
    const key = node.getAttribute(`data-i18n-${name}`);
    attrs.push(`${aliases[name] || name}=${key ? translate(key) : name === 'required' ? '{true}' : name === 'rows' || name === 'tabindex' ? `{${Number(value)}}` : q(value)}`);
  }
  if (card) attrs.push(`className={${q(node.className)} + (selected === ${q(card)} ? ' active' : '')}`);
  if (panel) attrs.push(`className="service-detail-panel" id=${q(`service-details-${panel}`)} hidden={selected !== ${q(panel)}}`);
  if (target) attrs.push(`aria-controls=${q(`service-details-${target}`)} aria-expanded={selected === ${q(target)}} onClick={() => selectService(${q(target)})}`);
  if (node.hasAttribute('data-service-form-link')) attrs.push('onClick={openRequest} aria-controls="serviceRequestForm" aria-expanded={requestOpen}');
  if (node.id === 'serviceRequestForm') attrs.push('className="service-request-section" hidden={!requestOpen}');
  if (node.id === 'serviceRequestFormElement') attrs.push('onSubmit={submit}');
  const start = `${pad}<${tag}${attrs.length ? ' ' + attrs.join(' ') : ''}`;
  if (voidTags.has(tag)) return `${start} />`;
  const key = node.getAttribute('data-i18n');
  const content = node.id === 'serviceRequestStatus' ? '{status ? t(status) : null}{email && <a href={email}>{t("serviceRequestSubmitBtn")}</a>}' : key ? translate(key) : null;
  if (content !== null) return `${start}>${content}</${tag}>`;
  const children = [...node.childNodes].map(child => jsx(child, level + 2)).filter(Boolean).join('\n');
  return children ? `${start}>\n${children}\n${pad}</${tag}>` : `${start} />`;
}
await mkdir('frontend/pages', { recursive: true });
await mkdir('frontend/content', { recursive: true });
for (const [file, component] of [['index', 'HomePage'], ['services', 'ServicesContent']]) {
  const dom = new JSDOM(await readFile(`${file}.html`, 'utf8'));
  const main = dom.window.document.querySelector('main');
  const content = jsx(main);
  let prefix = `import { usePreferences } from '../lib/i18n';\n`;
  let params = '';
  if (file === 'services') {
    prefix += `import type { FormEvent, MouseEvent } from 'react';\nimport type { MessageKey } from '../lib/i18n';\nimport type { ServiceId } from './services-model';\n\ninterface Props {\n  selected: ServiceId | null;\n  selectService: (id: ServiceId) => void;\n  requestOpen: boolean;\n  openRequest: (event: MouseEvent<HTMLAnchorElement>) => void;\n  submit: (event: FormEvent<HTMLFormElement>) => void;\n  status: MessageKey | null;\n  email: string | null;\n}\n`;
    params = '{ selected, selectService, requestOpen, openRequest, submit, status, email }: Props';
  }
  await writeFile(`frontend/pages/${component}.tsx`, `${prefix}\nexport function ${component}(${params}) {\n  const { t } = usePreferences();\n  return (\n${content}\n  );\n}\n`);
  dom.window.close();
}
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://migration.invalid', runScripts: 'outside-only' });
dom.window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
dom.window.fetch = () => { throw new Error('Migration must not request external data'); };
runInContext(await readFile('assets/js/script.js', 'utf8'), dom.getInternalVMContext());
const dictionary = runInContext('translations', dom.getInternalVMContext());
const result = Object.fromEntries(['ru', 'en', 'jp'].map(language => [language, Object.fromEntries([...keys].sort().map(key => {
  if (typeof dictionary[language]?.[key] !== 'string') throw new Error(`Missing ${language}:${key}`);
  return [key, dictionary[language][key]];
}))]));
await writeFile('frontend/content/messages.ts', `// Copy preserved from the existing RU/EN/JP pages. Edit this file for React pages.\nexport const messages = ${JSON.stringify(result, null, 2)} as const;\n`);
dom.window.close();
console.log(`Converted two pages and ${keys.size} translation keys per language.`);
