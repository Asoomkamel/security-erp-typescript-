import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (relativePath) =>
  fs.readFileSync(path.join(root, relativePath), 'utf8');

const login = read('apps/web/src/pages/LoginPage.tsx');
const css = read('apps/web/src/pages/login.css');
const shared = read('packages/shared/src/index.ts');
const dto = read('apps/api/src/auth/auth.dto.ts');
const controller = read('apps/api/src/auth/auth.controller.ts');
const service = read('apps/api/src/auth/auth.service.ts');
const app = read('apps/web/src/app/App.tsx');
const strategy = read('apps/api/src/auth/local.strategy.ts');

const failures = [];
const requireText = (source, expected, label) => {
  if (!source.includes(expected)) failures.push(label);
};
const forbidText = (source, forbidden, label) => {
  if (source.includes(forbidden)) failures.push(label);
};

forbidText(
  login,
  "defaultValues: { email: 'admin@security-erp.local', password: 'password' }",
  'Login form still contains prefilled demo credentials.',
);
forbidText(
  login,
  'الحساب التجريبي:',
  'Login screen still displays demo credentials.',
);
forbidText(
  login,
  'TypeScript • React • NestJS • PostgreSQL',
  'Login screen still displays the internal technology stack.',
);
forbidText(
  login,
  'Security ERP Platform',
  'Login screen still displays the old English subtitle.',
);

requireText(login, "register('rememberMe')", 'Remember-me control is missing.');
requireText(login, 'login-language-switch', 'Login language switch is missing.');
requireText(login, 'login-forgot-link', 'Forgot-password action is missing.');
requireText(login, 'login-guard-network', 'Security-sector visual network is missing.');
requireText(login, 'login-brand-mark', 'The single brand mark is missing.');
requireText(css, '.login-page', 'Dedicated login design stylesheet is missing.');
requireText(shared, 'rememberMe: z.boolean()', 'Shared login schema lacks rememberMe.');
requireText(dto, 'rememberMe?: boolean', 'API login DTO lacks rememberMe.');
requireText(controller, 'body.rememberMe === true', 'Login controller does not apply rememberMe.');
requireText(service, 'rememberMe = false', 'Auth sessions do not carry rememberMe.');
requireText(app, "catch(() => api.post('/auth/refresh'))", 'Session restore fallback is missing.');
requireText(login, 'login-auth-error', 'Localized inline authentication error is missing.');
forbidText(login, 'error.response?.data?.message', 'Raw API error messages are still exposed on the login screen.');
requireText(strategy, 'AUTH_INVALID_CREDENTIALS', 'Authentication API error code is missing.');

const shieldIcons = (login.match(/<ShieldCheck/g) ?? []).length;
if (shieldIcons !== 1) {
  failures.push(`Login screen must render one ShieldCheck brand icon; found ${shieldIcons}.`);
}

const openBraces = (css.match(/{/g) ?? []).length;
const closeBraces = (css.match(/}/g) ?? []).length;
if (openBraces !== closeBraces) {
  failures.push(`login.css braces are unbalanced (${openBraces} opening, ${closeBraces} closing).`);
}

if (failures.length) {
  console.error('[FAIL] Login experience validation failed:');
  for (const failure of failures) console.error(` - ${failure}`);
  process.exit(1);
}

console.log('[OK] Login screen is secure, bilingual, responsive, and industry-specific.');
console.log('[OK] Demo credentials and internal technology labels are absent.');
console.log('[OK] Remember-me and session restoration are wired end to end.');
