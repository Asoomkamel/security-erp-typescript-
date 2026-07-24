import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, '..');
const pagesDirectory = path.join(root, 'apps/web/src/pages');
const errors = [];

const pageFiles = fs.readdirSync(pagesDirectory)
  .filter((name) => name.endsWith('.tsx'))
  .map((name) => path.join(pagesDirectory, name));

for (const file of pageFiles) {
  const source = fs.readFileSync(file, 'utf8');
  const relative = path.relative(root, file).replaceAll('\\', '/');
  if (/<table\b/u.test(source)) errors.push(`${relative}: raw table found; use DataTable`);
  if (/<select\b/u.test(source)) errors.push(`${relative}: raw select found; use AppSelect or SelectField`);
  if (/type=["'](?:date|datetime-local|file)["']/u.test(source)) {
    errors.push(`${relative}: native date/file input found; use localized controls`);
  }
  if (/Security ERP\s*·\s*v/u.test(source)) {
    errors.push(`${relative}: page-level footer/version found; use AppFooter in AdminLayout`);
  }
}

const requiredFiles = [
  'apps/web/src/components/ui/DataTable.tsx',
  'apps/web/src/components/ui/EmptyState.tsx',
  'apps/web/src/components/ui/SummaryCard.tsx',
  'apps/web/src/components/ui/LocalizedDateField.tsx',
  'apps/web/src/components/ui/LocalizedFileInput.tsx',
  'apps/web/src/components/ui/FormControls.tsx',
  'apps/web/src/components/ui/ChartState.tsx',
  'apps/web/src/components/layout/AppFooter.tsx',
];

for (const relative of requiredFiles) {
  if (!fs.existsSync(path.join(root, relative))) errors.push(`Missing design-system file: ${relative}`);
}

const layout = fs.readFileSync(path.join(root, 'apps/web/src/components/layout/AdminLayout.tsx'), 'utf8');
if (!layout.includes('<AppFooter')) errors.push('AdminLayout does not mount AppFooter');

const css = fs.readFileSync(path.join(root, 'apps/web/src/index.css'), 'utf8');
for (const token of ['--positive:', '--warning-semantic:', '--danger-semantic:', '--brand:', '.empty-state', '.table-footer', '.app-footer']) {
  if (!css.includes(token)) errors.push(`CSS design token/rule is missing: ${token}`);
}

if (errors.length) {
  console.error(`Design-system validation failed with ${errors.length} error(s):`);
  for (const error of errors) console.error(` - ${error}`);
  process.exit(1);
}

console.log(`[OK] ${pageFiles.length} pages follow the unified table/select/date/file/footer rules.`);
console.log('[OK] Required semantic tokens and shared components are present.');
