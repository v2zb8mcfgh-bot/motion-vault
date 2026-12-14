import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, 'dist');
const STORAGE_DIR = path.join(__dirname, 'storage');
const UPLOADS_DIR = path.join(STORAGE_DIR, 'uploads');
const VAULT_FILE = path.join(STORAGE_DIR, 'vault.json');
const PORT = Number(process.env.PORT || 5188);

const DEFAULT_VAULT = {
  customAssets: [],
  customCategories: [],
  favorites: [],
  hiddenPresetIds: [],
};

function ensureStorage() {
  if (!fs.existsSync(STORAGE_DIR)) fs.mkdirSync(STORAGE_DIR, { recursive: true });
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  if (!fs.existsSync(VAULT_FILE)) {
    fs.writeFileSync(VAULT_FILE, JSON.stringify(DEFAULT_VAULT, null, 2), 'utf-8');
  }
}

const MIME_MAP = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.ico': 'image/x-icon',
};

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    const MAX = 80 * 1024 * 1024;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    req.on('error', reject);
  });
}

ensureStorage();

async function handleRequest(req, res) {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath.startsWith('/uploads/') && req.method === 'GET') {
    const safeName = path.basename(decodeURIComponent(urlPath.replace('/uploads/', '')));
    const filePath = path.join(UPLOADS_DIR, safeName);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const ext = path.extname(safeName).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_MAP[ext] || 'application/octet-stream',
        'Cache-Control': 'public, max-age=31536000',
      });
      fs.createReadStream(filePath).pipe(res);
      return;
    }
    res.writeHead(404);
    res.end('Not found');
    return;
  }

  if (urlPath === '/api/vault' && req.method === 'GET') {
    ensureStorage();
    const raw = fs.readFileSync(VAULT_FILE, 'utf-8');
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(raw);
    return;
  }

  if (urlPath === '/api/vault/save' && req.method === 'POST') {
    try {
      ensureStorage();
      const body = await readBody(req);
      const parsed = JSON.parse(body);
      const safeData = {
        customAssets: Array.isArray(parsed.customAssets) ? parsed.customAssets : [],
        customCategories: Array.isArray(parsed.customCategories) ? parsed.customCategories : [],
        favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
        hiddenPresetIds: Array.isArray(parsed.hiddenPresetIds) ? parsed.hiddenPresetIds : [],
      };
      fs.writeFileSync(VAULT_FILE, JSON.stringify(safeData, null, 2), 'utf-8');
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true, savedAt: new Date().toISOString() }));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: String(err) }));
    }
    return;
  }

  if (urlPath === '/api/vault/upload-media' && req.method === 'POST') {
    try {
      ensureStorage();
      const body = await readBody(req);
      const { filename, dataUrl } = JSON.parse(body);
      const match = String(dataUrl).match(/^data:([^;]+);base64,(.+)$/);
      if (!match) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid dataUrl' }));
        return;
      }
      const buffer = Buffer.from(match[2], 'base64');
      const ext = path.extname(filename) || '.bin';
      const base = path
        .basename(filename, ext)
        .replace(/[^a-zA-Z0-9_\u4e00-\u9fa5-]/g, '_')
        .slice(0, 48);
      const finalName = `${Date.now()}-${base || 'asset'}${ext}`;
      fs.writeFileSync(path.join(UPLOADS_DIR, finalName), buffer);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true, url: `/uploads/${encodeURIComponent(finalName)}` }));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: String(err) }));
    }
    return;
  }

  let targetFile = path.join(DIST_DIR, urlPath === '/' ? 'index.html' : urlPath);
  if (!fs.existsSync(targetFile) || fs.statSync(targetFile).isDirectory()) {
    targetFile = path.join(DIST_DIR, 'index.html');
  }
  if (fs.existsSync(targetFile)) {
    const ext = path.extname(targetFile).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_MAP[ext] || 'application/octet-stream' });
    fs.createReadStream(targetFile).pipe(res);
    return;
  }

  res.writeHead(404);
  res.end('Build dist/ not found.');
}

// Primary Dual-Stack Server (IPv4 + IPv6 on port 5188)
const mainServer = http.createServer(handleRequest);
mainServer.listen({ port: PORT, host: '::', ipv6Only: false }, () => {
  console.log(`\n  MotionVault server running!`);
  console.log(`  -> http://localhost:${PORT}/`);
  console.log(`  -> http://127.0.0.1:${PORT}/\n`);
});

// Optional Secondary Alias on 127.0.0.1:5173 (in case an old tab is open)
const aliasServer = http.createServer(handleRequest);
aliasServer.on('error', () => {
  // Ignore if 5173 is already in use
});
aliasServer.listen(5173, '127.0.0.1');
