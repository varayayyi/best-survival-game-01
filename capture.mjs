// Automated screenshot capture using Chrome Headless and local static server
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync, unlinkSync } from 'node:fs';
import { join, extname } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);

const here = fileURLToPath(new URL('.', import.meta.url));
const gameRoot = join(here, 'game');
const screenshotsDir = join(here, 'screenshots');
mkdirSync(screenshotsDir, { recursive: true });

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 8089;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg'
};

const server = createServer((req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  let pathname = decodeURIComponent(url.pathname);
  if (pathname.endsWith('/')) pathname += 'index.html';
  const filePath = join(gameRoot, pathname);

  if (existsSync(filePath) && statSync(filePath).isFile()) {
    const data = readFileSync(filePath);
    res.writeHead(200, {
      'content-type': MIME[extname(filePath).toLowerCase()] || 'application/octet-stream',
      'content-length': data.length
    });
    res.end(data);
  } else {
    res.writeHead(404).end('Not Found');
  }
});

server.listen(PORT, '127.0.0.1', async () => {
  console.log(`Server started on http://127.0.0.1:${PORT}`);

  const shots = [
    { name: '1-cover.jpg', query: '?shot=cover&seed=42' },
    { name: '2-crafting.jpg', query: '?shot=crafting&seed=42' },
    { name: '3-combat.jpg', query: '?shot=combat&seed=42' },
    { name: '4-base.jpg', query: '?shot=base&seed=42' }
  ];

  // Remove old starter screenshots if any
  for (const old of ['1-start.jpg', '2-play.jpg', '3-end.jpg']) {
    const oldPath = join(screenshotsDir, old);
    if (existsSync(oldPath)) unlinkSync(oldPath);
  }

  for (const shot of shots) {
    const outPath = join(screenshotsDir, shot.name);
    const targetUrl = `http://127.0.0.1:${PORT}/${shot.query}`;
    console.log(`Capturing ${shot.name}...`);

    await execFileAsync(CHROME_PATH, [
      '--headless=new',
      `--screenshot=${outPath}`,
      '--window-size=1280,800',
      '--hide-scrollbars',
      '--disable-gpu',
      '--no-sandbox',
      targetUrl
    ], { windowsHide: true });

    const stat = statSync(outPath);
    console.log(`Captured ${shot.name}: ${stat.size} bytes (${(stat.size / 1024).toFixed(1)} KiB)`);
  }

  server.close(() => {
    console.log('All screenshots captured successfully! Server stopped.');
  });
});
