import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 5173;
const DIST_DIR = path.join(__dirname, 'dist');
const SERVE_ROOT = fs.existsSync(path.join(DIST_DIR, 'index.html')) ? DIST_DIR : __dirname;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const server = http.createServer((req, res) => {
  try {
    const rawUrl = (req.url || '/').split('?')[0];
    const defaultEntry = SERVE_ROOT === DIST_DIR ? '/index.html' : '/Word_Farm_25D.html';
    const decodedPath = decodeURIComponent(rawUrl === '/' ? defaultEntry : rawUrl);
    const safePath = path.normalize(path.join(SERVE_ROOT, decodedPath));

    if (!safePath.startsWith(SERVE_ROOT)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    fs.stat(safePath, (err, stats) => {
      if (err || !stats.isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('404 Not Found: ' + decodedPath);
        return;
      }

      const ext = path.extname(safePath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Cache-Control': 'no-cache'
      });
      fs.createReadStream(safePath).pipe(res);
    });
  } catch {
    res.writeHead(500);
    res.end('Server Error');
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Word Farm 2.5D React Portal running at http://localhost:${PORT}`);
});
