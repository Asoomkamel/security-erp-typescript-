import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const required = [
  'apps/web/src/components/ui/ActionButton.tsx',
  'apps/web/src/components/ui/DocumentActions.tsx',
  'apps/web/src/hooks/useDocumentPdf.ts',
  'apps/api/src/documents/documents.controller.ts',
  'apps/api/src/documents/documents.service.ts',
];

for (const file of required) {
  if (!fs.existsSync(path.join(root, file))) throw new Error(`Missing required action file: ${file}`);
}

const documentActions = fs.readFileSync(path.join(root, required[1]), 'utf8');
for (const action of ['onPreview', 'onPrint', 'onDownload']) {
  if (!documentActions.includes(action)) throw new Error(`Document action is missing: ${action}`);
}

const hook = fs.readFileSync(path.join(root, required[2]), 'utf8');
for (const capability of ['/documents/pdf/direct', 'toast.loading', 'window.open']) {
  if (!hook.includes(capability)) throw new Error(`PDF action capability is missing: ${capability}`);
}

const controller = fs.readFileSync(path.join(root, required[3]), 'utf8');
if (!controller.includes("@Post('pdf/direct')")) throw new Error('Direct PDF fallback route is missing.');

console.log('[OK] Document preview, print, download and direct fallback actions are wired.');
