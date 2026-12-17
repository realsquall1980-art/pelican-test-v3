// 极简静态服务器（ES module 页面需要 http://，file:// 会被 CORS 挡）
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.wav': 'audio/wav', '.mp4': 'video/mp4',
  '.ttf': 'font/ttf', '.map': 'application/json',
};
export function serve(root, port = 0, opts = {}) {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    // 拦截钩子：并行子代理用它把自己的场景动态注入注册表，无需改动共享文件
    if (opts.intercept) {
      const body = opts.intercept(url, req.url);
      if (body != null) {
        res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' });
        res.end(body); return;
      }
    }
    let f = path.join(root, url === '/' ? 'index.html' : url);
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
      res.writeHead(404); res.end('404 ' + url); return;
    }
    res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((resolve) => {
    server.listen(port, '127.0.0.1', () => resolve({ server, port: server.address().port, url: (p) => `http://127.0.0.1:${server.address().port}${p}` }));
  });
}
