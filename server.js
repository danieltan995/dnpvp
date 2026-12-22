import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { randomBytes } from 'node:crypto'
import { WebSocketServer, WebSocket } from 'ws'
import { round, step, valid } from './combat.js'

const files = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/style.css', ['style.css', 'text/css']],
  ['/game.js', ['game.js', 'text/javascript']],
  ['/combat.js', ['combat.js', 'text/javascript']],
  ['/arena.js', ['arena.js', 'text/javascript']],
  ['/effects.js', ['effects.js', 'text/javascript']],
  ['/three.module.js', ['node_modules/three/build/three.module.js', 'text/javascript']],
  ['/three.core.js', ['node_modules/three/build/three.core.js', 'text/javascript']],
  ['/knight.svg', ['knight.svg', 'image/svg+xml']],
  ['/phaser.js', ['node_modules/phaser/dist/phaser.min.js', 'text/javascript']]
])
const server = createServer(async (req, res) => {
  const file = files.get(req.url.split('?')[0])
  if (!file) return res.writeHead(404).end()
  try {
    const data = await readFile(new URL(file[0], import.meta.url))
    res.writeHead(200, { 'Content-Type': file[1] }).end(data)
  } catch (error) {
    console.error(error)
    res.writeHead(500).end('Cannot load game resource')
  }
})
const sockets = new WebSocketServer({ server, maxPayload: 512 })
const rooms = new Map()
const send = (ws, data) => {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data))
}
function leave(ws) {
  const room = ws.room
  if (!room) return
  rooms.delete(room.code)
  for (const client of room.clients) {
    client.room = null
    send(client, { type: 'left', opponent: client !== ws })
  }
}
function prepare(room) {
  room.game = null
  for (const client of room.clients) {
    client.ready = false
    send(client, { type: 'prepare' })
  }
}
function start(room) {
  room.game = round(room.clients.map(c => c.slots))
  room.clients.forEach((client, index) => {
    client.input = { x: 0, y: 0, yaw: index * Math.PI }
    client.ready = false
    send(client, { type: 'start', index, game: room.game })
  })
}
sockets.on('connection', ws => {
  ws.alive = true
  ws.on('pong', () => { ws.alive = true })
  ws.on('close', () => leave(ws))
  ws.on('error', error => console.warn(error.message))
  ws.on('message', raw => {
    let msg
    try { msg = JSON.parse(raw) } catch { return ws.close(1007) }
    const room = ws.room
    if (msg?.type === 'leave') return leave(ws)
    if (!room && msg?.type === 'create') {
      let code
      do { code = randomBytes(4).toString('hex').toUpperCase() } while (rooms.has(code))
      ws.room = { code, clients: [ws] }
      rooms.set(code, ws.room)
      send(ws, { type: 'waiting', code })
    } else if (!room && msg?.type === 'join') {
      const target = rooms.get(msg.code)
      if (!target || target.clients.length !== 1)
        return send(ws, { type: 'error', message: 'Room not found or already full.' })
      ws.room = target
      target.clients.push(ws)
      prepare(target)
    } else if (room?.clients.length === 2 && !room.game && msg?.type === 'ready' && !ws.ready) {
      if (!valid(msg.slots)) return send(ws, { type: 'error', message: 'Select six different skills.' })
      ws.slots = msg.slots
      ws.ready = true
      if (room.clients.every(c => c.ready)) start(room)
    } else if (room?.game && msg?.type === 'input') {
      if (![msg.x, msg.y].every(n => [-1, 0, 1].includes(n))) return ws.close(1008)
      ws.input.x = msg.x
      ws.input.y = msg.y
      if (!Number.isFinite(msg.yaw)) return ws.close(1008)
      ws.input.yaw = msg.yaw
      if (msg.skill === 'slash' && ws.input.skill != null) return
      if (['jump', 'roll', 'slash', 'parry', 0, 1, 2, 3, 4, 5].includes(msg.skill)) ws.input.skill = msg.skill
    } else if (room?.game?.phase === 'over' && msg?.type === 'rematch') {
      ws.ready = true
      if (room.clients.every(c => c.ready)) prepare(room)
    }
  })
})
setInterval(() => {
  for (const ws of sockets.clients) {
    if (!ws.alive) ws.terminate()
    else { ws.alive = false; ws.ping() }
  }
}, 15000)
let last = performance.now()
setInterval(() => {
  const now = performance.now()
  const dt = Math.min(.06, (now - last) / 1000)
  last = now
  for (const { game, clients } of rooms.values()) {
    if (!game || game.phase === 'over') continue
    step(game, clients.map(c => c.input), dt)
    for (const client of clients) {
      client.input.skill = null
      if (client.bufferedAmount < 8192 || game.phase === 'over') send(client, { type: 'state', game })
    }
  }
}, 1000 / 40)
const port = Number(process.env.PORT || 3000)
server.listen(port, () => console.log(`Ashfall listening on http://localhost:${port}`))
