import * as T from './three.module.js'
import { skills } from './combat.js'

// The loadout, hotbar and spell seals use the same engraved motifs.
const motifs = {
  cyclone: ['#61ffdd','M4 15 Q25 0 60 12 Q49 23 11 22 Q48 15 47 12 Q22 11 4 15 M8 25 Q42 27 55 18 Q52 34 16 34 Z M15 37 Q36 38 47 31 Q42 44 23 45 Z M23 48 Q37 47 42 42 L29 60 Z'],
  jump: ['#94f8dc','M32 4 L56 29 L39 21 L39 42 L25 42 L25 21 L8 29 Z M9 36 L32 49 L55 36 L32 60 Z'],
  flurry: ['#ff774c','M5 40 Q12 14 48 5 Q22 17 5 40 M12 53 Q18 22 58 10 Q30 24 12 53 M24 59 Q31 33 60 22 Q39 37 24 59'],
  rise: ['#ffc85d','M32 3 L41 34 L32 28 L23 34 Z M29 31 L35 31 L32 61 Z M5 22 L24 39 L27 51 L13 42 L21 43 Z M59 22 L40 39 L37 51 L51 42 L43 43 Z'],
  charge: ['#68e8ff','M5 32 L33 25 L24 15 L61 31 L20 51 L32 37 Z M4 20 L23 22 L13 16 Z M3 44 L21 41 L12 48 Z'],
  thrust: ['#68e8ff','M5 32 L36 27 L25 14 L61 31 L20 51 L32 37 Z M11 20 L25 23 L18 17 Z M8 44 L24 40 L17 47 Z'],
  hacking: ['#ff7182','M7 12 L28 28 L55 7 L35 34 L58 53 L29 39 L8 58 L23 32 Z M31 5 L37 22 L54 29 L37 35 L31 52 L25 35 L8 29 L25 22 Z'],
  shout: ['#d7b4ff','M32 4 L39 20 L57 12 L49 29 L63 34 L47 40 L55 57 L37 49 L32 64 L26 48 L8 56 L16 39 L2 33 L18 27 L10 10 L27 18 Z'],
  crescent: ['#9d8dff','M48 6 A27 27 0 1 0 59 44 Q24 55 22 30 Q20 12 48 6 M40 15 L44 25 L54 28 L44 31 L40 41 L36 31 L26 28 L36 25 Z'],
  luring: ['#ff9b75','M9 11 L18 17 L27 34 L51 15 L40 41 L59 50 L30 48 L16 59 L22 43 Z M10 31 L27 37 L13 44 Z'],
  halfmoon: ['#a9c9ff','M8 46 A28 28 0 0 1 56 12 L50 20 A19 19 0 0 0 17 44 Z M16 50 L32 44 L48 50 L38 58 L31 53 L24 59 Z'],
  infinity: ['#bd8aff','M8 32 C8 15 22 17 32 32 C42 47 56 49 56 32 C56 15 42 17 32 32 C22 47 8 49 8 32 Z M31 9 L36 25 L52 31 L36 37 L31 54 L26 37 L10 31 L26 25 Z'],
  spin: ['#bd8aff','M47 10 A22 22 0 1 0 52 50 A25 25 0 1 1 47 10 M32 14 L37 27 L58 32 L37 37 L32 50 L27 37 L6 32 L27 27 Z'],
  wave: ['#7daaff','M46 5 A28 28 0 1 0 59 43 Q19 53 24 24 Q28 11 46 5 M43 12 L46 24 L57 27 L46 30 L43 41 L40 30 L30 27 L40 24 Z'],
  guard: ['#65ebca','M32 4 L55 14 Q54 46 32 60 Q10 46 9 14 Z M32 11 L15 18 Q16 40 32 52 Q48 40 49 18 Z M32 15 L40 29 L32 46 L24 29 Z'],
  parry: ['#ffcc72','M7 10 L19 15 L43 41 L38 46 L12 21 Z M32 48 L46 34 L50 38 L36 52 Z M42 48 L48 42 L56 53 L53 56 Z M56 10 L51 22 L38 34 L32 28 L45 15 Z M26 35 L30 40 L13 55 L8 50 Z M31 2 L34 11 L42 13 L34 16 L31 25 L28 16 L20 13 L28 11 Z'],
  storm: ['#bd8aff','M32 4 L39 22 L58 12 L48 31 L62 38 L43 43 L52 60 L34 49 L25 63 L22 43 L4 50 L15 33 L2 22 L22 22 Z M32 19 L40 32 L32 45 L24 32 Z'],
  cleave: ['#ff5429','M55 3 L48 25 L28 41 L21 34 L37 13 Z M9 21 L43 55 L32 51 L13 32 Z M20 39 L25 44 L10 59 L5 54 Z M35 40 L58 33 L45 42 L59 49 Z'],
  roll: ['#c8b9f7','M54 21 Q33 1 16 24 Q4 47 33 57 Q7 58 7 34 Q9 4 45 9 Z M13 34 L38 29 L29 19 L59 34 L27 51 L38 39 Z']
}
export function skillIcon(id) {
  const [color,path]=motifs[id]
  const icon=document.createElement('canvas')
  icon.width=icon.height=112
  icon.className='skill-icon'
  if (skills[id]?.ultimate) icon.classList.add('ultimate')
  icon.setAttribute('aria-hidden','true')
  const c=icon.getContext('2d')
  c.scale(1.75,1.75)
  const glow=c.createRadialGradient(32,32,1,32,32,32)
  glow.addColorStop(0,color+'c0')
  glow.addColorStop(1,color+'00')
  c.fillStyle=glow
  c.fillRect(0,0,64,64)
  c.strokeStyle='#ffcf858c'
  c.lineWidth=1.2
  c.beginPath()
  c.arc(32,32,28,0,Math.PI*2)
  c.stroke()
  const metal=c.createLinearGradient(0,6,0,57)
  metal.addColorStop(0,'#fff4b8')
  metal.addColorStop(.48,'white')
  metal.addColorStop(1,color)
  c.fillStyle=metal
  c.shadowBlur=9
  c.shadowColor=color
  c.fill(new Path2D(path),'evenodd')
  return icon
}

