// npm run dev: shows the game on http://localhost:8010, with Claude writing the NPC dialogue. Nothing needs building.
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path'; import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../public', import.meta.url)), types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.json': 'application/json', '.webp': 'image/webp' };
/** base lets the test serve from a subfolder, the way GitHub Pages does. npc answers api/npc; without it the game uses its built-in replies. */
export const serve = (port, base = '/', npc = null) => new Promise((ok) => {
  const server = createServer(async (request, response) => {
    const path = decodeURIComponent(new URL(request.url, 'http://x').pathname);
    if (!path.startsWith(base)) return response.writeHead(404).end('Not found');
    const file = normalize(path.slice(base.length) || 'index.html');
    if (file.startsWith('..')) return response.writeHead(403).end();
    if (npc && file === normalize('api/npc')) return npc(request, response);
    if (!types[extname(file)]) return response.writeHead(404).end('Not found'); // as strict as the pickiest host: the game may only use everyday kinds of files
    try {
      let body = await readFile(join(root, file));
      if (npc && file === 'index.html') body = body.toString().replace('<html lang="en">', '<html lang="en" data-npc-ai>'); // tells the page that there is an AI to ask
      response.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' }).end(body);
    } catch { response.writeHead(404).end('Not found'); }
  }).listen(port, '127.0.0.1', () => ok(server));
});
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ai = process.env.NPC_AI === 'off' ? null : await import('./npc-ai.mjs');
  await serve(8010, '/', ai?.handle);
  console.log(`Playing at http://localhost:8010  (Ctrl+C to stop)\nNPC dialogue: ${ai ? `${ai.MODEL}, billed to your own API account. Set NPC_AI=off for the built-in replies` : 'built-in replies'}`);
}
