import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function renderSvgToPng({ svgPath, outPath, size, background = 'transparent' }) {
  const svgContent = await fs.readFile(svgPath, 'utf8');
  const tmpHtml = path.join(root, `.tmp-icon-${size}-${path.basename(outPath)}.html`);
  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  html, body {
    margin: 0;
    padding: 0;
    width: ${size}px;
    height: ${size}px;
    overflow: hidden;
    background: ${background};
    display: grid;
    place-items: center;
  }
  svg {
    width: ${size}px;
    height: ${size}px;
    display: block;
  }
</style>
</head>
<body>${svgContent}</body>
</html>`;

  await fs.writeFile(tmpHtml, html, 'utf8');
  try {
    await execFileAsync(CHROME_PATH, [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      `--default-background-color=${background === 'transparent' ? '00000000' : '131921ff'}`,
      `--window-size=${size},${size}`,
      `--screenshot=${outPath}`,
      pathToFileURL(tmpHtml).href
    ]);
  } finally {
    await fs.rm(tmpHtml, { force: true });
  }
}

function buildIcoFromPngs(frames) {
  const headerSize = 6;
  const dirEntrySize = 16;
  const count = frames.length;
  let offset = headerSize + count * dirEntrySize;

  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0); // Reserved
  header.writeUInt16LE(1, 2); // Icon type
  header.writeUInt16LE(count, 4);

  const dirEntries = [];
  const payloads = [];

  for (const frame of frames) {
    const entry = Buffer.alloc(dirEntrySize);
    entry.writeUInt8(frame.size >= 256 ? 0 : frame.size, 0); // width
    entry.writeUInt8(frame.size >= 256 ? 0 : frame.size, 1); // height
    entry.writeUInt8(0, 2); // palette
    entry.writeUInt8(0, 3); // reserved
    entry.writeUInt16LE(1, 4); // color planes
    entry.writeUInt16LE(32, 6); // bpp
    entry.writeUInt32LE(frame.data.length, 8);
    entry.writeUInt32LE(offset, 12);

    offset += frame.data.length;
    dirEntries.push(entry);
    payloads.push(frame.data);
  }

  return Buffer.concat([header, ...dirEntries, ...payloads]);
}

async function main() {
  const logoSvg = path.join(root, 'assets', 'brand', 'osl-winter-logo.svg');
  const markSvg = path.join(root, 'assets', 'brand', 'osl-winter-mark.svg');
  const favSvg = path.join(root, 'favicon.svg');

  const jobs = [
    { svgPath: logoSvg, outPath: path.join(root, 'assets', 'brand', 'osl-winter-logo.png'), size: 512 },
    { svgPath: markSvg, outPath: path.join(root, 'assets', 'brand', 'osl-winter-mark.png'), size: 256 },
    { svgPath: favSvg, outPath: path.join(root, 'icon-512.png'), size: 512 },
    { svgPath: favSvg, outPath: path.join(root, 'favicon.png'), size: 192 },
    { svgPath: favSvg, outPath: path.join(root, 'apple-touch-icon.png'), size: 180, background: '#131921' },
    { svgPath: favSvg, outPath: path.join(root, 'favicon-48x48.png'), size: 48 },
    { svgPath: favSvg, outPath: path.join(root, 'favicon-32x32.png'), size: 32 },
    { svgPath: favSvg, outPath: path.join(root, 'favicon-16x16.png'), size: 16 }
  ];

  for (const job of jobs) {
    await renderSvgToPng(job);
    console.log(`Generated ${path.relative(root, job.outPath)} (${job.size}x${job.size})`);
  }

  const icoFrames = await Promise.all(
    [16, 32, 48].map(async (size) => ({
      size,
      data: await fs.readFile(path.join(root, `favicon-${size}x${size}.png`))
    }))
  );
  const icoBuffer = buildIcoFromPngs(icoFrames);
  await fs.writeFile(path.join(root, 'favicon.ico'), icoBuffer);
  console.log(`Generated favicon.ico (${icoBuffer.length} bytes, 16/32/48px)`);
}

main().catch((err) => {
  console.error('Icon generation failed:', err);
  process.exit(1);
});
