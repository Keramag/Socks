// From the repo root, with Node 22, git history, busybox, nginx and agent-browser:
// node tests/cache.mjs [--play]   (--play also runs the full desk flow)
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { cpSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const tmp = mkdtempSync(`${tmpdir()}/socks-`);
const www = `${tmp}/www`;
const portProbe = createServer().listen(0, '127.0.0.1');
await once(portProbe, 'listening');
const port = portProbe.address().port;
portProbe.close();
const origin = `http://127.0.0.1:${port}`;
const recovery = '/?desk=kos';
const assets = ['desk.webp', 'desk.css', 'desk.js', 'evening.webp', 'hall.webp', 'vance.webp', 'vance-dun.mp3'];
let server;
let session = `recovery-${process.pid}`;

function browser(...args) {
  return execFileSync('agent-browser', ['--session', session, ...args], {
    encoding: 'utf8', timeout: 25000,
  }).trim();
}
const evaluate = code => JSON.parse(browser('eval', code));
function navigate(path) {
  browser('open', 'about:blank');
  browser('open', origin + path);
  browser('wait', '--text', 'My niece Tara was watching TV');
}
async function serve(command, ...args) {
  server = spawn(command, args, { stdio: 'inherit', detached: true });
  for (let i = 0; i < 50; i++) {
    if (server.exitCode !== null) break;
    const response = await fetch(origin, { headers: { Connection: 'close' } }).catch(() => null);
    if (response?.ok) return;
    await sleep(50);
  }
  assert.fail(`${command} failed to serve ${origin}`);
}
async function stop() {
  // Close the BusyBox children holding Chrome's speculative connections too.
  if (server && server.exitCode === null) {
    process.kill(-server.pid, 'SIGTERM');
    await once(server, 'exit');
  }
  server = undefined;
}

function build() {
  execFileSync('busybox', ['sh', resolve('deploy/socks/version-assets.sh')], { cwd: www });
  // Force matching Last-Modified timestamps across different same-size releases.
  utimesSync(`${www}/index.html`, 1700000000, 1700000000);
}

function checkDesk() {
  browser('wait', '.desk');
  assert.match(evaluate('document.querySelector(".desk").ariaLabel'), /Kos K\. Rill/);
  const art = evaluate('document.querySelector("link[rel=preload]").href');
  for (const selector of ['.desk', '.suspects', '.lake']) {
    const pseudo = selector === '.lake' ? '::before' : '';
    assert.equal(evaluate(`getComputedStyle(document.querySelector("${selector}"), "${pseudo}").backgroundImage`),
      `url("${art}")`);
  }
  for (const id of ['board', 'laptop']) {
    browser('click', `[data-optional=${id}]`);
    assert.equal(evaluate('document.querySelector("dialog[open] article:not([hidden])").id'), id);
    browser('press', 'Escape');
  }
  assert.match(evaluate('document.querySelector("#progress").textContent'), /0 of 3/);

  // Check what Chrome actually loaded (including the nameplate baked into desk.webp).
  const resources = evaluate('performance.getEntriesByType("resource").map(r => r.name)');
  for (const name of assets) {
    const urls = resources.filter(url => url.endsWith('/' + name));
    assert.equal(urls.length, 1, `expected one request for ${name}`);
    assert.equal(urls[0], new URL(name, art).href);
    assert.match(urls[0], /\/assets-[a-f0-9]{64}\//);
    const expected = createHash('sha256').update(readFileSync(`${www}/${name}`)).digest('hex');
    const [actual, type] = evaluate(`(async () => {
      const response = await fetch(${JSON.stringify(urls[0])}, { cache: 'only-if-cached', mode: 'same-origin' });
      const hash = await crypto.subtle.digest('SHA-256', await response.arrayBuffer());
      return [Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join(''),
        response.headers.get('content-type')];
    })()`);
    assert.equal(actual, expected, name);
    if (name.endsWith('.mp3')) assert.equal(type, 'audio/mpeg');
  }
  return art;
}

try {
  // Use the real previous desk and its original mtime for heuristic freshness.
  const previous = execFileSync('git', ['archive', 'e485d04', 'public']);
  execFileSync('tar', ['-x', '-C', tmp], { input: previous });
  await serve('busybox', 'httpd', '-f', '-p', `127.0.0.1:${port}`, '-h', `${tmp}/public`);
  browser('open', 'about:blank');
  browser('set', 'viewport', '1440', '900');
  navigate('/');
  assert.equal(browser('get', 'count', '[data-optional]'), '0');
  navigate('/');
  assert.equal(evaluate('performance.getEntriesByType("navigation")[0].transferSize'), 0);
  await stop();

  cpSync('public', www, { recursive: true });
  build();
  const config = readFileSync('deploy/socks/default.conf', 'utf8')
    .replace('listen 8080', `listen 127.0.0.1:${port}`).replace('root /www', `root ${www}`);
  writeFileSync(`${tmp}/nginx.conf`, `
    daemon off;
    pid nginx.pid;
    events {}
    http {
      access_log off;
      client_body_temp_path body;
      proxy_temp_path proxy;
      fastcgi_temp_path fastcgi;
      uwsgi_temp_path uwsgi;
      scgi_temp_path scgi;
      types { text/html html; text/css css; application/javascript js; image/webp webp; audio/mpeg mp3; }
      ${config}
    }`);
  await serve('nginx', '-p', tmp, '-c', `${tmp}/nginx.conf`);
  for (const path of ['/', '/index.html', recovery]) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-cache');
  }
  navigate(recovery);
  const originalArt = checkDesk();
  console.log('Passed previous desk → recovery link');
  if (process.argv.includes('--play')) {
    execFileSync(process.execPath, ['tests/desk.mjs', origin + recovery], { stdio: 'inherit' });
  }

  // Independently prime the fixed canonical URL. Change only the CSS-referenced
  // artwork so a build that fingerprints just HTML, JS or CSS cannot pass.
  browser('close');
  session = `canonical-${process.pid}`;
  navigate('/');
  browser('wait', '.desk');
  assert.equal(evaluate('document.querySelector("link[rel=preload]").href'), originalArt);
  cpSync('public/index.html', `${www}/index.html`);
  cpSync('public/hall.webp', `${www}/desk.webp`);
  build();
  navigate('/');
  assert.notEqual(checkDesk(), originalArt);
  console.log('Passed canonical desk → changed artwork on normal navigation');
} finally {
  await stop();
  rmSync(tmp, { recursive: true, force: true });
  browser('close');
}
