#!/usr/bin/env node
/**
 * Packages are standalone, so each one carries its own copy of src/engine.
 * models-mecha holds the reference copy.
 *
 *   npm run engine:check              lists files that differ, exits 1 if any do
 *   npm run engine:sync               brings the other copies up to date
 *   npm run engine:sync -- --force    also replaces copies that were edited by hand
 *
 * Each synced copy has a `.synced` file with a fingerprint of what was put there.
 * If the copy no longer matches it, somebody changed that copy on purpose.
 */
import { createHash } from 'node:crypto';
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const packages = join(import.meta.dirname, '..', 'packages');
const reference = join(packages, 'models-mecha', 'src', 'engine');
const write = process.argv.includes('--write'), force = process.argv.includes('--force');
const STAMP = '.synced';

const files = (dir) => readdirSync(dir, { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile() && e.name !== STAMP && e.name !== '.DS_Store').map((e) => join(e.parentPath, e.name).slice(dir.length + 1)).sort();
const fingerprint = (dir) => {
  const hash = createHash('sha256');
  for (const f of files(dir)) hash.update(f).update(readFileSync(join(dir, f)));
  return hash.digest('hex');
};

let failed = false;
for (const name of readdirSync(packages)) {
  const copy = join(packages, name, 'src', 'engine'), stamp = join(copy, STAMP);
  if (copy === reference || !existsSync(copy)) continue;
  const changed = [...new Set([...files(reference), ...files(copy)])].filter((f) => {
    const a = join(reference, f), b = join(copy, f);
    return !existsSync(a) || !existsSync(b) || !readFileSync(a).equals(readFileSync(b));
  });
  if (!changed.length) {
    if (write) writeFileSync(stamp, `${fingerprint(copy)}\n`); // a new package, copied by hand
    console.log(`${name}: engine matches`);
    continue;
  }
  console.log(`${name}: ${changed.length} file(s) differ\n  ${changed.join('\n  ')}`);
  const edited = !existsSync(stamp) || readFileSync(stamp, 'utf8').trim() !== fingerprint(copy);
  if (!write) { failed = true; continue; }
  if (edited && !force) {
    console.log(`${name}: left alone, this copy was edited by hand. Move the edits to models-mecha, or replace the copy with: npm run engine:sync -- --force`);
    failed = true;
    continue;
  }
  rmSync(copy, { recursive: true });
  cpSync(reference, copy, { recursive: true });
  writeFileSync(stamp, `${fingerprint(copy)}\n`);
  console.log(`${name}: engine replaced with the reference copy`);
}
process.exit(failed ? 1 : 0);