function layer(parent,geometry,color,map=null) {
  const material=new T.MeshBasicMaterial({
    color,map,side:T.DoubleSide,transparent:true,depthWrite:false,fog:false
  })
  const node=new T.Mesh(geometry,material)
  parent.add(node)
  return node
}
function texture(canvas) {
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}
function seal(parent,id) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const c=canvas.getContext('2d')
  c.translate(256,256)
  const glow=c.createRadialGradient(0,0,40,0,0,255)
  glow.addColorStop(0,motifs[id][0]+'22')
  glow.addColorStop(.83,motifs[id][0]+'a9')
  glow.addColorStop(1,motifs[id][0]+'00')
  c.fillStyle=glow
  c.fillRect(-256,-256,512,512)
  c.strokeStyle='#fff0b2'
  c.shadowColor=motifs[id][0]
  c.shadowBlur=9
  for (const r of [137,189,198,236]) {
    c.lineWidth=r===189?6:2
    c.beginPath()
    c.arc(0,0,r,0,2*Math.PI)
    c.stroke()
  }
  c.drawImage(skillIcon(id),-122,-122,244,244)
  for(let i=0;i<16;i++) {
    c.rotate(Math.PI/8)
    c.fillStyle=i%2?'#fff1b2':'#ffffff'
    c.fill(new Path2D('M0 190 L-9 216 L0 250 L9 216 Z'))
    c.stroke(new Path2D('M0 124 L-25 173 L0 187 L25 173 Z'))
  }
  return layer(parent,new T.PlaneGeometry(1,1),0xffffff,texture(canvas))
}

