// One-time, mechanical vendoring of public-domain geographic data and Leaflet.
// Not run during requests/deploys. No API keys, tiles, geolocation or user data.
import { mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const directory = new URL("../server/owner-map/assets/", import.meta.url);
await mkdir(directory, { recursive: true });
const sources = [];
async function download(url, file, expected) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${response.status}: ${url}`);
    const value = await response.text();
    const hash = createHash("sha256").update(value).digest("base64");
    if (expected && hash !== expected) throw new Error(`Integrity mismatch: ${url}`);
    sources.push({ url, sha256: hash });
    if (file) await writeFile(new URL(file, directory), value);
    return value;
}
await download("https://unpkg.com/leaflet@1.9.4/dist/leaflet.js", "leaflet.js", "20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=");
await download("https://unpkg.com/leaflet@1.9.4/dist/leaflet.css", "leaflet.css", "p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=");
await download("https://unpkg.com/leaflet@1.9.4/LICENSE", "LEAFLET-LICENSE.txt");
const geographic = JSON.parse(await download("https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson"));
// Regional overview only, not a campus/street map or a boundary authority.
const names = new Set(["Japan", "South Korea", "North Korea", "China", "Russia", "Taiwan"]);
const features = geographic.features.filter(f => names.has(f.properties.ADMIN)).map(f => ({
    type: "Feature", properties: { name: f.properties.ADMIN }, geometry: f.geometry
}));
if (features.length !== 6) throw new Error("Unexpected geography source schema");
await writeFile(new URL("geography.json", directory), JSON.stringify({ type: "FeatureCollection", features }));
await writeFile(new URL("SOURCES.json", directory), JSON.stringify({ generated: new Date().toISOString().slice(0, 10), sources, geographyLicense: "Natural Earth public domain", leafletLicense: "BSD-2-Clause" }, null, 2));
console.log(`Vendored Leaflet 1.9.4 and ${features.length} regional outlines.`);
