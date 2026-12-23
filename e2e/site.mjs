// Builds the site for the browser tests and serves it the way Firebase Hosting does (clean URLs).
//   node e2e/site.mjs <port> <api-url>
// The build signs anyone in without a password, so it is moved out of out/, where a deploy would look.
import { spawnSync } from 'node:child_process';
import { createReadStream, existsSync, renameSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';

const [port, apiUrl] = process.argv.slice(2);
const root = resolve(import.meta.dirname, '..');
const site = join(root, 'e2e', '.site');

if (!process.env.E2E_REUSE_BUILD || !existsSync(site)) {
  const env = { ...process.env, NEXT_PUBLIC_API_URL: apiUrl, NEXT_PUBLIC_AUTH_MODE: 'dev' };
  const build = spawnSync(process.execPath, [join(root, 'node_modules/next/dist/bin/next'), 'build'], { cwd: root, env, stdio: 'inherit' });
  if (build.status !== 0) process.exit(build.status ?? 1);
  rmSync(site, { recursive: true, force: true });
  renameSync(join(root, 'out'), site);
}

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.txt': 'text/plain', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};
const isFile = (p) => existsSync(p) && statSync(p).isFile();

createServer((req, res) => {
  const path = normalize(join(site, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (path !== site && !path.startsWith(site + sep)) return res.writeHead(403).end();
  const file = [path, `${path}.html`, join(path, 'index.html')].find(isFile);
  if (!file) {
    res.writeHead(404, { 'Content-Type': TYPES['.html'] });
    return createReadStream(join(site, '404.html')).pipe(res);
  }
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
}).listen(Number(port), '127.0.0.1');
