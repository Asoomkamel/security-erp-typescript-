import fs from 'node:fs';

const expected = {
  '@nestjs/common': '10.4.22',
  '@nestjs/core': '10.4.22',
  '@nestjs/platform-express': '10.4.22',
  '@nestjs/testing': '10.4.22',
  '@nestjs/bullmq': '10.2.3',
  '@nestjs/config': '3.2.3',
  '@nestjs/swagger': '7.4.2',
  '@nestjs/cli': '10.4.4',
  '@nestjs/schematics': '10.1.4',
  rxjs: '7.8.1',
  vite: '5.4.21',
  apexcharts: '3.54.1',
  'react-apexcharts': '1.4.1',
};

let failed = false;

for (const [name, version] of Object.entries(expected)) {
  const packagePath = new URL(
    `../node_modules/${name}/package.json`,
    import.meta.url,
  );

  if (!fs.existsSync(packagePath)) {
    console.error(`[ERROR] ${name} is not installed at the workspace root.`);
    failed = true;
    continue;
  }

  const installed = JSON.parse(fs.readFileSync(packagePath, 'utf8')).version;
  if (installed !== version) {
    console.error(
      `[ERROR] ${name}: expected ${version}, installed ${installed}.`,
    );
    failed = true;
  } else {
    console.log(`[OK] ${name}@${installed}`);
  }
}

const forbiddenNestedPackages = [
  'apps/api/node_modules/rxjs/package.json',
  'apps/api/node_modules/@nestjs/core/package.json',
  'apps/api/node_modules/@nestjs/common/package.json',
  'apps/web/node_modules/rxjs/package.json',
  'apps/web/node_modules/@nestjs/core/package.json',
  'apps/web/node_modules/@nestjs/common/package.json',
];

for (const relativePath of forbiddenNestedPackages) {
  const packagePath = new URL(`../${relativePath}`, import.meta.url);
  if (fs.existsSync(packagePath)) {
    console.error(`[ERROR] Conflicting nested package: ${relativePath}`);
    failed = true;
  }
}

if (failed) {
  console.error(
    'Dependency verification failed. Delete node_modules and package-lock.json, then run INSTALL_WINDOWS.ps1.',
  );
  process.exit(1);
}

console.log('[OK] Dependency tree is consistent.');
