import test from 'node:test'
import assert from 'node:assert/strict'
import { defaults, round, skills, step, valid } from './combat.js'

function duel() {
  const game = round()
  game.countdown = 0
  game.players[1].z = 4
  return game
}

function advance(game, ticks, first = {}, second = {}) {
  const inputs = [first,second].map((input,i) => ({x:0,y:0,yaw:i*Math.PI,...input}))
  for (let i=0;i<ticks;i++) {
    step(game,inputs,.025)
    for (const input of inputs) input.skill = undefined
  }
}

test('only six distinct known skills can be equipped', () => {
  assert.ok(valid(defaults))
  assert.ok(!valid(defaults.slice(1)))
  assert.ok(!valid([...defaults.slice(1),'guard']))
  assert.ok(!valid([...defaults.slice(1),'slash']))
})

test('all active Swordsman skills and both ultimates are available in loadouts', () => {
  const names = [
    'Triple Slash', 'Forward Thrust', 'Hacking Stance', 'Moonlight Splitter',
    'Eclipse', 'Parry Stance', 'Cyclone Slash', 'Courageous Shout',
    'Crescent Cleave', 'Frenzied Charge', 'Luring Slice', 'Halfmoon Slash',
    'Infinity Edge', 'Blade Storm'
  ]
  const entries = Object.entries(skills)
  assert.deepEqual(names.filter(name => entries.some(([,skill]) => skill.name === name)), names)
  assert.deepEqual(entries.filter(([,skill]) => skill.ultimate).map(([,skill]) => skill.name).sort(),
    ['Blade Storm', 'Infinity Edge'])
  for (const [id] of entries) {
    const loadout = [id, ...defaults.filter(slot => slot !== id)].slice(0, 6)
    assert.ok(valid(loadout), `${id} should be equipable`)
  }
})

test('Halfmoon Slash covers its forward arc and Luring Slice pulls its target closer', () => {
  const halfmoon = duel()
  halfmoon.players[0].slots = ['halfmoon', ...defaults.slice(1)]
  halfmoon.players[1].z = 2
  advance(halfmoon, 20, {skill:0})
  assert.equal(halfmoon.players[1].hp, 95)

  const luring = duel()
  luring.players[0].slots = ['luring', ...defaults.slice(1)]
  luring.players[1].z = 0
  advance(luring, 20, {skill:0})
  assert.ok(luring.players[1].z > 0)
  assert.equal(luring.players[1].hp, 97)
})

test('Courageous Shout empowers the next attack', () => {
  const game = duel()
  game.players[0].slots = ['shout', ...defaults.slice(1)]
  advance(game, 1, {skill:0})
  assert.equal(game.players[0].damageBuff, 6)
  advance(game, 19)
  advance(game, 8, {skill:'slash'})
  assert.equal(game.players[1].hp, 100 - 7 / 8 * 1.25)
})

test('Blade Storm fires a ranged volley and launches with its final blast', () => {
  const game = duel()
  game.players[0].slots = ['storm', ...defaults.slice(1)]
  advance(game, 40, {skill:0})
  assert.ok(game.players[1].hits > 0)
  assert.ok(game.players[1].y > 0)
})

test('Infinity Edge chains multiple hits while rushing forward', () => {
  const game = duel()
  game.players[0].slots = ['infinity', ...defaults.slice(1)]
  game.players[1].z = 0
  advance(game, 45, {skill:0})
  assert.ok(game.players[1].hits >= 3)
  assert.ok(game.players[0].z < 6)
})

test('custom slot fires a ranged wave once and respects cooldown', () => {
  const game = round([['wave',...defaults.filter(id => id !== 'wave')],defaults])
  game.countdown = 0
  advance(game,30,{skill:0})
  advance(game,30,{skill:0})
  assert.equal(game.players[1].hp,97)
})

function cycloneDuel() {
  const game = duel()
  game.players[0].slots = ['cyclone',...defaults.slice(1)]
  return game
}

test('Cyclone Slash keeps its cast heading and can coexist with Moon Arc', () => {
  const game = cycloneDuel()
  game.players[1].x = 6
  advance(game,21,{skill:0})
  advance(game,6,{skill:4,yaw:Math.PI/2})
  const [wind,moon] = game.waves
  assert.equal(wind.id,'cyclone')
  assert.equal(wind.x,0)
  assert.ok(wind.z < 1)
  assert.equal(moon.id,'wave')
  assert.ok(moon.x > 0)
  advance(game,50)
  assert.equal(game.waves.length,0)
  assert.equal(game.players[1].hp,100)
})