// Taper both ends of the sword ribbon and feather its inner edge.
function ribbon(parent,span,color) {
  const canvas=document.createElement('canvas')
  canvas.width=8
  canvas.height=128
  const c=canvas.getContext('2d')
  const band=c.createLinearGradient(0,128,0,0)
  for(const [at,tint] of [[0,color+'00'],[.42,color+'4a'],[.74,color],[.82,'#fff3a7'],[.89,'#ffffff'],[1,color+'00']])
    band.addColorStop(at,tint)
  c.fillStyle=band
  c.fillRect(0,0,8,128)
  const geometry=new T.PlaneGeometry(1,1,64,1)
  const {position,uv}=geometry.attributes
  for(let i=0;i<position.count;i++) {
    const u=uv.getX(i)
    const angle=(u-.5)*span
    const r=1-(1-uv.getY(i))*.47*Math.sin(u*Math.PI)
    position.setXYZ(i,Math.sin(angle)*r,0,-Math.cos(angle)*r)
  }
  return layer(parent,geometry,0xffffff,texture(canvas))
}

function bladeTrail(root,sword,color) {
  const samples=Array.from({length:10},()=>({base:new T.Vector3(),tip:new T.Vector3(),time:0}))
  const geometry=new T.PlaneGeometry(1,1,samples.length-1,1)
  const position=geometry.attributes.position
  const transform=new T.Matrix4()
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const c=canvas.getContext('2d')
  const edge=c.createLinearGradient(0,0,0,128)
  for (const [stop,tint] of [[0,'#fff8d0'],[.045,'#ffffff'],[.12,color],[.23,color+'86'],[.27,'#ffefafcc'],[.29,color+'80'],[1,color+'00']])
    edge.addColorStop(stop,tint)
  c.fillStyle=edge
  c.fillRect(0,0,128,128)
  c.globalCompositeOperation='destination-in'
  const fade=c.createLinearGradient(0,0,128,0)
  fade.addColorStop(0,'white')
  fade.addColorStop(1,'transparent')
  c.fillStyle=fade
  c.fillRect(0,0,128,128)
  const trail=layer(root,geometry,0xffffff,texture(canvas))
  trail.frustumCulled=false
  let lastAction, lastElapsed
  return (p,t,active)=>{
    const reset=!active || p.action!==lastAction || p.elapsed<lastElapsed || t-samples[0].time>100
    lastAction=p.action
    lastElapsed=p.elapsed
    trail.visible=active && !reset
    if(!active) return
    sword.updateWorldMatrix(true,false)
    transform.copy(root.matrixWorld).invert().multiply(sword.matrixWorld)
    const sample=samples.pop()
    sample.time=t
    sample.base.set(0,0,-.47).applyMatrix4(transform)
    sample.tip.set(0,0,-2.04).applyMatrix4(transform)
    samples.unshift(sample)
    samples.forEach(({base,tip,time},i)=>{
      if(reset || t-time>124) {
        const previous=samples[Math.max(0,i-1)]
        base.copy(previous.base)
        tip.copy(previous.tip)
      }
      position.setXYZ(i,tip.x,tip.y,tip.z)
      position.setXYZ(i+samples.length,base.x,base.y,base.z)
    })
    position.needsUpdate=true
  }
}

function glint(parent) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const c=canvas.getContext('2d')
  c.translate(64,64)
  const light=c.createRadialGradient(0,0,0,0,0,64)
  light.addColorStop(0,'#ffffff')
  light.addColorStop(.23,'#ffffff9f')
  light.addColorStop(1,'#ffffff00')
  c.fillStyle=light
  c.fillRect(-64,-64,128,128)
  c.fillStyle='white'
  for(let i=0;i<4;i++) {
    c.rotate(Math.PI/2)
    c.fill(new Path2D('M0 64 Q3 4 17 0 L-17 0 Q-3 4 0 64'))
  }
  const sprite=new T.Sprite(new T.SpriteMaterial({
    map:texture(canvas),blending:T.AdditiveBlending,depthWrite:false
  }))
  parent.add(sprite)
  return sprite
}

