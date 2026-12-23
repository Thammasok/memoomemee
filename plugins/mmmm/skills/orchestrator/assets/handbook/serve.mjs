// Serves the folder the handbook sits in (docs/) on http://127.0.0.1:<port>/ so a page can preview
// the development documents of this checkout: a page opened as file:// may not read other files.
//   node docs/handbook/serve.mjs        (PORT=4400 by default)
// Read-only, loopback only, nothing outside that folder is served.
import { createServer } from 'node:http'
import { createReadStream, statSync } from 'node:fs'
import { basename, dirname, extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = dirname(HERE)
const PORT = Number(process.env.PORT ?? 4400)
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
}

createServer((req, res) => {
  let file
  try { file = normalize(join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname))) } catch { res.writeHead(400).end(); return }
  if (file !== ROOT && !file.startsWith(ROOT + sep)) { res.writeHead(403).end(); return }
  try {
    if (statSync(file).isDirectory()) file = join(file, 'index.html')
    const type = TYPES[extname(file).toLowerCase()]
    if (!type || !statSync(file).isFile()) throw new Error('not served')
    res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' })
    createReadStream(file).pipe(res)
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('not found')
  }
}).listen(PORT, '127.0.0.1', () => console.log(`handbook: http://127.0.0.1:${PORT}/${basename(HERE)}/  (Ctrl+C to stop)`))
