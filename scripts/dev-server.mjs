// Tiny static server for ./site that disables caching, so edits show on a normal reload.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'

const root = new URL('../site/', import.meta.url).pathname
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.webm': 'video/webm' }

createServer(async (req, res) => {
  let path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname))
  if (path.endsWith('/')) path += 'index.html'
  try {
    const body = await readFile(join(root, path))
    const headers = { 'Content-Type': types[extname(path)] ?? 'application/octet-stream', 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes' }
    // Browsers (Safari especially) request video in byte ranges and won't play it without a 206 reply.
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '')
    const start = range ? Number(range[1]) : 0
    if (range && start < body.length) {
      const end = Math.min(range[2] ? Number(range[2]) : body.length - 1, body.length - 1)
      res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${body.length}` })
      return res.end(body.subarray(start, end + 1))
    }
    res.writeHead(200, headers)
    res.end(body)
  } catch {
    res.writeHead(404).end('Not found')
  }
}).listen(Number(process.env.PORT ?? 8080), () => console.log('http://localhost:' + (process.env.PORT ?? 8080)))
