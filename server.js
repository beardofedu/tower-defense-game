import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';

const root = resolve(process.cwd());
const port = Number(process.env.PORT || 5173);
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
const server = http.createServer(async (req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400); res.end('Bad request'); return; }
  const file = resolve(root, `.${pathname === '/' ? '/index.html' : pathname}`);
  const relative = file.slice(root.length + 1);
  if (!file.startsWith(`${root}${sep}`) || relative.split(sep).some(part => part.startsWith('.')) || !['index.html', 'style.css'].includes(relative) && !['src', 'assets'].some(dir => relative.startsWith(`${dir}${sep}`))) {
    res.writeHead(404); res.end('Not found'); return;
  }
  try {
    const content = await readFile(file);
    const contentType = mime[extname(file)] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType.startsWith('text/') ? `${contentType}; charset=utf-8` : contentType, 'Cache-Control': 'no-cache' });
    res.end(content);
  } catch (error) {
    if (['ENOENT', 'EISDIR', 'ENOTDIR'].includes(error.code)) { res.writeHead(404); res.end('Not found'); }
    else { console.error(error); res.writeHead(500); res.end('Server error'); }
  }
});
server.on('error', error => { console.error(`Cannot start Emberwatch: ${error.message}`); process.exitCode = 1; });
server.listen(port, '127.0.0.1', () => console.log(`Emberwatch ready at http://127.0.0.1:${port}`));
