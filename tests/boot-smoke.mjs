// The menu as a visitor gets it, with the game's own clock running: slow connections, leftovers of an older version, missing files.
import assert from 'node:assert/strict'; import { chromium } from 'playwright'; import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname } from 'node:path'; import { serve } from '../scripts/serve.mjs';
const base = '/deadwick/', url = `http://127.0.0.1:8025${base}`, s = await serve(8025, base), b = await chromium.launch({ channel: process.env.DW_CHANNEL, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const open = async (prepare) => { const c = await b.newContext({ viewport: { width: 844, height: 475 } }), p = await c.newPage(); p.setDefaultTimeout(40000); await prepare?.(p); await p.goto(url, { waitUntil: 'commit' }); return p; };
const shot = async (p, name) => { if (process.env.DW_SHOTS) await p.screenshot({ path: `${process.env.DW_SHOTS}-${name}.tmp.png` }); };
// real clicks on the running game: every button does something
const works = async (p) => { await p.locator('#campaign-open').click(); await p.locator('#campaign-screen').waitFor({ state: 'visible' }); await p.getByRole('button', { name: 'Back', exact: true }).click(); await p.locator('#settings-open').click(); await p.locator('#settings-back').click(); assert.ok(await p.locator('#boot').isHidden()); assert.ok(await p.locator('#play').isVisible()); };
try {
  { const p = await open(); await works(p); await p.context().close(); }
  { // still loading: it says so, and shows no button that would do nothing
    let go; const gate = new Promise((ok) => { go = ok; }), p = await open((q) => q.route('**/humans-data.json', async (r) => { await gate; r.continue(); }));
    await p.locator('#boot').waitFor({ state: 'visible' }); await p.waitForTimeout(700); assert.ok(await p.locator('#campaign-open').isHidden()); assert.match(await p.locator('#boot').innerText(), /loading/i); await shot(p, 'loading'); go(); await works(p); await p.context().close(); }
  { // an old file in the browser's own cache next to new ones: it heals itself
    let old = true, asked = 0; const keep = createServer(async (q, r) => { const file = new URL(q.url, 'http://x').pathname.slice(1) || 'index.html', rules = file === 'js/rules.js'; if (rules) asked++;
      try { const body = rules && old ? 'export const HALF = 36;' : await readFile(new URL('../public/' + file, import.meta.url)); r.writeHead(200, { 'content-type': { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' }[extname(file)] ?? 'application/octet-stream', 'cache-control': 'max-age=600' }).end(body); } catch { r.writeHead(404).end(); } }).listen(8026);
    const p = await (await b.newContext({ viewport: { width: 844, height: 475 } })).newPage(), errors = []; p.setDefaultTimeout(40000); p.on('pageerror', (e) => errors.push(e.message));
    await p.goto('http://127.0.0.1:8026/js/rules.js'); old = false; await p.goto('http://127.0.0.1:8026/', { waitUntil: 'commit' }); await works(p);
    assert.equal(asked, 2); assert.match(errors.join(), /does not provide an export/); await p.context().close(); keep.closeAllConnections(); keep.close(); }
  { // broken for good: it says so instead of looking fine, and does not reload forever
    let tries = 0; const p = await open((q) => q.route('**/js/rules.js', (r) => { tries++; return r.fulfill({ contentType: 'text/javascript', body: 'export const HALF = 36;' }); }));
    await p.getByText('The game could not start').waitFor(); assert.ok(await p.locator('#boot-again').isVisible()); const n = tries; await p.waitForTimeout(1500); assert.equal(tries, n); await shot(p, 'broken'); await p.context().close(); }
  { const p = await open((q) => q.route('**/hair-afro01.webp*', (r) => r.abort())); await works(p); await p.context().close(); } // one picture less is no reason to stop
  console.log('Boot test passed');
} finally { await b.close(); s.closeAllConnections(); s.close(); }
