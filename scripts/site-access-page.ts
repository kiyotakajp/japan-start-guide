import {readFile} from 'node:fs/promises';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {AccessPage} from '../frontend/access/AccessPage';
import {accessCopy} from '../frontend/access/copy';
/** No account, owner email, requested URL or reset token enters SSR output. */
export function renderAccessDocument(){return '<!doctype html>\n<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n<meta name="robots" content="noindex,nofollow,noarchive"><title>'+accessCopy.title+'</title>\n<link rel="stylesheet" href="/assets/css/site-access.css"><script src="/assets/js/site-access.js" defer></script></head>\n<body>'+renderToStaticMarkup(createElement(AccessPage))+'</body></html>';}
export function accessPageMirror(){return '/* GENERATED from frontend/access/AccessPage.tsx. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\nexport const privateAccessPage = '+JSON.stringify(renderAccessDocument())+';\n';}
export async function verifyAccessPage(){if((await readFile('server/site-access-page.js','utf8')).replaceAll('\r\n','\n')!==accessPageMirror())throw Error('Site access SSR mirror is stale; generate from scripts/site-access-page.ts.');}
