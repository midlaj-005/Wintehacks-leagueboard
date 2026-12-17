import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const distDir = path.join(projectRoot, 'dist');

const COPY_FILES = [
  'index.html',
  'site.webmanifest',
  'favicon.svg',
  'favicon.ico',
  'favicon.png',
  'icon-512.png',
  'favicon-48x48.png',
  'favicon-16x16.png',
  'favicon-32x32.png',
  'apple-touch-icon.png'
];

const COPY_DIRS = ['src', 'assets'];

async function copyDir(src, dest) {
  await fs.mkdir(dest, { recursive: true });
  const entries = await fs.readdir(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      await copyDir(srcPath, destPath);
    } else if (entry.isFile()) {
      await fs.copyFile(srcPath, destPath);
    }
  }
}

async function build() {
  await fs.rm(distDir, { recursive: true, force: true });
  await fs.mkdir(distDir, { recursive: true });

  for (const file of COPY_FILES) {
    const srcPath = path.join(projectRoot, file);
    try {
      await fs.copyFile(srcPath, path.join(distDir, file));
    } catch (err) {
      if (err?.code !== 'ENOENT') throw err;
    }
  }

  for (const dir of COPY_DIRS) {
    const srcPath = path.join(projectRoot, dir);
    await copyDir(srcPath, path.join(distDir, dir));
  }

  console.log(`Build complete: ${distDir}`);
}

build().catch((err) => {
  console.error('Build failed:', err);
  process.exit(1);
});
