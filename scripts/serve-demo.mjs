import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, sep, extname } from 'node:path'
import { parseArgs } from 'node:util'
const { values } = parseArgs({
  options: {
    host: { type: 'string', default: '0.0.0.0' },
    port: { type: 'string', default: process.env.PORT || '3000' },
    strictPort: { type: 'boolean' },
  },
})
const root = resolve('demo/dist')
const mime = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.mjs': 'text/javascript',
  '.js': 'text/javascript',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
  '.md': 'text/plain',
}
createServer(async (req, res) => {
  try {
    const path = resolve(
      root,
      '.' +
        decodeURIComponent(
          new URL(req.url, 'http://localhost').pathname.replace(
            /\/$/,
            '/index.html'
          )
        )
    )
    if (!path.startsWith(root + sep)) throw new Error('Not found')
    const bytes = await readFile(path)
    res.writeHead(200, {
      'Content-Type': mime[extname(path)] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    })
    res.end(bytes)
  } catch {
    res.writeHead(404)
    res.end('Not found')
  }
}).listen(Number(values.port), values.host, () =>
  console.log('SSIM demo listening')
)
