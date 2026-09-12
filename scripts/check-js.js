import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

// Discover all maintained modules so new features cannot silently miss syntax QA.
const root = new URL("../", import.meta.url);
let checked = 0;
for (const directory of ["assets/js/", "server/", "scripts/"]) {
    for (const entry of await readdir(new URL(directory, root), { recursive: true, withFileTypes: true })) {
        if (!entry.isFile() || !/\.(?:js|mjs|cjs)$/.test(entry.name)) continue;
        const path = join(entry.parentPath, entry.name);
        const result = spawnSync(process.execPath, ["--check", path], { stdio: "inherit", windowsHide: true });
        if (result.error) throw result.error;
        if (result.status !== 0) process.exit(result.status || 1);
        checked++;
    }
}
console.log(`Syntax checked: ${checked} JavaScript files.`);
