import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function checkMigrationVersions(directory) {
  const versions = new Map();
  const files = readdirSync(directory).filter(file => file.endsWith('.sql')).sort();
  for (const file of files) {
    const match = /^(\d+)_(.+)\.sql$/.exec(file);
    if (!match) throw new Error(`Invalid migration filename: ${file}`);
    const previous = versions.get(match[1]);
    if (previous) throw new Error(`Duplicate migration version ${match[1]}: ${previous} and ${file}`);
    versions.set(match[1], file);
  }
  const base = '20261106_fasoo_schema.sql';
  if (files.includes(base) && files[0] !== base) {
    throw new Error(`Base schema must sort first: ${base}; found ${files[0]} before it`);
  }
  return files;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const files = checkMigrationVersions(resolve('supabase/migrations'));
    console.log(`Validated ${files.length} unique migration versions.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
