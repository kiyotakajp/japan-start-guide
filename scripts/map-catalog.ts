import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createContext, runInContext } from 'node:vm';
import { catalogSchema } from '../frontend/map/catalog';

// Temporary build-time data adapter only. The browser never runs these legacy
// scripts. The current catalogue remains authoritative until its own migration.
export async function buildMapCatalog({ write = true }: { write?: boolean } = {}) {
  const context = createContext({ URL, URLSearchParams });
  for (const path of ['assets/js/guide-catalog.js', 'assets/js/institution-data.js', 'assets/js/college-data.js', 'assets/js/school-fees.js', 'assets/js/school-profiles.js', 'assets/js/tuition-estimate.js', 'assets/js/english-programs.js', 'server/owner-map/assets/model.js', 'server/owner-map/assets/photos.js']) {
    runInContext(await readFile(path, 'utf8'), context, { filename: path, timeout: 2000 });
  }
  const serialized: unknown = runInContext(`JSON.stringify({
    version: 1,
    schools: JSGOpportunityMap.schools().map(item => ({
      id: item.id, type: item.type, name: item.school.name, level: item.school.level || '', direction: item.school.direction || '', cities: item.cities,
      campuses: Object.fromEntries(JSGOpportunityMap.cities.filter(city => item.cities.includes(city.key)).map(city => {
        const fee = JSGOpportunityMap.fee(item, city);
        const safe = value => { try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password ? url.href : null; } catch { return null; } };
        return [city.key, { name: JSGGuideCatalog.campusName(item.school, city.key), url: safe(JSGGuideCatalog.campusUrl(item.school, city.key)),
          fee: fee ? { low: fee.low, high: fee.high, insurance: Boolean(fee.insurance), source: safe(fee.items?.[0]?.source?.url || fee.items?.[0]?.source) } : null }];
      }))
    })),
    programmes: JSGEnglishPrograms.programmes,
    photos: JSGMapPhotos
  })`, context, { timeout: 2000 });
  if (typeof serialized !== 'string') throw new Error('Catalogue serialization failed');
  const parsed: unknown = JSON.parse(serialized);
  const catalog = catalogSchema.parse(parsed);
  if (write) {
    await mkdir('dist/data', { recursive: true });
    await writeFile('dist/data/opportunity-catalog.json', JSON.stringify(catalog));
  }
  return catalog;
}
