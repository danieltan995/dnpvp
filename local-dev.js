import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import server from './api/ws.js'
import { assets } from './assets.js'

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml'
}
server.on('request', async (req, res) => {
  if (res.writableEnded) return
  const name = req.url.split('?')[0].slice(1) || 'index.html'
  const source = assets.get(name)
  if (!source) return res.writeHead(404).end()
  try {
    const data = await readFile(new URL(source, import.meta.url))
    res.writeHead(200, { 'Content-Type': types[extname(name)] }).end(data)
  } catch (error) {
    console.error(`Failed to serve ${name}`, error)
    res.writeHead(500).end('Cannot load game resource')
  }
})
const port = Number(process.env.PORT || 3000)
server.listen(port, () => console.log(`Ashfall listening on http://localhost:${port}`))
