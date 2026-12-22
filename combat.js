export const skills = {
  flurry: { name: 'Triple Slash', info: 'Three quick advancing cuts', cd: 5, duration: .66, damage: 6, range: 3.1, hits: 3, speed: 3 },
  rise: { name: 'Skybreaker', info: 'Launch into an aerial combo', cd: 6, duration: .4, damage: 12, range: 3, lift: 9 },
  charge: { name: 'Frenzied Charge', info: 'Rush forward and strike through your rival', cd: 7, duration: .45, damage: 16, range: 2.8, speed: 18, delay: .29 },
  spin: { name: 'Eclipse', info: 'Knock back nearby enemies', cd: 8, duration: .55, damage: 13, range: 4, radial: true, push: 18 },
  wave: { name: 'Moonlight Splitter', info: 'Launch a crescent wave of sword energy', cd: 5, duration: .42, damage: 12, range: 20, projectile: 23 },
  guard: { name: 'Parry Stance', info: 'Brace to parry and counter one melee strike', cd: 8, duration: .7 },
  storm: { name: 'Blade Storm', info: 'Fire five blasts; the final blast launches your rival', cd: 28, duration: 1.1, damage: 12, range: 18, projectile: 20, hits: 5, lift: 8, push: 0, ultimate: true },
  cleave: { name: 'Sundering Edge', info: 'Heavy delayed knockback', cd: 9, duration: .8, damage: 25, range: 4.5, delay: .51, push: 22 },
  cyclone: { name: 'Cyclone Slash', info: 'Send a tornado straight ahead to launch your rival', cd: 10, duration: .48, delay: .16, damage: 10, range: 18, projectile: 12, lift: 10.5, push: 0 },
  thrust: { name: 'Forward Thrust', info: 'Feint back, then lunge with a piercing strike', cd: 8, duration: .52, delay: .17, damage: 14, range: 4.5, speed: 8, push: 4 },
  hacking: { name: 'Hacking Stance', info: 'Commit to a rapid multi-cut sword combo', cd: 14, duration: 1.05, delay: .08, damage: 5, range: 3.6, hits: 5, speed: 1.5 },
  shout: { name: 'Courageous Shout', info: 'Rally to empower your attacks for 6 seconds', cd: 20, duration: .45, buff: 6 },
  crescent: { name: 'Crescent Cleave', info: 'Send three sword waves fanning forward', cd: 16, duration: .68, delay: .2, damage: 6, range: 18, projectile: 18, shots: 3, spread: .14 },
  luring: { name: 'Luring Slice', info: 'Slash and pull your rival toward you', cd: 12, duration: .55, delay: .16, damage: 12, range: 6, pull: 10 },
  halfmoon: { name: 'Halfmoon Slash', info: 'Sweep a broad 180-degree arc in front', cd: 14, duration: .78, delay: .34, damage: 20, range: 5.8, push: 12, arc: true },
  infinity: { name: 'Infinity Edge', info: 'Rush through a relentless five-hit sword combo', cd: 28, duration: 1.35, delay: .12, damage: 18, range: 4.8, hits: 5, speed: 5, push: 3, ultimate: true }
}
export const defaults = Object.keys(skills).slice(0, 6)
export const valid = slots => Array.isArray(slots) && slots.length === 6 && new Set(slots).size === 6 &&
  slots.every(id => typeof id === 'string' && Object.hasOwn(skills, id))
