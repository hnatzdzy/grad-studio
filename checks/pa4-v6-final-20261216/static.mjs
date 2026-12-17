// The marker's static server for V6: serves client/dist on http://localhost:4173 (the port of
// vite preview), falls back to index.html for client routes, and forwards /api to 127.0.0.1:3001.
import console from 'node:console';
import process from 'node:process';
import http from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { URL } from 'node:url';

const dist = process.argv[2];
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
};
http
  .createServer(async (req, res) => {
    if (req.url.startsWith('/api')) {
      const up = http.request(
        { host: '127.0.0.1', port: 3001, path: req.url, method: req.method, headers: req.headers },
        (r) => {
          res.writeHead(r.statusCode, r.headers);
          r.pipe(res);
        },
      );
      up.on('error', () => {
        res.writeHead(502);
        res.end('API not reachable');
      });
      req.pipe(up);
      return;
    }
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
    let file = join(dist, path);
    if (!file.startsWith(dist)) return res.writeHead(403).end();
    try {
      if (!(await stat(file)).isFile()) throw new Error();
    } catch {
      file = join(dist, 'index.html');
    }
    res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(res);
  })
  .listen(4173, '127.0.0.1', () => console.info('static http://localhost:4173'));
