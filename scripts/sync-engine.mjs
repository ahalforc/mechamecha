#!/usr/bin/env node
/**
 * Packages are standalone, so each one carries its own copy of what it shares.
 *
 *   src/engine             the reference is models-mecha/src/engine
 *   src/models/<name>      parts and content of models-<name>, for packages that load finished units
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
const write = process.argv.includes('--write'), force = process.argv.includes('--force');
const STAMP = '.synced';

/** Paths of the files in some folders of `dir`, or in all of it. */
const files = (dir, folders = ['']) => folders.flatMap((folder) => (existsSync(join(dir, folder)) ? readdirSync(join(dir, folder), { recursive: true, withFileTypes: true }) : []))
  .filter((e) => e.isFile() && e.name !== STAMP && e.name !== '.DS_Store').map((e) => join(e.parentPath, e.name).slice(dir.length + 1)).sort();
const fingerprint = (dir) => {
  const hash = createHash('sha256');
  for (const f of files(dir)) hash.update(f).update(readFileSync(join(dir, f)));
  return hash.digest('hex');
};

let failed = false;
/** Compares one copy with its reference and replaces it if asked to. `folders` limits what is copied. */
function sync(label, reference, copy, folders) {
  if (copy === reference || !existsSync(copy)) return;
  const stamp = join(copy, STAMP);
  const changed = [...new Set([...files(reference, folders), ...files(copy)])].filter((f) => {
    const a = join(reference, f), b = join(copy, f);
    return !existsSync(a) || !existsSync(b) || !readFileSync(a).equals(readFileSync(b));
  });
  if (!changed.length) {
    if (write) writeFileSync(stamp, `${fingerprint(copy)}\n`); // a new package, copied by hand
    console.log(`${label} matches`);
    return;
  }
  console.log(`${label}: ${changed.length} file(s) differ\n  ${changed.join('\n  ')}`);
  const edited = files(copy).length > 0 && (!existsSync(stamp) || readFileSync(stamp, 'utf8').trim() !== fingerprint(copy));
  if (!write) { failed = true; return; }
  if (edited && !force) {
    console.log(`${label}: left alone, this copy was edited by hand. Move the edits to the reference, or replace the copy with: npm run engine:sync -- --force`);
    failed = true;
    return;
  }
  rmSync(copy, { recursive: true });
  for (const folder of folders ?? ['']) cpSync(join(reference, folder), join(copy, folder), { recursive: true });
  writeFileSync(stamp, `${fingerprint(copy)}\n`);
  console.log(`${label}: replaced with the reference copy`);
}

for (const name of readdirSync(packages)) {
  const src = join(packages, name, 'src'), models = join(src, 'models');
  sync(`${name}: engine`, join(packages, 'models-mecha', 'src', 'engine'), join(src, 'engine'));
  if (existsSync(models)) for (const kind of readdirSync(models)) {
    const reference = join(packages, `models-${kind}`, 'src');
    if (existsSync(reference)) sync(`${name}: ${kind} catalogue`, reference, join(models, kind), ['parts', 'content']);
  }
}
process.exit(failed ? 1 : 0);
