import { skills, defaults, valid, canEscape } from './combat.js'
import { createArena } from './arena.js'
import { skillIcon } from './effects.js'

const $ = selector => document.querySelector(selector)
let match, seat, socket, audio
const keys = new Set()
let arena, yaw, pitch, turning, edge = 0
const slots = [...defaults]
const hotbar = () => [...slots,'parry','jump','roll']
const shortcut = i => ['RMB','Space','Shift'][i-6] ?? i+1
const movementActions = { Space:'jump', ShiftLeft:'roll', ShiftRight:'roll' }
const actionNames = { parry:'Parry', jump:'Jump', roll:'Dodge' }
function prepare() {
  endBattle()
  panel(null)
  $('#controls').close()
  $('#slots').replaceChildren()
  slots.forEach((id, i) => {
    const label = document.createElement('label')
    const select = document.createElement('select')
    select.ariaLabel = `Skill ${i+1}`
    for (const [key, skill] of Object.entries(skills))
      select.add(new Option(`${skill.name}${skill.ultimate ? ' · ULTIMATE' : ''} · ${skill.cd}s`,key))
    select.value = id
    const info = document.createElement('small')
    info.textContent = skills[id].info
    select.onchange = () => {
      const other = slots.indexOf(select.value)
      if (other !== -1) slots[other] = id
      slots[i] = select.value
      prepare()
    }
    label.append(String(i+1),skillIcon(id),select,info)
    $('#slots').append(label)
  })
  $('#ready').disabled = false
  $('#ready').textContent = 'Ready'
  if (!$('#loadout').open) $('#loadout').showModal()
}
$('#loadout').oncancel = event => event.preventDefault()
$('#ready').onclick = () => {
  if (!valid(slots)) return
  $('#ready').disabled = true
  $('#ready').textContent = 'Waiting for rival…'
  for (const select of document.querySelectorAll('select')) select.disabled = true
  send('ready',{ slots })
}
function endBattle() {
  match = null
  document.exitPointerLock?.()
  $('#battle').hidden = $('#hud').hidden = true
  $('#loadout').close()
  document.body.classList.remove('playing')
  $('#leave').hidden = true
  keys.clear()
}
function tone(freq, duration = .15) {
  if ($('#sound').ariaPressed !== 'true' || !audio) return
  const osc = audio.createOscillator(), volume = audio.createGain()
  osc.type = 'triangle'
  osc.frequency.value = freq
  osc.frequency.exponentialRampToValueAtTime(freq * .35, audio.currentTime + duration)
  volume.gain.value = .24
  volume.gain.exponentialRampToValueAtTime(.001, audio.currentTime + duration)
  osc.connect(volume).connect(audio.destination)
  osc.start()
  osc.stop(audio.currentTime + duration)
}
document.addEventListener('click', () => {
  audio ??= new AudioContext()
  tone(650)
})
function panel(id, message = '') {
  for (const name of ['menu', 'entry', 'waiting', 'result']) $('#' + name).hidden = name !== id
  $('#notice').textContent = message
}
function lobby(message) {
  endBattle()
  panel('menu', message)
}
function send(type, data = {}) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type, ...data }))
}
function connect() {
  socket = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/ws`)
  socket.onopen = () => {
    $('#status').textContent = 'Server online'
    $('#status').classList.add('online')
    $('#create').disabled = $('#join').disabled = false
    $('#notice').textContent = ''
  }
  socket.onclose = () => {
    $('#status').textContent = 'Reconnecting'
    $('#status').classList.remove('online')
    $('#create').disabled = $('#join').disabled = true
    lobby('Server disconnected.')
    setTimeout(connect, 2000)
  }
  socket.onmessage = event => {
    const msg = JSON.parse(event.data)
    switch (msg.type) {
      case 'error': $('#notice').textContent = msg.message; break
      case 'waiting':
        $('#copy strong').textContent = msg.code
        panel('waiting')
        break
      case 'left': lobby(msg.opponent ? 'Opponent left the room.' : ''); break
      case 'prepare': prepare(); break
      case 'start':
        aimHintUntil = performance.now()+8000
        seat = msg.index
        match = msg.game
        keys.clear()
        panel(null)
        document.body.classList.add('playing')
        $('#leave').hidden = false
        $('#rematch').disabled = false
        $('#rematch').textContent = 'Rematch'
        $('#loadout').close()
        $('#battle').hidden = $('#hud').hidden = false
        yaw = seat * Math.PI
        pitch = .38
        arena.resize()
        $('#bar').replaceChildren(...hotbar().map((id,i) => {
          const cell = document.createElement('div')
          cell.append(document.createElement('b'),skillIcon(id),skills[id]?.name || actionNames[id])
          cell.firstChild.textContent = shortcut(i)
          return cell
        }))
        tone(800, .4)
        break
      case 'state':
        msg.game.players.forEach((p, i) => {
          const old = match.players[i]
          if (old.hits !== p.hits) {
            tone(145, .24)
          } else if (p.action && (p.action !== old.action || p.combo !== old.combo)) {
            if (p.action==='counter' || p.action==='deflect') tone(1350,.28)
            else tone(p.action==='slash' ? [0,510,640,310][p.combo] : 440)
          }
        })
        match = msg.game
        if (match.phase === 'over') {
          document.exitPointerLock?.()
          $('#result h2').textContent = match.winner < 0 ? 'Draw' : match.winner === seat ? 'Victory' : 'Defeat'
          panel('result')
        }
    }
  }
}
$('#create').onclick = () => send('create')
$('#join').onclick = () => { panel('entry'); $('#code').focus() }
$('#entry').onsubmit = event => {
  event.preventDefault()
  send('join', { code: $('#code').value.toUpperCase() })
}
$('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('#copy strong').textContent)
    $('#notice').textContent = 'Room code copied.'
  } catch {
    $('#notice').textContent = 'Clipboard unavailable. Enter the code manually.'
  }
}
$('#back').onclick = () => panel('menu')
$('#quit').onclick = $('#cancel').onclick = $('#exit').onclick = $('#leave').onclick = () => send('leave')
$('#rematch').onclick = event => {
  send('rematch')
  event.target.disabled = true
  event.target.textContent = 'Waiting for rival…'
}
$('#sound').onclick = event => {
  const btn = event.currentTarget
  btn.ariaPressed = String(btn.ariaPressed !== 'true')
}
$('#help').onclick = () => { resetKeys(); $('#controls').showModal() }
$('#close').onclick = () => $('#controls').close()
function input(skill) {
  turning = false
  send('input', { yaw, x: keys.has('KeyD') - keys.has('KeyA'), y: keys.has('KeyS') - keys.has('KeyW'), skill })
}
function resetKeys() {
  edge = 0
  keys.clear()
  if (match) input()
}
window.onblur = resetKeys
document.onpointerlockchange = () => {
  $('header').classList.toggle('locked', !!document.pointerLockElement)
  resetKeys()
}
let fallback = !$('#battle').requestPointerLock
let aimHintUntil = 0
document.onpointerlockerror = () => { fallback = true }
$('#battle').oncontextmenu = e => e.preventDefault()
$('#battle').onmousedown = e => {
  if (![0,2].includes(e.button) || !match || match.phase === 'over') return
  if (!document.pointerLockElement && !fallback)
    $('#battle').requestPointerLock()?.catch(() => { fallback = true })
  input(e.button===2 ? 'parry' : 'slash')
}
document.onmousemove = e => {
  if (!match || (!document.pointerLockElement && !fallback) || $('#controls').open) return
  if (fallback) edge = e.clientX < 30 ? -1 : e.clientX > innerWidth-30 ? 1 : 0
  yaw += e.movementX * .003
  pitch = Math.max(.04, Math.min(1.12,pitch+e.movementY*.003))
  turning = true
}
window.onkeydown = window.onkeyup = e => {
  if (!match || match.phase === 'over' || $('#controls').open) return
  const skill = movementActions[e.code] ?? (/^Digit[1-6]$/.test(e.code) ? Number(e.code.at(-1))-1 : undefined)
  if (skill === undefined && !['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) return
  e.preventDefault()
  if (e.repeat) return
  const down = e.type === 'keydown'
  if (down) keys.add(e.code)
  else keys.delete(e.code)
  input(down ? skill : undefined)
}
function drawBattle(t,delta) {
  if (edge) {
    yaw += edge * Math.min(delta,50) * .003
    turning = true
  }
  if (turning) input()
  arena.draw(match,seat,yaw,pitch,t)
  const me=match.players[seat]
  $('#combo').textContent=me.streak>=2 ? `${me.streak} HITS` : ''
  $('#escape').hidden=match.phase!=='fight' || !canEscape(me)
  ;[me,match.players[1-seat]].forEach((p,i) => {
    const cell = $('#health').children[i]
    cell.style.setProperty('--color',match.players.indexOf(p) ? '#157099' : '#ae362b')
    cell.style.setProperty('--hp',p.hp+'%')
    cell.textContent = `${i?'RIVAL':'YOU'} · ${Math.round(p.hp * 10) / 10} HP`
  })
  $('#prompt').textContent = match.phase==='countdown' ? `Duel starts in ${Math.ceil(match.countdown)}` :
    document.pointerLockElement ? '' : fallback ? (performance.now()<aimHintUntil?'Aim with mouse · turn at screen edges':'') : 'Click to capture mouse'
  hotbar().forEach((id,i) => {
    const cd=me.cooldown[id]
    const cell=$('#bar').children[i]
    cell.classList.toggle('cool',cd>0)
    cell.classList.toggle('casting',me.action===id || (id==='guard' && me.action==='counter') || (id==='jump' && me.jumping))
    cell.firstChild.textContent=cd>0?cd.toFixed(1):shortcut(i)
  })
}

function polygon(c, color, ...points) {
  c.fillStyle = color
  c.beginPath()
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
  c.closePath()
  c.fill()
}
function oval(c, color, x, y, w, h) {
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
  c.fillStyle = color
  c.fill()
}
function landscape(c) {
  let seed = 15
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const sky = c.createLinearGradient(0, 0, 0, 590)
  ;['#352452','#995277','#f78964','#ffcc80','#dc5863'].forEach((v,i) => sky.addColorStop(i/4,v))
  c.fillStyle = sky
  c.fillRect(0, 0, 1280, 720)
  const sun = 967
  const glow = c.createRadialGradient(sun, 265, 100, sun, 265, 470)
  glow.addColorStop(0,'#ffdf88')
  glow.addColorStop(1,'#ff7d3200')
  oval(c, glow, sun,265,470,470)
  oval(c,'#fff4be',sun,265,139,139)
  for (let i = 0; i < 68; i++) {
    const x = rand()*1500-150, y = rand()*360, w = rand()*310, h = rand()*36
    polygon(c, y < 185 ? '#71365c50' : '#ff955e75', x,y,x+w*.34,y-h*.43,x+w*.5,y-h,x+w*.72,y-h*.3,x+w*1.25,y-5,x+w*.6,y+2)
    polygon(c,'#ffcb9170',x,y,x+w*.65,y,x+w*.32,y+3)
  }
  for (let i = 0; i < 14; i++) {
    const x = 660+rand()*505, y = 82+rand()*184, w = 3+rand()*9
    polygon(c,'#69324a',x-w,y-3,x,y,x+w,y-5,x,y+3)
  }
  for (let layer = 0; layer < 4; layer++) {
    const color = ['#c5646c','#954961','#5c3455','#32213e'][layer]
    for (let x = -100; x < 1400; x += 44) {
      const y = 343+layer*70+rand()*82+Math.sin(x/73)*31
      polygon(c,color,x-176,y+161,x-50,y+53,x-23,y+41,x,y,x+37,y+54,x+74,y+71,x+205,y+200,x+205,900,x-176,900)
      polygon(c,'#ffb07140',x,y,x-23,y+41,x-50,y+53,x-110,y+118,x-37,y+61,x-28,y+60)
    }
    if (layer === 1) {
      for (const base of [160, 667, 1220]) {
        for (let k = -4; k <= 4; k++) {
          const x = base+k*19, w = 9+rand()*8, y = 310+Math.abs(k)*29+rand()*45
          const top = y-32-rand()*61
          polygon(c,'#70334f',x-w,y,x-w-4,y,x,top,x+w+5,y,x+w,y,x+w,560,x-w,560)
          polygon(c,'#bd5c5a',x+w-6,y,x+w,y,x+w,455,x+w-6,444)
          polygon(c,'#72324c',x,top+12,x,top-19,x+27,top-14,x+1,top-9)
          for (let j=0;j<4;j++) {
            c.fillStyle='#ffbc73'
            c.fillRect(x-4,y+12+j*21,3,7)
          }
        }
        for (let j=0;j<40;j++) {
          const x = base-130+rand()*260, y = 430+Math.abs(base-x)*.42+rand()*40
          polygon(c,'#65304c',x,y,x+25,y-20,x+40,580,x-22,580)
        }
      }
    }
  }
  polygon(c,'#171428',0,710,555,678,710,619,808,602,979,588,1090,599,1170,585,1280,612,1280,720,0,720)
  for (let i=0;i<115;i++) {
    const x=560+rand()*770, y=605+Math.max(0,790-x)*.4+rand()*108, w=20+rand()*105
    polygon(c,'#231b32',x,y,x+w*.38,y-14,x+w,y-8,x+w*.61,y+31,x-11,y+38)
    polygon(c,y<633?'#b7554b':'#493047',x,y,x+w*.38,y-14,x+w,y-8,x+w*.32,y-5)
  }
  for (let i=0;i<440;i++) {
    const x=rand()*1280,y=635+rand()*100, h=rand()*42
    polygon(c,'#110f23',x,y,x+rand()*37-25,y-h,x+5,y)
  }
}

class Arena extends Phaser.Scene {
  preload() {
    this.load.svg('knight','/knight.svg',{ width:1200,height:1000 })
  }
  create() {
    const tex = this.textures.createCanvas('vista',1280,720)
    landscape(tex.getContext())
    this.add.image(640,360,'vista')
    this.hero = this.add.image(905,634,'knight').setOrigin(.5,.94).setScale(.56)
    this.fx = this.textures.createCanvas('fx',1280,720)
    this.add.image(640,360,'fx').setDepth(1000)
    if (!$('#battle').getContext('webgl2',{antialias:true})) {
      $('#status').textContent = 'WebGL 2 required'
      return
    }
    arena = createArena($('#battle'))
    connect()
  }
  update(t,delta) {
    if (match) return drawBattle(t,delta)
    const c = this.fx.getContext()
    c.clearRect(0,0,1280,720)
    this.hero.scaleY = .56 + .003*Math.sin(t/540)
    for (let i=1;i<=92;i++) {
      const x = (i*397+t*(.013+i%4*.008))%1280
      const y = 720-(i*283+t*(.02+i%6*.008))%700
      c.globalAlpha = .55+.45*Math.sin(i+t/360)
      polygon(c,'#ffb754',x,y,x+3,y+1,x+8,y-9)
    }
    c.globalAlpha = 1
  }
}
new Phaser.Game({ type: Phaser.CANVAS, parent:'world', width:1280, height:720, scene:Arena, banner:false })
