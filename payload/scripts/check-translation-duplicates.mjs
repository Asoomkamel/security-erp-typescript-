import fs from 'node:fs';
import path from 'node:path';

const file = path.resolve('apps/web/src/i18n/legacy-translations.ts');
const source = fs.readFileSync(file, 'utf8');
const lines = source.split(/\r?\n/u);
const seen = new Map();
const duplicates = [];
let inMap = false;

for (let index = 0; index < lines.length; index += 1) {
  const line = lines[index];

  if (line.startsWith('export const arabicToEnglish')) {
    inMap = true;
    continue;
  }

  if (inMap && line.trim() === '};') {
    inMap = false;
    continue;
  }

  if (!inMap) continue;

  const match = line.match(/^\s*(['"])((?:.(?!\1))*.?)\1\s*:/u);
  if (!match) continue;

  const key = match[2];
  const lineNumber = index + 1;

  if (seen.has(key)) {
    duplicates.push({
      key,
      firstLine: seen.get(key),
      duplicateLine: lineNumber,
    });
  } else {
    seen.set(key, lineNumber);
  }
}

if (duplicates.length > 0) {
  console.error('Duplicate Arabic translation keys were found:');
  for (const duplicate of duplicates) {
    console.error(
      `- ${duplicate.key}: lines ${duplicate.firstLine} and ${duplicate.duplicateLine}`,
    );
  }
  process.exit(1);
}

console.log(`[OK] ${seen.size} Arabic translation keys are unique.`);
