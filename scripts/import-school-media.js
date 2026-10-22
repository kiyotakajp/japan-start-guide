// Maintainer-only download of reviewed school photos. No runtime proxy or CSP changes.
// Usage: node scripts/import-school-media.js [JSON manifest paths...]
// Original image bytes are retained; stdout is the import report for school-media.js.
import { mkdir, readFile, writeFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const directory = new URL('../assets/images/schools/', import.meta.url);
const manifests = process.argv.slice(2);
if (!manifests.length) throw new Error('Pass reviewed school media JSON manifests.');
const records = (await Promise.all(manifests.map(async path => JSON.parse(await readFile(resolve(path), 'utf8'))))).flat();
const https = value => typeof value === 'string' && /^https:\/\//.test(value);
for (const record of records) {
    if (!record.name || !record.city || !https(record.programs) || record.image && (!https(record.image) || !https(record.source))) throw new Error(`Invalid record: ${record.name} / ${record.city}`);
}
await mkdir(directory, { recursive: true });
const downloads = new Map();
async function download(url) {
    const response = await fetch(url, { signal: AbortSignal.timeout(25000), headers: { 'User-Agent': 'JapanStartGuide/1.0 (school-photo-import)' } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const mime = response.headers.get('content-type')?.split(';')[0];
    if (!/^image\//.test(mime || '') && !['text/plain','application/octet-stream'].includes(mime)) throw new Error(`Unsupported image: ${mime}`);
    const declared = Number(response.headers.get('content-length'));
    if (declared > 8_000_000) throw new Error('Image exceeds 8 MB');
    const chunks = []; let size = 0;
    for await (const chunk of response.body) { size += chunk.length; if (size > 8_000_000) throw new Error('Image exceeds 8 MB'); chunks.push(chunk); }
    const bytes = Buffer.concat(chunks);
    // Some official servers label WebP as text/plain. Trust validated bytes, not an extension.
    const ext = bytes[0] === 255 && bytes[1] === 216 ? 'jpg'
        : bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ? 'png'
        : bytes.toString('ascii',0,4) === 'RIFF' && bytes.toString('ascii',8,12) === 'WEBP' ? 'webp' : null;
    if (!ext) throw new Error('Image signature mismatch');
    const hash = createHash('sha256').update(bytes).digest('hex');
    const name = `${hash.slice(0,20)}.${ext}`, file = new URL(name,directory);
    try { const current = await readFile(file); if (!current.equals(bytes)) throw new Error('Hash collision'); }
    catch (error) { if (error.code !== 'ENOENT') throw error; await writeFile(file,bytes,{flag:'wx'}); }
    return {src:`assets/images/schools/${name}`,sha256:hash,bytes:(await stat(file)).size};
}
const result = [], errors = [];
// Modest concurrency; shared photos are fetched once even when a city has an alias.
let cursor = 0;
await Promise.all(Array.from({length:4},async()=>{
    while(cursor < records.length) {
        const record = records[cursor++];
        if (!record.image) { result.push({...record,src:null}); continue; }
        try {
            if (!downloads.has(record.image)) downloads.set(record.image,download(record.image));
            result.push({...record,...await downloads.get(record.image)});
        } catch(error) { errors.push({name:record.name,city:record.city,image:record.image,error:error.message}); }
    }
}));
console.log(JSON.stringify({records:result.sort((a,b)=>a.name.localeCompare(b.name)||a.city.localeCompare(b.city)),errors}));
if(errors.length)process.exitCode=1;