test('Cyclone launches once and a follow-up extends the falling combo', () => {
  const game = cycloneDuel()
  const [caster,rival] = game.players
  advance(game,31,{skill:0})
  assert.equal(rival.hits,1)
  assert.ok(rival.y > 2 && rival.vy < 0)
  assert.equal(game.waves.length,0)
  advance(game,6,{skill:'slash'})
  assert.equal(caster.streak,2)
  assert.ok(rival.vy > 0)
  assert.equal(rival.juggles,1)
  advance(game,50)
  assert.equal(rival.y,0)
  assert.equal(caster.streak,0)
})

test('a directional dodge escapes Cyclone midair and allows a counterattack', () => {
  const game = cycloneDuel()
  const [caster,rival] = game.players
  advance(game,20,{skill:0})
  assert.ok(rival.cycloneTime && rival.stun && rival.y>0)
  advance(game,18,{skill:'slash'},{skill:'roll',x:1})
  assert.equal(rival.hits,1)
  assert.equal(caster.streak,0)
  assert.equal(rival.cycloneTime,0)
  assert.equal(rival.y,0)
  assert.ok(rival.x < -4)
  advance(game,6,{}, {skill:4,yaw:Math.atan2(caster.x-rival.x,rival.z-caster.z)})
  advance(game,12)
  assert.equal(caster.hp,97)
})

test('ground stun can be dodged but a dodge on cooldown cannot break a combo', () => {
  for (const ready of [true,false]) {
    const game = duel()
    const rival = game.players[1]
    if (!ready) rival.cooldown.roll = 1
    advance(game,6,{skill:0})
    assert.ok(rival.stun)
    advance(game,15,{}, {skill:'roll',x:1})
    assert.equal(rival.hits,ready ? 1 : 3)
  }
})

test('forward follows camera yaw; attacks facing away miss', () => {
  const game = duel()
  advance(game,16,{skill:'slash',yaw:Math.PI})
  assert.equal(game.players[1].hp,100)
  advance(game,20,{y:-1,yaw:Math.PI/2})
  assert.ok(game.players[0].x > 3)
})

test('simultaneous attacks cannot turn a missed back-facing slash into a hit', () => {
  for (const yaw of [0,Math.PI]) {
    const game = duel()
    advance(game,8,{skill:'slash',yaw},{skill:'slash',yaw})
    assert.deepEqual(game.players.map(p=>p.hp),yaw ? [99.125,100] : [100,99.125])
  }
})

test('a head-on trade interrupts both streaks equally', () => {
  const game = duel()
  advance(game,8,{skill:'slash'},{skill:'slash'})
  assert.deepEqual(game.players.map(p=>[p.hp,p.streak]),[[99.125,0],[99.125,0]])
})

test('Flash Drive stops in front of a Cyclone launch and connects the follow-up skills', () => {
  for (const distance of [2,4,5,7,8]) {
    const game = round([['cyclone','charge','flurry','cleave','guard','wave'],defaults])
    game.countdown = 0
    const [caster,rival] = game.players
    rival.z = caster.z-distance
    let next = 0
    for (let tick=0;tick<120;tick++) {
      advance(game,1,!caster.action && next<4 ? {skill:next++} : {})
      assert.ok(caster.z>rival.z, `passed through target at distance ${distance}`)
    }
    assert.equal(rival.hp,82.75)
    assert.equal(caster.streak,6)
  }
})

test('roll avoids a slash and moves sideways', () => {
  const game = duel()
  advance(game,15,{skill:'slash'},{skill:'roll',x:1})
  assert.equal(game.players[1].hp,100)
  assert.ok(game.players[1].x < -4)
})

test('strafe and diagonal animation direction follow camera-relative movement', () => {
  const game = duel()
  const p = game.players[0]
  advance(game,4,{x:-1,yaw:Math.PI/2})
  assert.equal(p.strafe,-1)
  assert.ok(p.z < 6)
  advance(game,1,{x:1,y:-1})
  assert.ok(p.forward > 0 && p.strafe > 0)
  assert.ok(Math.abs(Math.hypot(p.forward,p.strafe)-1)<1e-6)
  advance(game,1)
  assert.equal(Math.hypot(p.forward,p.strafe),0)
})

test('jump allows air steering, rejects double jump and lands before a dodge', () => {
  const game = duel()
  const p = game.players[0]
  advance(game,15,{skill:'jump',x:1})
  assert.ok(p.jumping && p.y>1.6 && p.x>2)
  const x=p.x
  advance(game,8,{skill:'jump',x:-1})
  assert.ok(p.vy<0 && p.x<x)
  advance(game,16)
  assert.equal(p.y,0)
  assert.equal(p.jumping,false)
  advance(game,1,{skill:'roll',x:-1})
  assert.equal(p.action,'roll')
})