export const radius = 15
const skillDamageScale = 1 / 4
const normalDamageScale = 1 / 8
const separation = 1.15
export const moves = {
  ...skills,
  parry: { duration: .32, cd: 1.4 },
  deflect: { duration: .16 },
  counter: { duration: .32 },
  slash: { duration: .32, damage: 7, damageScale: normalDamageScale, range: 2.9, speed: 2 },
  roll: { duration: .42, cd: 1.6, speed: 12 }
}
export function round(loadouts = [defaults, defaults]) {
  return {
    countdown: 3, phase: 'countdown', waves: [],
    players: loadouts.map((slots, i) => ({
      x: 0, z: i ? -6 : 6, y: 0, vy: 0, yaw: i * Math.PI, slots,
      hp: 100, stun: 0, cooldown: {}, action: '', elapsed: 0, strikes: 0,
      speed: 0, strafe: 0, forward: 0, jumping: false,
      hits: 0, combo: 0, chain: 0, queuedSlash: false,
      streak: 0, streakTime: 0, juggles: 0, cycloneTime: 0, damageBuff: 0
    }))
  }
}
function bound(p) {
  const scale = Math.max(1, Math.hypot(p.x, p.z) / radius)
  p.x /= scale
  p.z /= scale
}
export function canEscape(p) {
  return !p.cooldown.roll && !p.action && (p.stun > 0 || (p.y > 0 && !p.jumping))
}
function hit(p, foe, move) {
  if (foe.action === 'roll') return
  if ((foe.action === 'guard' || foe.action === 'parry') && !move.projectile) {
    const counter = foe.action === 'guard' || (foe.slots.includes('guard') && !foe.cooldown.guard)
    if (counter && foe.action === 'parry') foe.cooldown.guard = skills.guard.cd
    foe.action = counter ? 'counter' : 'deflect'
    foe.elapsed = 0
    foe.yaw = Math.atan2(p.x - foe.x, foe.z - p.z)
    if (counter) hit(foe, p, { damage: 15, push: 12 })
    return
  }
  foe.hits++
  p.streak++
  p.streakTime = 1.15
  foe.streak = foe.streakTime = 0
  foe.hp = Math.max(0, foe.hp - move.damage * (move.damageScale ?? skillDamageScale) * (p.damageBuff ? 1.25 : 1))
  foe.action = ''
  foe.jumping = false
  foe.strafe = foe.forward = 0
  foe.queuedSlash = false
  foe.stun = move.lift ? .55 : .16
  foe.yaw = Math.atan2(p.x - foe.x, foe.z - p.z)
  foe.speed = move.pull ?? -(move.push ?? 3)
  if (move === skills.cyclone) foe.cycloneTime = .65
  if (move.lift) {
    foe.vy = move.lift
  } else if (foe.y > 0 && !move.projectile && foe.juggles < 2 && foe.vy < 0) {
    // Pop a falling target back up, but don't allow indefinite air strings.
    foe.vy = 3.5
    foe.juggles++
  }
}
export function step(game, inputs, dt) {
  if (game.phase === 'over') return
  if (game.phase === 'countdown') {
    game.countdown = Math.max(0, game.countdown - dt)
    if (game.countdown > 0) return
    game.phase = 'fight'
  }
  const { players, waves } = game
  const strikes = []
  players.forEach((p, i) => {
    const { x, y, yaw, skill } = inputs[i]
    for (const id in p.cooldown) p.cooldown[id] = Math.max(0, p.cooldown[id] - dt)
    p.chain = Math.max(0, p.chain - dt)
    p.streakTime = Math.max(0, p.streakTime - dt)
    if (!p.streakTime) p.streak = 0
    p.cycloneTime = Math.max(0, p.cycloneTime - dt)
    p.damageBuff = Math.max(0, p.damageBuff - dt)
    p.stun = Math.max(0, p.stun - dt)
    p.y = Math.max(0, p.y + p.vy * dt)
    p.vy = p.y ? p.vy - 22 * dt : 0
    if (!p.y) {
      p.jumping = false
      p.juggles = 0
    }
    p.elapsed += dt
    if (p.action === 'slash' && Number.isInteger(skill) && !p.cooldown[p.slots[skill]]) {
      p.action = ''
      p.queuedSlash = false
    }
    if (p.action === 'slash' && p.elapsed >= .14 && skill === 'slash') p.queuedSlash = true
    if (p.action && p.elapsed >= moves[p.action].duration) p.action = ''
    p.strafe = p.forward = 0
    const escape = skill === 'roll' && canEscape(p)
    if (escape) {
      p.stun = p.cycloneTime = 0
      p.vy = p.y ? -6 : 0
      const rival = players[1-i]
      rival.streak = rival.streakTime = 0
    }
    if (escape || (!p.stun && (!p.y || p.jumping) && !p.action)) {
      const command = skill ?? (p.queuedSlash ? 'slash' : undefined)
      p.queuedSlash = false
      const id = Number.isInteger(command) ? p.slots[command] : command
      const length = Math.hypot(x, y)
      p.yaw = yaw
      p.speed = 0
      if (id === 'jump' && !p.jumping) {
        p.jumping = true
        p.vy = 9
      }
      if (!p.jumping && id && !p.cooldown[id]) {
        const move = moves[id]
        p.action = id
        p.elapsed = p.strikes = 0
        p.speed = move.speed || 0
        if (move.cd) p.cooldown[id] = move.cd
        if (move.buff) p.damageBuff = move.buff
        if (id === 'roll' && length) p.yaw += Math.atan2(x, -y)
        if (id === 'slash') {
          p.combo = p.chain ? p.combo % 3 + 1 : 1
          p.chain = .78
        }
      } else if (length) {
        p.strafe = x / length
        p.forward = -y / length
        p.x += (p.strafe * Math.cos(yaw) + p.forward * Math.sin(yaw)) * 7 * dt
        p.z += (p.strafe * Math.sin(yaw) - p.forward * Math.cos(yaw)) * 7 * dt
      }
    }
    const move = moves[p.action]
    if (p.action === 'charge' && p.elapsed > move.delay) p.speed = 0
    p.x += Math.sin(p.yaw) * p.speed * dt
    p.z -= Math.cos(p.yaw) * p.speed * dt
    if (p.stun || (p.y && p.action !== 'roll')) p.speed *= Math.exp(-6 * dt)
    if (move?.damage && p.strikes < (move.hits || 1) && p.elapsed >= (move.delay ?? .09) + p.strikes * .18) {
      p.strikes++
      if (move.projectile) {
        const shots = move.shots ?? 1
        for (let j = 0; j < shots; j++) {
          const spread = (j - (shots - 1) / 2) * (move.spread ?? 0)
          waves.push({
            i, id:p.action, x:p.x, z:p.z, yaw:p.yaw + spread,
            life:move.range / move.projectile,
            lift:!!move.lift && p.strikes === (move.hits ?? 1)
          })
        }
      }
      else strikes.push([p, players[1-i], p.action === 'slash' && p.combo === 3 ? { ...move, damage: 11, push: 13 } : move])
    }
    bound(p)
  })
  const [a,b] = players
  // Flash Drive needs a contact stop even while normal body collision is disabled in the air.
  players.forEach((p,i) => {
    const foe = players[1-i]
    if (p.action !== 'charge' || !p.speed || foe.y <= 1 || foe.action === 'roll') return
    const dx = foe.x-p.x, dz = foe.z-p.z
    const sin = Math.sin(p.yaw), cos = Math.cos(p.yaw)
    const forward = dx*sin-dz*cos
    const lateral = dx*cos+dz*sin
    if (Math.abs(lateral) >= separation || forward + p.speed*dt < 0) return
    const overshoot = Math.sqrt(separation**2-lateral**2) - forward
    if (overshoot <= 0) return
    p.x -= sin*overshoot
    p.z += cos*overshoot
    p.speed = 0
    bound(p)
  })
  const distance = Math.hypot(a.x-b.x, a.z-b.z)
  if (distance < separation && !players.some(p => p.action === 'roll' || p.y > 1)) {
    const angle = Math.atan2(a.x-b.x, a.z-b.z)
    for (const p of players) {
      const offset = (separation-distance) * (p === a ? .5 : -.5)
      p.x += Math.sin(angle)*offset
      p.z += Math.cos(angle)*offset
      bound(p)
    }
  }
  // Resolve aim before either hit can turn the other fighter.
  const contacts = strikes.filter(([p,foe,move]) => {
    const dx = foe.x-p.x, dz = foe.z-p.z
    const range = Math.hypot(dx,dz)
    const forward = dx*Math.sin(p.yaw)-dz*Math.cos(p.yaw)
    return range <= move.range && (move.radial || (move.arc ? forward > 0 : forward > range*.42))
  })
  for (const [p,foe,move] of contacts) hit(p,foe,move)
  if (contacts.length === 2) {
    for (const p of players) p.streak = p.streakTime = 0
  }
  game.waves = waves.filter(w => {
    const move = skills[w.id]
    const travel = move.projectile * Math.min(dt,w.life)
    w.x += Math.sin(w.yaw)*travel
    w.z -= Math.cos(w.yaw)*travel
    w.life -= dt
    const foe = players[1-w.i]
    if (Math.hypot(w.x-foe.x,w.z-foe.z) < 1.35 && foe.y < (w.id==='cyclone' ? 3.6 : 1.6)) {
      hit(players[w.i],foe,w.lift === !!move.lift ? move : { ...move, lift:w.lift ? move.lift : 0 })
      return false
    }
    return w.life > 0
  })
  if (!a.hp || !b.hp) {
    game.phase = 'over'
    game.winner = a.hp === b.hp ? -1 : Number(b.hp > a.hp)
  }
}
