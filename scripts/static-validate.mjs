import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { fileURLToPath } from 'node:url';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, '..');
const errors = [];
let sourceCount = 0;
let jsonCount = 0;
const sourceFiles = [];

function relative(filePath) {
  return path.relative(root, filePath).replaceAll('\\', '/');
}

function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (['node_modules', 'dist', '.git', 'coverage'].includes(entry.name)) {
      continue;
    }

    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath);
      continue;
    }

    if (entry.name.endsWith('.json')) {
      jsonCount += 1;
      try {
        const raw = fs.readFileSync(fullPath);
        if (raw.length >= 3 && raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf) {
          errors.push(`${relative(fullPath)}: UTF-8 BOM is not allowed in JSON files`);
        }
        JSON.parse(raw.toString('utf8').replace(/^\uFEFF/, ''));
      } catch (error) {
        errors.push(`${relative(fullPath)}: invalid JSON (${error.message})`);
      }
    }

    if (!/\.(ts|tsx)$/.test(entry.name) || entry.name.endsWith('.d.ts')) continue;

    sourceCount += 1;
    sourceFiles.push(fullPath);
    const source = fs.readFileSync(fullPath, 'utf8');
    const result = ts.transpileModule(source, {
      fileName: fullPath,
      reportDiagnostics: true,
      compilerOptions: {
        target: ts.ScriptTarget.ES2020,
        module: ts.ModuleKind.ESNext,
        jsx: ts.JsxEmit.ReactJSX,
        experimentalDecorators: true,
        emitDecoratorMetadata: true,
      },
    });

    for (const diagnostic of result.diagnostics ?? []) {
      if (diagnostic.category !== ts.DiagnosticCategory.Error) continue;
      errors.push(
        `${relative(fullPath)}: ${ts.flattenDiagnosticMessageText(
          diagnostic.messageText,
          ' ',
        )}`,
      );
    }

    const importPattern =
      /from\s+['"](\.[^'"]+)['"]|import\s+['"](\.[^'"]+)['"]/g;
    let match;
    while ((match = importPattern.exec(source))) {
      const relativeImport = match[1] ?? match[2];
      const importBase = path.resolve(path.dirname(fullPath), relativeImport);
      const candidates = [
        importBase,
        `${importBase}.ts`,
        `${importBase}.tsx`,
        `${importBase}.js`,
        `${importBase}.mjs`,
        path.join(importBase, 'index.ts'),
        path.join(importBase, 'index.tsx'),
        path.join(importBase, 'index.js'),
      ];
      if (!candidates.some((candidate) => fs.existsSync(candidate))) {
        errors.push(`${relative(fullPath)}: unresolved import ${relativeImport}`);
      }
    }
  }
}