function tornado(scene) {
  const funnel=new T.Group()
  scene.add(funnel)
  const core=layer(funnel,new T.CylinderGeometry(1.46,.19,3.75,32,1,true),0x51ffe1)
  core.position.y=1.88
  core.material.opacity=.115
  const bands=[]
  for(let i=0;i<3;i++) {
    const geometry=new T.PlaneGeometry(1,1,96,1)
    const {position,uv}=geometry.attributes
    for(let j=0;j<position.count;j++) {
      const u=uv.getX(j)
      const angle=u*Math.PI*4.7+i*Math.PI*2/3
      const r=.25+1.4*u*u
      const y=u*3.92+uv.getY(j)*Math.sin(u*Math.PI)*(i===1 ? .09 : .4)
      position.setXYZ(j,Math.cos(angle)*r,y,Math.sin(angle)*r)
    }
    const band=layer(funnel,geometry,[0x67ffe2,0xffecad,0xd5ffff][i])
    band.material.opacity=i===1 ? .98 : .72
    bands.push(band)
  }
  const dust=layer(funnel,new T.RingGeometry(.78,1,48),0x9efffa)
  dust.rotation.x=-Math.PI/2
  dust.position.y=.066
  return (vortex,t)=>{
    funnel.visible=!!vortex
    if(!vortex) return
    funnel.position.set(vortex.x,0,vortex.z)
    funnel.rotation.y=t*.011
    const fade=Math.min(1,(vortex.cycloneTime ?? vortex.life)*6)
    funnel.scale.set(fade,fade*(1+.045*Math.sin(t*.018)),fade)
    dust.scale.setScalar(.8+.18*Math.sin(t*.014))
    bands.forEach((band,i)=>{ band.rotation.z=.056*Math.sin(t*.009+i) })
  }
}