test('a launcher does not give its target jump steering', () => {
  const game = duel()
  advance(game,8,{skill:1})
  advance(game,10,{}, {skill:'jump',x:1})
  const target=game.players[1]
  assert.ok(target.y>0)
  assert.equal(target.jumping,false)
  assert.equal(target.strafe,0)
})

test('launcher allows airborne follow-up', () => {
  const game = duel()
  advance(game,18,{skill:1})
  advance(game,6,{skill:'slash'})
  assert.ok(game.players[1].y > 0)
  assert.equal(game.players[1].hp,96.125)
})

test('a guard counters a melee strike', () => {
  const game = duel()
  advance(game,8,{skill:5},{skill:'slash'})
  assert.deepEqual(game.players.map(p=>p.hp),[100,96.25])
})

test('basic parry blocks one melee hit without an equipped counter', () => {
  const game = duel()
  game.players[0].slots = [...defaults.slice(0,5),'storm']
  advance(game,6,{skill:'parry'},{skill:'slash'})
  assert.deepEqual(game.players.map(p=>p.hp),[100,100])
  assert.equal(game.players[0].action,'deflect')
  assert.equal(game.players[0].cooldown.guard,undefined)
})

test('automatic Riposte shares its cooldown but leaves basic parry available', () => {
  const game = duel()
  const [me,rival] = game.players
  advance(game,6,{skill:'parry'},{skill:'slash'})
  assert.equal(me.action,'counter')
  assert.equal(rival.hp,96.25)
  advance(game,60)
  advance(game,1,{skill:5})
  assert.equal(me.action,'')
  rival.z = me.z-2
  advance(game,6,{skill:'parry'},{skill:'slash'})
  assert.equal(me.action,'deflect')
  assert.deepEqual([me.hp,rival.hp],[100,96.25])
})

test('missing a parry does not consume Riposte, and late attacks land', () => {
  const game = duel()
  advance(game,14,{skill:'parry'})
  advance(game,6,{},{skill:'slash'})
  assert.equal(game.players[0].hp,99.125)
  assert.equal(game.players[0].cooldown.guard,undefined)
})

test('a ready skill interrupts slash windup before normal damage lands', () => {
  const game = duel()
  advance(game,2,{skill:'slash'})
  advance(game,1,{skill:0})
  assert.equal(game.players[0].action,'flurry')
  advance(game,30)
  assert.equal(game.players[1].hp,95.5)
})

test('a skill replaces a queued slash even under repeated clicks', () => {
  const game = duel()
  advance(game,8,{skill:'slash'})
  advance(game,1,{skill:'slash'})
  advance(game,1,{skill:1})
  const [caster,rival] = game.players
  assert.equal(caster.action,'rise')
  for (let i=0;i<12;i++) advance(game,1,{skill:'slash'})
  advance(game,12)
  assert.equal(caster.action,'')
  assert.equal(rival.hp,96.125)
})

test('a skill on cooldown does not cancel a normal attack', () => {
  const game = duel()
  game.players[0].cooldown.rise = 2
  advance(game,2,{skill:'slash'})
  advance(game,6,{skill:1})
  assert.equal(game.players[0].action,'slash')
  assert.equal(game.players[1].hp,99.125)
})

test('clicks during recovery queue the return cut and overhead finisher only once', () => {
  const game = duel()
  advance(game,9,{skill:'slash'})
  advance(game,13,{skill:'slash'})
  advance(game,25,{skill:'slash'})
  assert.equal(game.players[0].combo,3)
  assert.equal(game.players[1].hp,96.875)
  assert.equal(game.players[0].action,'')
})

test('duels keep the opening countdown and continue past 90 seconds until knockout', () => {
  const game = round()
  game.players[1].hp = 2
  advance(game,119,{skill:4})
  assert.equal(game.phase,'countdown')
  advance(game,4000)
  assert.equal(game.phase,'fight')
  advance(game,30,{skill:4})
  assert.equal(game.phase,'over')
  assert.equal(game.winner,0)
})

test('simultaneous knockouts are a draw', () => {
  const game = duel()
  for (const p of game.players) p.hp = .875
  advance(game,8,{skill:'slash'},{skill:'slash'})
  assert.equal(game.phase,'over')
  assert.equal(game.winner,-1)
})
