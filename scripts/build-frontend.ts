import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { build } from 'vite';
import type { Manifest } from 'vite';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { App } from '../frontend/App';
import { isPage, pageConfig } from '../frontend/pages';
import { messages } from '../frontend/content/messages';

await build();
const manifest = JSON.parse(await readFile('dist/client/.vite/manifest.json', 'utf8')) as Manifest;
const entry = manifest['frontend/main.tsx'];
if (!entry?.isEntry) throw new Error('React build entrypoint is missing');
const escape = (text: string) => text.replace(/[&<>"']/g, value => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[value] ?? value);
const commonStyles = ['style.css?v=production-v5', 'site-ui.css?v=move-layout-v2', 'visitor-tools.css?v=visitor-inline-v2'];
await mkdir('dist/pages', { recursive: true });
for (const name of Object.keys(pageConfig)) {
  if (!isPage(name)) throw new Error('Invalid page');
  const config = pageConfig[name];
  const title = escape(messages.ru[config.title]);
  const description = escape(messages.ru[config.description]);
  const html = `<!doctype html>
<html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light dark"><meta name="theme-color" content="#f4f6fc">
<script src="/assets/js/theme-init.js?v=production-v5"></script>
<title>${title}</title><meta name="description" content="${description}">
<meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:type" content="website">
<meta property="og:image" content="https://japan-start-guide-ru.onrender.com/og-glass.png"><meta property="og:image:alt" content="Japan Start Guide — Учёба · Переезд · Путешествия">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${description}"><meta name="twitter:image" content="https://japan-start-guide-ru.onrender.com/og-glass.png">
<link rel="icon" href="/assets/images/ui/favicon.svg" type="image/svg+xml">
${[...commonStyles, ...config.styles].map(style => `<link rel="stylesheet" href="/assets/css/${style}">`).join('\n')}
${(entry.css ?? []).map(css => `<link rel="stylesheet" href="/react-assets/${escape(css)}">`).join('\n')}
</head><body class="${config.bodyClass}">
<div id="react-root" data-page="${name}">${renderToString(createElement(App, { page: name }))}</div>
<script type="module" src="/react-assets/${escape(entry.file)}"></script>
</body></html>`;
  await writeFile(resolve('dist/pages', config.file), html);
}
console.log(`Prerendered ${Object.keys(pageConfig).length} React pages; no legacy UI scripts included.`);