function readArabicTranslationMap() {
  const translationPath = path.join(
    root,
    'apps/web/src/i18n/legacy-translations.ts',
  );
  const source = fs.readFileSync(translationPath, 'utf8');
  const sourceFile = ts.createSourceFile(
    translationPath,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
  const translations = new Map();

  function visit(node) {
    if (
      ts.isVariableDeclaration(node) &&
      node.name.getText(sourceFile) === 'arabicToEnglish' &&
      node.initializer
    ) {
      let initializer = node.initializer;
      if (ts.isAsExpression(initializer)) initializer = initializer.expression;
      if (ts.isObjectLiteralExpression(initializer)) {
        for (const property of initializer.properties) {
          if (!ts.isPropertyAssignment(property)) continue;
          if (!ts.isStringLiteral(property.name)) continue;
          if (
            !ts.isStringLiteral(property.initializer) &&
            !ts.isNoSubstitutionTemplateLiteral(property.initializer)
          ) {
            continue;
          }
          translations.set(property.name.text, property.initializer.text);
        }
      }
    }
    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return translations;
}

function validateEnglishCoverage() {
  const translations = readArabicTranslationMap();
  const orderedEntries = [...translations.entries()].sort(
    ([left], [right]) => right.length - left.length,
  );
  let checked = 0;

  const translate = (value) => {
    const exact = translations.get(value.trim());
    if (exact) return exact;
    let translated = value;
    for (const [arabic, english] of orderedEntries) {
      translated = translated.split(arabic).join(english);
    }
    return translated;
  };

  for (const fullPath of sourceFiles) {
    if (!relative(fullPath).startsWith('apps/web/src/')) continue;
    if (fullPath.endsWith('legacy-translations.ts')) continue;

    const source = fs.readFileSync(fullPath, 'utf8');
    const sourceFile = ts.createSourceFile(
      fullPath,
      source,
      ts.ScriptTarget.Latest,
      true,
      fullPath.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    );

    function visit(node) {
      let text = null;
      if (
        ts.isStringLiteral(node) ||
        ts.isNoSubstitutionTemplateLiteral(node) ||
        ts.isJsxText(node)
      ) {
        text = node.text;
      }

      if (text && /[\u0600-\u06ff]/u.test(text)) {
        checked += 1;
        const translated = translate(text);
        if (/[\u0600-\u06ff]/u.test(translated)) {
          const line = sourceFile.getLineAndCharacterOfPosition(
            node.getStart(sourceFile),
          ).line + 1;
          errors.push(
            `${relative(fullPath)}:${line}: missing complete English translation for ${JSON.stringify(text)}`,
          );
        }
      }

      ts.forEachChild(node, visit);
    }

    visit(sourceFile);
  }

  return { translationCount: translations.size, checked };
}

function validateNavigationRoutes() {
  const sidebarPath = path.join(
    root,
    'apps/web/src/components/layout/Sidebar.tsx',
  );
  const appPath = path.join(root, 'apps/web/src/app/App.tsx');
  const sidebar = fs.readFileSync(sidebarPath, 'utf8');
  const app = fs.readFileSync(appPath, 'utf8');
  const navigationPaths = new Set(
    [...sidebar.matchAll(/\{\s*to:\s*'([^']+)'/g)].map((match) => match[1]),
  );
  const routePaths = new Set(['/']);
  for (const match of app.matchAll(/<Route\s+path="([^"]+)"/g)) {
    routePaths.add(`/${match[1].replace(/^\//, '')}`);
  }

  for (const navigationPath of navigationPaths) {
    if (!routePaths.has(navigationPath)) {
      errors.push(`Sidebar path has no matching React route: ${navigationPath}`);
    }
  }

  return navigationPaths.size;
}

walk(root);
const languageCoverage = validateEnglishCoverage();
const navigationCount = validateNavigationRoutes();

const requiredFiles = [
  'apps/web/src/i18n/LegacyTranslationBridge.tsx',
  'apps/web/src/i18n/legacy-translations.ts',
  'apps/web/src/components/layout/Sidebar.tsx',
  'apps/web/src/components/layout/AdminLayout.tsx',
  'apps/web/src/components/layout/MobileBottomNav.tsx',
  'apps/api/src/root.controller.ts',
  'scripts/verify-dependencies.mjs',
];

for (const requiredFile of requiredFiles) {
  if (!fs.existsSync(path.join(root, requiredFile))) {
    errors.push(`Missing required file: ${requiredFile}`);
  }
}

const css = fs.readFileSync(path.join(root, 'apps/web/src/index.css'), 'utf8');
for (const requiredRule of [
  'margin-inline-start: var(--sidebar-width)',
  '.mobile-bottom-nav',
  'padding-bottom: 6rem',
  "[dir='rtl'] .app-sidebar",
]) {
  if (!css.includes(requiredRule)) {
    errors.push(`Responsive RTL layout rule is missing: ${requiredRule}`);
  }
}

if (errors.length) {
  console.error(`Static validation failed with ${errors.length} error(s):`);
  for (const error of errors) console.error(` - ${error}`);
  process.exit(1);
}

console.log(`[OK] ${sourceCount} TypeScript/TSX files parsed.`);
console.log(`[OK] ${jsonCount} JSON files parsed without BOM.`);
console.log('[OK] Relative imports resolve.');
console.log(
  `[OK] ${languageCoverage.checked} Arabic UI literals have complete English coverage (${languageCoverage.translationCount} translation entries).`,
);
console.log(`[OK] ${navigationCount} sidebar links have matching React routes.`);
console.log('[OK] Responsive RTL/LTR sidebar layout rules are present.');
console.log('[OK] Required bilingual/layout/API files are present.');