export function skillEffects(root,scene,aura,sword) {
  const drawTornado=tornado(scene)
  const color='#'+new T.Color(aura).getHexString()
  const trace=bladeTrail(root,sword,color)
  const flash=glint(root)
  const bladeLight=glint(sword)
  bladeLight.position.z=-1.96
  const impactRing=layer(root,new T.RingGeometry(.92,1,64),0xffeba5)
  const arcs=[ribbon(root,2.45,color),ribbon(root,2.75,'#ffcf68'),ribbon(root,3.2,'#ff87b7')]
  const projectileFx=Array.from({length:8},()=>({
    blade:ribbon(scene,2.63,'#ffffff'),
    tail:ribbon(scene,2.42,'#ffffff'),
    star:glint(scene)
  }))
  const courageAura=layer(root,new T.RingGeometry(.92,1.05,64),0xc5a0ff)
  courageAura.rotation.x=-Math.PI/2
  const shield=seal(root,'guard')
  const parry=seal(root,'parry')
  const eclipse=seal(root,'spin')
  eclipse.rotation.x=-Math.PI/2
  eclipse.position.y=.054
  const halo=layer(root,new T.RingGeometry(.93,1,96),0xffdd99)
  halo.rotation.x=-Math.PI/2
  const fissures=Array.from({length:7},(_,i)=>{
    const spike=layer(root,new T.OctahedronGeometry(1),i%2 ? 0xff7524 : 0xffcd72)
    spike.rotation.z=(3-i)*.18
    return spike
  })
  const fangs=Array.from({length:3},(_,i)=>{
    const fang=layer(root,new T.OctahedronGeometry(1),i===1 ? 0xff984c : 0xffe8af)
    fang.rotation.x=(i-1)*.36
    fang.rotation.y=(1-i)*.51
    return fang
  })
  const wind=Array.from({length:4},(_,i)=>{
    const streak=layer(root,new T.OctahedronGeometry(1),i%2 ? 0x73ecff : 0xffffff)
    streak.position.set(i%2 ? .53 : -.53,i<2 ? .62 : 1.47,0)
    return streak
  })
  const shards=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
    color:0xffefb2,transparent:true,depthWrite:false
  }),24)
  root.add(shards)
  shards.frustumCulled=false
  const spark=new T.Object3D()
  const warmWhite=new T.Color(0xfff1c2)
  let lastHits=0,impact=-Infinity
  return (p,projectiles,cyclone,t,phase)=>{
    drawTornado(cyclone,t)
    const id=p.action
    const move=skills[id]
    const storm=id==='storm'
    const spin=id==='spin'
    const rush=id==='charge'
    const thrust=id==='thrust'
    const lift=id==='rise'
    const heavy=id==='cleave'
    const counter=id==='counter'
    const deflect=counter || id==='deflect'
    const normal=id==='slash'
    const flourish=id==='flurry'
    const hacking=id==='hacking'
    const infinity=id==='infinity'
    const halfmoon=id==='halfmoon'
    const shout=id==='shout'
    const hue=motifs[id]?.[0] || color
    trace(p,t,(normal || counter || !!move?.damage) && phase>=.1 && phase<.82)
    bladeLight.visible=(normal || !!move?.damage || counter || id==='parry') && phase<.85
    bladeLight.material.color.set(hue)
    bladeLight.material.rotation=phase*4
    bladeLight.scale.setScalar((normal ? .54 : .96)*Math.sin(phase*Math.PI))
    const count=storm ? 3 : lift || counter || hacking || infinity || halfmoon ? 2 : 0
    arcs.forEach((arc,i)=>{
      arc.visible=i<count && phase>0 && phase<1
      if (!arc.visible) return
      const size=storm ? move.range-i*.42 : lift ? 2.1 : halfmoon ? 3.5 : 2.85
      arc.scale.setScalar(size*(.81+.19*Math.sin(phase*Math.PI)))
      arc.material.opacity=Math.min(1,Math.sin(phase*Math.PI)*1.7)
      arc.position.set(0,storm ? .34+i*.82+phase*.8 : 1.12,0)
      if (counter) arc.rotation.set(0,(phase-.5)*1.8,i ? -.68 : .68)
      if (storm) arc.rotation.set(.17,-phase*Math.PI*5+i*Math.PI*.81,.27)
      if (lift) {
        arc.rotation.set((phase-.4)*1.55,0,.96+i*.36)
        arc.position.y=.45+phase*1.32
      }
    })
    eclipse.visible=halo.visible=spin
    if(spin) {
      const radius=move.range*T.MathUtils.smoothstep(phase,0,.24)
      eclipse.scale.setScalar(radius*2)
      eclipse.rotation.z=phase*.72
      eclipse.material.opacity=.92*(1-phase)
      halo.scale.setScalar(radius)
      halo.position.y=.11+phase*1.5
      halo.material.opacity=1-phase
    }
    fangs.forEach((fang,i)=>{
      const beat=(p.elapsed-i*.18)/.38
      fang.visible=(flourish || hacking || infinity) && beat>=0 && beat<1
      if(!fang.visible) return
      fang.position.set((i-1)*.83,1.02+i*.44,-.81-beat*1.45)
      fang.scale.set(.155,.105,1.38*Math.sin(beat*Math.PI))
      fang.material.opacity=1-beat
    })
    wind.forEach((streak,i)=>{
      streak.visible=rush || thrust
      if(!rush && !thrust) return
      const length=(1.6+i*.35)*Math.sin(phase*Math.PI)
      streak.scale.set(.043,.061,length)
      streak.position.z=length-.76
      streak.material.opacity=.84*(1-phase)
    })
    fissures.forEach((spike,i)=>{
      const age=(phase-.575-Math.abs(i-3)*.036)/.31
      spike.visible=heavy && age>0 && age<1
      if(!spike.visible) return
      spike.position.set((i-3)*.53,.03,-3.48+Math.abs(i-3)*.27)
      spike.scale.set(.24,(2.3-Math.abs(i-3)*.44)*Math.sin(age*Math.PI),.38)
      spike.material.opacity=1-age
    })
    shield.visible=id==='guard'
    if(shield.visible) {
      shield.position.set(0,1.25,-.78)
      shield.scale.setScalar(2.96*Math.min(1,phase*8))
      shield.material.opacity=Math.min(1,(1-phase)*6)
      shield.rotation.z=.15*Math.sin(phase*6)
    }
    courageAura.visible=shout || p.damageBuff>0
    if(courageAura.visible) {
      courageAura.position.y=.055
      courageAura.scale.setScalar(shout ? 1.25+phase*1.2 : 1.55)
      courageAura.material.opacity=shout ? .85*(1-phase) : .28
    }
    parry.visible=id==='parry' || deflect
    if (parry.visible) {
      parry.position.set(0,1.34,-.85)
      parry.rotation.z=deflect ? phase*1.3 : 0
      parry.scale.setScalar(deflect ? 1.9+phase*1.6 : 1.94)
      parry.material.opacity=deflect ? 1-phase : .85
    }
    const visibleProjectiles=projectiles.slice(-projectileFx.length)
    projectileFx.forEach((fx,i)=>{
      const wave=visibleProjectiles[i]
      fx.blade.visible=fx.tail.visible=fx.star.visible=!!wave
      if(!wave) return
      const projectileHue=motifs[wave.id]?.[0] || motifs.wave[0]
      fx.blade.position.set(wave.x,1,wave.z)
      fx.blade.rotation.set(0,-wave.yaw,.16)
      fx.blade.scale.set(1.51,1,1.19)
      fx.blade.material.color.set(projectileHue)
      fx.tail.position.set(wave.x-.32*Math.sin(wave.yaw),1,wave.z+.32*Math.cos(wave.yaw))
      fx.tail.rotation.set(0,-wave.yaw,-.22)
      fx.tail.scale.set(1.32,1,.97)
      fx.tail.material.color.set(projectileHue)
      fx.star.position.copy(fx.blade.position)
      fx.star.scale.setScalar(1.58)
      fx.star.material.color.set(projectileHue)
      fx.star.material.rotation=t*.008
    })
    if(p.hits>lastHits) impact=t
    lastHits=p.hits
    const burst=(t-impact)/315
    const hit=burst<1
    const slam=heavy && phase>.62
    const pulse=hit ? burst : deflect ? phase : slam ? (phase-.62)/.38 : 1
    flash.visible=impactRing.visible=pulse<1
    if (flash.visible) {
      flash.position.set(0,slam ? .3 : 1.31,slam ? -2.8 : -.61)
      flash.scale.setScalar((deflect ? 4.1 : 3.3)*(1-pulse))
      flash.material.rotation=.36+pulse
      flash.material.color.set(deflect ? '#9cfff1' : '#ffce83')
      impactRing.position.copy(flash.position)
      impactRing.rotation.x=slam ? -Math.PI/2 : 0
      impactRing.scale.setScalar(.19+pulse*(slam ? 2.1 : 1.57))
      impactRing.material.opacity=(1-pulse)**2
    }
    shards.visible=hit || deflect || !!move || id==='roll'
    if(!shards.visible) return
    shards.material.opacity=hit ? 1-burst : .82
    shards.material.color.set(hit || deflect ? '#ffefb2' : hue).lerp(warmWhite,.39)
    for(let i=0;i<shards.count;i++) {
      const a=i*2.4+(hit ? 0 : phase*3)
      const f=pulse<1 ? pulse : (i*.37+phase*2)%1
      const r=pulse<1 ? .27+f*1.75 : storm ? move.range*(1-f*.65) : spin ? phase*move.range : .76
      spark.position.set(Math.cos(a)*r,1.14+Math.sin(i*13)*f,Math.sin(a)*r)
      spark.rotation.set(0,0,a)
      if (hit || deflect) {
        spark.position.set(Math.cos(a)*r,1.25+Math.sin(a)*r,-.55+Math.sin(i)*f)
        spark.rotation.z=a-Math.PI/2
      } else if(storm) {
        spark.position.y=f*3.7
        spark.rotation.z=a+.65
      } else if (lift) {
        spark.position.set(Math.cos(a)*r,f*3.7,-1.7+Math.sin(a)*r)
        spark.rotation.z=.17
      } else if (flourish || hacking || infinity || id==='wave' || id==='crescent' || id==='guard') {
        spark.position.set(Math.cos(a)*1.26,1.35+Math.sin(a)*1.22,-.74-f*.95)
      } else if(rush || id==='roll') {
        spark.position.z=f*3.8
        spark.rotation.x=Math.PI/2
      } else if(heavy) spark.position.z-=2.8
      const w=.044*(1-f)
      spark.scale.set(w,w*(rush ? 23 : lift ? 13 : 6),w)
      spark.updateMatrix()
      shards.setMatrixAt(i,spark.matrix)
    }
    shards.instanceMatrix.needsUpdate=true
  }
}
