/**
 * Cross-Platform cPanel Static Packaging Script for Rohal Technologies E-Commerce
 * Produces standalone public_html archives ready for Apache/LiteSpeed shared hosting.
 * Executable via: npm run cpanel:build
 */

const fs = require('fs');
const path = require('path');
const archiverModule = require('archiver');

function createArchive(format, options) {
  if (typeof archiverModule === 'function') {
    return archiverModule(format, options);
  }
  if (format === 'zip') {
    return new archiverModule.ZipArchive(options);
  }
  if (format === 'tar') {
    return new archiverModule.TarArchive(options);
  }
  throw new Error(`Unsupported archive format: ${format}`);
}

const ROOT = __dirname;
const DIST_DIR = path.join(ROOT, 'dist');

if (!fs.existsSync(DIST_DIR) || !fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
  console.error('\x1b[31m[ERROR] dist/ folder or dist/index.html is missing!\x1b[0m');
  console.error('Please run \x1b[33mnpm run build\x1b[0m before running this packaging command.');
  process.exit(1);
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function archivePromise(format, options, outputPath, builderFn) {
  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(outputPath);
    const archive = createArchive(format, options);

    output.on('close', () => {
      const size = fs.statSync(outputPath).size;
      console.log(`\x1b[32m✔ Created ${path.basename(outputPath)} (${formatBytes(size)})\x1b[0m`);
      resolve(outputPath);
    });

    archive.on('warning', (err) => {
      if (err.code === 'ENOENT') {
        console.warn('Archiver warning:', err);
      } else {
        reject(err);
      }
    });

    archive.on('error', (err) => {
      reject(err);
    });

    archive.pipe(output);
    builderFn(archive);
    archive.finalize();
  });
}

function addStaticPublicHtmlFiles(archive) {
  // Recursively add all built Vite static files (index.html, assets/*, rohal-logo.jpg, etc.) at archive root
  archive.directory(DIST_DIR, false);

  if (fs.existsSync(path.join(ROOT, '.htaccess.example'))) {
    archive.file(path.join(ROOT, '.htaccess.example'), { name: '.htaccess' });
  }

  if (fs.existsSync(path.join(ROOT, 'CPANEL_INSTALLATION_GUIDE.md'))) {
    archive.file(path.join(ROOT, 'CPANEL_INSTALLATION_GUIDE.md'), {
      name: 'README_CPANEL_INSTALL.md',
    });
  }
}

async function buildStaticCpanelPackages() {
  console.log('\n======================================================');
  console.log('📦 Rohal Technologies - cPanel public_html Packager');
  console.log('======================================================\n');

  const publicHtmlZipPath = path.join(ROOT, 'cpanel_public_html.zip');
  console.log('⏳ Generating cpanel_public_html.zip...');
  await archivePromise('zip', { zlib: { level: 9 } }, publicHtmlZipPath, (archive) => {
    addStaticPublicHtmlFiles(archive);
  });

  const publicHtmlTarPath = path.join(ROOT, 'cpanel_public_html.tar.gz');
  console.log('⏳ Generating cpanel_public_html.tar.gz...');
  await archivePromise(
    'tar',
    { gzip: true, gzipOptions: { level: 9 } },
    publicHtmlTarPath,
    (archive) => {
      addStaticPublicHtmlFiles(archive);
    }
  );

  const laravelDir = path.join(ROOT, 'laravel-backend');
  if (fs.existsSync(laravelDir)) {
    const laravelZipPath = path.join(ROOT, 'laravel_adminlte_backend.zip');
    console.log('⏳ Generating laravel_adminlte_backend.zip...');
    await archivePromise('zip', { zlib: { level: 9 } }, laravelZipPath, (archive) => {
      archive.directory(laravelDir, 'laravel-backend');
    });
  }

  console.log('\n✨ Standalone cPanel packages created successfully!');
  console.log('------------------------------------------------------');
  console.log('🌐 Upload & extract directly inside cPanel /public_html:');
  console.log('   • cpanel_public_html.zip');
  console.log('   • cpanel_public_html.tar.gz');
  console.log('   • laravel_adminlte_backend.zip (Laravel + AdminLTE v3 backend)');
  console.log('======================================================\n');
}

buildStaticCpanelPackages().catch((err) => {
  console.error('\x1b[31m[ERROR] Failed to package cPanel bundles:\x1b[0m', err);
  process.exit(1);
});
