import * as T from './three.module.js'
import { moves, radius } from './combat.js'
import { skillEffects } from './effects.js'

const gold = 0xf4b555, steel = 0x484776, dark = 0x211a37, silver = 0xcccfea
function group(parent,x=0,y=0,z=0) {
  const node = new T.Group()
  node.position.set(x,y,z)
  parent.add(node)
  return node
}
function mesh(parent,geometry,color,x,y,z,glow=false) {
  const material = glow ? new T.MeshBasicMaterial({color,side:T.DoubleSide}) :
    new T.MeshStandardMaterial({color,roughness:color===gold || color===silver ? .34 : .76})
  const node = new T.Mesh(geometry,material)
  node.position.set(x,y,z)
  parent.add(node)
  return node
}
function box(parent,color,x,y,z,w,h,d) {
  return mesh(parent,new T.BoxGeometry(w,h,d),color,x,y,z)
}
function cone(parent,color,x,y,z,r,h,top=0) {
  return mesh(parent,new T.CylinderGeometry(top,r,h,16),color,x,y,z)
}
function oval(parent,color,x,y,z,w,h,d) {
  const part=mesh(parent,new T.SphereGeometry(1,16,12),color,x,y,z)
  part.scale.set(w,h,d)
  return part
}

// Cross sections from bottom to top: height, half-width, half-depth, lateral and forward offsets.
function sculpt(parent,color,sections,sides=12) {
  const positions=[], indices=[]
  sections.forEach(([y,w,d,x=0,z=0],row)=>{
    for(let i=0;i<sides;i++) {
      const angle=i*2*Math.PI/sides
      positions.push(x+w*Math.cos(angle),y,z+d*Math.sin(angle))
      if(row) {
        const a=(row-1)*sides+i, b=(row-1)*sides+(i+1)%sides
        indices.push(a,a+sides,b,b,a+sides,b+sides)
      }
    }
  })
  const end=(sections.length-1)*sides
  for(let i=1;i<sides-1;i++) indices.push(0,i,i+1,end,end+i+1,end+i)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return mesh(parent,geometry,color,0,0,0)
}
function ring(parent,color,r,width,y,arc=Math.PI*2) {
  const node = mesh(parent,new T.RingGeometry(r-width,r,80,1,0,arc),color,0,y,0,true)
  node.rotation.x = -Math.PI/2
  return node
}
function paving() {
  const tile=document.createElement('canvas')
  tile.width=tile.height=2048
  const ctx=tile.getContext('2d')
  ctx.translate(1024,1024)
  ctx.fillStyle='#51465f'
  ctx.fillRect(-1024,-1024,2048,2048)
  const tau=Math.PI*2
  for(let row=0;row<16;row++) {
    const count=(row+1)*5
    ctx.save()
    if(row%2) ctx.rotate(Math.PI/count)
    for(let j=0;j<count;j++) {
      ctx.rotate(tau/count)
      ctx.beginPath()
      ctx.arc(0,0,(row+1)*64,0,tau/count)
      ctx.arc(0,0,row*64,tau/count,0,true)
      ctx.closePath()
      const l=65+Math.sin(j*157+row*56)*3+(row%5===0?-8:0)
      ctx.fillStyle=`hsl(${238+row},19%,${l}%)`
      ctx.fill()
      ctx.lineWidth=1.8
      ctx.strokeStyle='#45436483'
      ctx.stroke()
    }
    ctx.restore()
  }
  ctx.fillStyle='#46416b'
  ctx.strokeStyle='#f4c881'
  ctx.lineWidth=3
  for(let i=0;i<16;i++) {
    ctx.rotate(tau/16)
    ctx.beginPath()
    ctx.moveTo(0,i%2 ? 410 : 300)
    ctx.lineTo(-45,135)
    ctx.lineTo(0,81)
    ctx.lineTo(45,135)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0,247)
    ctx.lineTo(-16,143)
    ctx.lineTo(0,117)
    ctx.lineTo(16,143)
    ctx.closePath()
    ctx.stroke()
    for(let j=0;j<3;j++) {
      ctx.rotate(tau/48)
      ctx.beginPath()
      ctx.moveTo(0,890)
      ctx.lineTo(-44,831)
      ctx.quadraticCurveTo(-12,839,0,738)
      ctx.quadraticCurveTo(12,839,44,831)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
    }
    ctx.rotate(-tau/16)
  }
  const map=new T.CanvasTexture(tile)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

function blossoms(spoke,i) {
  const tree=group(spoke,0,0,25.5)
  const bark=0x442444
  sculpt(tree,bark,[[-2,.94,.78],[1,.43,.37,-.25],[3,.31,.25,.25],[5,.15,.17,-.6],[7,0,0,.12]])
  const geometry=new T.IcosahedronGeometry(1,1)
  const flowers=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({flatShading:true}),100)
  const bud=new T.Object3D()
  const colors=[0xc54372,0xf37593,0xffabc0,0xffc6bb].map(color=>new T.Color(color))
  for(let j=0;j<5;j++) {
    const x=(j-2)*1.44, y=7.3-Math.abs(x)*.89+Math.sin(i+j)*.51
    sculpt(tree,bark,[[1.35,.22,.23,-.14],[y*.65,.17,.18,x*.68],[y,0,0,x]])
    for(let k=0;k<20;k++) {
      const a=k*2.4+i
      const r=1.78*Math.sqrt(k/20)
      bud.position.set(x+r*Math.sin(a),y+Math.cos(k*14)*.45-r*.42,Math.cos(a)*r)
      bud.scale.set(.79+.24*Math.sin(k),.48+.15*Math.cos(k),.91)
      bud.rotation.y=a
      bud.updateMatrix()
      flowers.setMatrixAt(j*20+k,bud.matrix)
      flowers.setColorAt(j*20+k,colors[Math.floor((Math.cos(k*14)+1)*1.94)])
    }
  }
  tree.add(flowers)
}

function environment(scene) {
  const pillars=[]
  scene.background = new T.Color(0xffba91)
  scene.fog = new T.FogExp2(0xffc0ba,.021)
  const sky = document.createElement('canvas')
  sky.width=2048
  sky.height=1024
  const c=sky.getContext('2d')
  const gradient=c.createLinearGradient(0,0,0,1024)
  gradient.addColorStop(0,'#201950')
  gradient.addColorStop(.39,'#876bad')
  gradient.addColorStop(.45,'#fa9c90')
  gradient.addColorStop(.5,'#ffde99')
  gradient.addColorStop(1,'#623947')
  c.fillStyle=gradient
  c.fillRect(0,0,2048,1024)
  for(let i=0;i<58;i++) {
    const x=i*389%2048, y=350+i*83%143
    for(let k=0;k<10;k++) {
      c.fillStyle=k%2?'#ffe6be42':'#fff5d833'
      c.beginPath()
      c.ellipse(x+k*12,y+Math.sin(k+i)*6,18+k*2,3+Math.abs(Math.cos(i+k))*9,0,0,Math.PI*2)
      c.fill()
    }
  }
  for(let i=0;i<3;i++) {
    c.fillStyle=['#d08093','#a46e97','#77578b'][i]
    c.beginPath()
    c.moveTo(0,1024)
    for(let x=0;x<=2048;x+=4) {
      c.lineTo(x,472+i*18+14*Math.cos(x*.037+i)+6*Math.sin(x*.11)+3*Math.sin(x*4))
    }
    c.lineTo(2048,1024)
    c.fill()
  }
  const dome=mesh(scene,new T.SphereGeometry(140,48,32),0xffffff,0,0,0,true)
  dome.material.map=new T.CanvasTexture(sky)
  dome.material.map.colorSpace=T.SRGBColorSpace
  dome.material.fog=false
  mesh(scene,new T.SphereGeometry(8),0xfff2bf,23,16,-76,true).material.fog=false
  scene.add(new T.HemisphereLight(0xfff0ed,0xb7a0d8,1.91))
  const light=new T.DirectionalLight(0xffe0ac,2.3)
  light.position.set(6,10,-6)
  scene.add(light)
  const ground=mesh(scene,new T.CylinderGeometry(radius+1,radius+2,3,96),0xe7ddfb,0,-1.5,0)
  ground.material.map=paving()
  for(const r of [2,2.18,7,7.12,13.8,14.8,15]) ring(scene,0xffcd86,r,.055,.014)
  for(let i=0;i<32;i++) {
    const spoke=group(scene)
    spoke.rotation.y=i*Math.PI/16
    box(spoke,gold,0,.01,14.3,.48,.025,.48).rotation.y=.785
    box(spoke,0x49405e,0,-.39,15.7,3.1,.8,.75)
    const h=7+Math.sin(i*16)*3
    if (i%2) continue
    if (i%4===2) {
      blossoms(spoke,i)
      continue
    }
    const tower=group(spoke,0,0,32)
    for(const side of [-1,0,1]) {
      const spire=group(tower,side*2.85,side?-3.2:0,side?-1:0)
      if(side) spire.scale.set(.59,1,.59)
      sculpt(spire,0xd4a790,[[-12,2.7,2.7],[h-2,1.76,1.76],[h-.4,2,2],[h,2.4,2.4]])
      sculpt(spire,0x373066,[[h,2.66,2.66],[h+.6,1.86,1.86],[h+2,1.19,1.19],[h+6,.19,.19],[h+7,0,0]])
      for(const [y,r] of [[h-.18,2.41],[h-3.1,1.89]]) cone(spire,gold,0,y,0,r,.19,r)
      cone(spire,gold,0,h+7,0,.23,3)
      for(let k=-1;k<=1;k++) oval(spire,0xffd795,k*.81,h-1.72,-1.86+.17*Math.abs(k),.185,.74,.18)
    }
    const arch=group(spoke,8.9,-4.8,21.49)
    arch.rotation.y=Math.PI/8
    mesh(arch,new T.TorusGeometry(9.6,.49,8,32,Math.PI),0xc5a58c,0,0,0)
    mesh(arch,new T.TorusGeometry(9.6,.085,6,32,Math.PI),gold,0,0,-.489)
    const pillar=group(spoke,0,0,17.4)
    pillars.push(pillar)
    sculpt(pillar,0x665780,[[-2,1,1],[.4,.91,.91],[.98,.62,.62],[3.87,.42,.42],[4.5,.85,.85]])
    for(const [y,r] of [[.48,.9],[.85,.76],[4.1,.68],[4.44,.89]]) cone(pillar,gold,0,y,0,r,.135,r)
    const gem=mesh(pillar,new T.OctahedronGeometry(.55),0xffb448,0,5.15,0,true)
    gem.scale.y=1.6
    sculpt(pillar,i%8 ? 0xa11141 : 0x30317a,[[.68,0,0,0,-.91],[1.49,.699,.065,0,-.73],[4.05,.699,.062,0,-.64]])
    mesh(pillar,new T.OctahedronGeometry(.392),gold,0,2.79,-.75).scale.set(1,1.84,.21)
    for(const s of [-1,1]) sculpt(pillar,gold,[[2.2,0,0,s*.19,-.8],[2.85,.105,.02,s*.465,-.787],[3.65,0,0,s*.574,-.771]])
  }
  return pillars
}

function head(body,index,cloth) {
  const hair=index ? 0x444167 : 0xffe1af
  const highlight=index ? 0x777db0 : 0xfff3d1
  const skin=0xffc197
  const face=group(body,0,1,0)
  sculpt(face,skin,[[-.27,.065,.07,0,-.105],[-.18,.19,.195,0,-.03],[-.04,.242,.24],[.17,.222,.21],[.27,.09,.1]],20)
  oval(face,hair,0,.111,.044,.294,.28,.283)
  for(const s of [-1,1]) {
    oval(face,skin,s*.23,-.068,.012,.043,.074,.044)
    oval(face,gold,s*.245,-.15,.01,.019,.042,.019)
    const eye=group(face,s*.105,-.064,-.213)
    eye.rotation.y=-s*.43
    oval(eye,0xfff6ea,0,0,0,.067,.048,.017)
    oval(eye,dark,0,0,-.014,.037,.052,.009)
    oval(eye,cloth,0,-.009,-.023,.028,.032,.006)
    oval(eye,0xffffff,.01,.016,-.029,.012,.013,.005)
    oval(eye,dark,0,.042,-.016,.077,.012,.012).rotation.z=s*.23
    oval(eye,steel,0,.083,0,.067,.009,.012).rotation.z=s*.32
  }
  oval(face,0x893f49,0,-.176,-.225,.041,.006,.008)
  for(let i=0;i<13;i++) {
    const angle=i*2*Math.PI/13
    const x=Math.sin(angle), z=Math.cos(angle)
    const back=z>-.5
    const length=back ? -.26+.075*Math.sin(i*4) : .034+.06*Math.cos(i*3)
    sculpt(face,i%3===0?highlight:hair,[
      [length,0,0,x*.33-.04,z*(back ? .42 : .29)+.015],
      [length+.13,.081,.078,x*.246,z*.264+.01],
      [.245,.119,.11,x*.171,z*.17+.055],
      [.357,.05,.06,x*.066,z*.08+.06]
    ],8)
  }
  for(let i=-2;i<=2;i++) {
    const x=i*.085
    sculpt(face,i%2?highlight:hair,[
      [.065+Math.abs(i)*.048,0,0,x*2,.45-Math.abs(x)],
      [.27,.104,.102,x*1.36,.25],
      [.378,.098,.134,x,.06],
      [.43+.04*Math.cos(i*3),0,0,x-.12,.19]
    ],8)
  }
  for(const s of [-1,1]) {
    sculpt(face,gold,[[.025,.04,.044,s*.255,-.117],[.15,.061,.055,s*.293,-.095],
      [.28,.036,.038,s*.351,.015],[.4,0,0,s*.399,.166]],6)
  }
  return face
}

function mantle(body,cloth) {
  const collar=group(body,0,.68,.13)
  oval(collar,cloth,0,.008,-.125,.314,.124,.277)
  oval(collar,cloth,0,-.028,-.132,.326,.086,.272).rotation.z=.21
  const tails=[]
  for(const s of [-1,1]) {
    const tail=group(collar,s*.079,0,.09)
    tails.push(tail)
    const length=s<0 ? 1.4 : 1.12
    sculpt(tail,cloth,[[-length,0,0,s*.32,.4],[-length+.23,.131,.032,s*.224,.265],
      [-.66,.164,.048,s*.148,.222],[-.34,.14,.045,s*.097,.19],[0,.127,.053]])
    sculpt(tail,gold,[[-length+.099,0,0,s*.281,.39],[-length+.244,.115,.012,s*.22,.293],
      [-length+.347,0,0,s*.2,.303]],4)
  }
  return (t,moving)=>{
    tails.forEach((tail,i)=>{
      tail.rotation.x=-.16-(moving ? .78 : 0)+.09*Math.sin(t*.005+i)
      tail.rotation.z=-.25+.17*Math.sin(t*.004+i)
    })
  }
}

function knight(scene,index) {
  const cloth=index ? 0x1269bb : 0xc31836
  const aura=index ? 0x69edff : 0xff8643
  const root=group(scene)
  const body=group(root,0,1)
  const shadow=ring(scene,0x272039,.67,.67,.025)
  shadow.material.transparent=true
  shadow.material.opacity=.46
  const mark=ring(scene,aura,.82,.045,.03)
  const legs=[]
  const arms=[]
  for(const s of [-1,1]) {
    const leg=group(body,s*.135,0,s*.074)
    const knee=group(leg,0,-.48,0)
    legs.push({leg,knee})
    leg.rotation.z=s*.145
    sculpt(leg,dark,[[-.51,.081,.086],[-.31,.115,.13],[-.13,.141,.158],[.02,.109,.113]])
    sculpt(knee,steel,[[-.47,.095,.118],[-.36,.078,.092],[-.16,.114,.133],[.015,.122,.123]])
    sculpt(knee,gold,[[-.092,.121,.134],[-.05,.123,.139]])
    sculpt(knee,silver,[[-.22,0,0,0,-.113],[-.035,.123,.067,0,-.113],[.09,0,0,0,-.132]],6)
    oval(knee,dark,0,-.445,-.062,.111,.103,.203)
    oval(knee,steel,0,-.449,-.18,.116,.077,.15)
    const arm=group(body,s*.33,.507,0)
    arms.push(arm)
    arm.rotation.z=s*.21
    sculpt(arm,dark,[[-.62,.079,.072,0,-.096],[-.31,.078,.088],[0,.105,.116]])
    sculpt(arm,steel,[[-.59,.092,.102,0,-.09],[-.36,.115,.116,0,-.02],[-.276,.101,.102]])
    oval(arm,dark,0,-.661,-.112,.094,.112,.116)
    oval(arm,gold,0,-.57,-.093,.099,.034,.108)
    const plate=group(body,s*.339,.541)
    plate.rotation.z=-s*.32
    sculpt(plate,steel,[[-.149,.18,.207],[-.02,.207,.221],[.098,.145,.146],[.166,0,0,s*.09,.024]])
    sculpt(plate,gold,[[-.097,.187,.218],[-.058,.217,.238],[-.04,.213,.232]])
    sculpt(plate,silver,[[0,.185,.21],[.083,.153,.169],[.19,0,0,s*.135,.124]])
    sculpt(body,steel,[[-.59,0,0,s*.399,.25],[-.31,.154,.216,s*.293,.097],
      [-.05,.108,.175,s*.225,.02],[.065,.081,.124,s*.19,0]])
    sculpt(body,gold,[[-.48,0,0,s*.437,.18],[-.237,.031,.123,s*.412,.073],[.008,0,0,s*.301,.019]])
  }
  sculpt(body,dark,[[-.152,.283,.178],[.13,.205,.147],[.467,.306,.19],[.634,.151,.12]])
  sculpt(body,steel,[[.157,.218,.164],[.412,.333,.219],[.518,.327,.202],[.656,.172,.134]])
  for(const y of [.24,.36,.479]) {
    const w=.246+y*.175
    sculpt(body,gold,[[y,w,.147+y*.17],[y+.031,w+.012,.154+y*.17]])
  }
  sculpt(body,0x623337,[[-.036,.282,.197],[.064,.263,.188]])
  mesh(body,new T.OctahedronGeometry(.101),gold,0,.024,-.189)
  const face=head(body,index,cloth)
  const flutter=mantle(body,cloth)
  const arm=arms[1]
  const sword=group(arm,0,-.643,-.116)
  sword.rotation.order='YXZ'
  sword.rotation.z=-1.04
  const blade=group(sword)
  blade.rotation.x=-Math.PI/2
  cone(blade,dark,0,0,0,.046,.62,.046)
  mesh(blade,new T.OctahedronGeometry(.09),gold,0,-.31,0)
  sculpt(blade,silver,[[.247,.113,.051],[.487,.172,.059],[1.621,.101,.035],[2.038,0,0]],4)
  sculpt(blade,steel,[[.27,.092,.062],[.489,.108,.069],[1.537,0,0]],4)
  sculpt(blade,aura,[[.32,.035,.071],[.52,.043,.07],[1.24,0,0]],4)
  for(const s of [-1,1]) {
    sculpt(blade,gold,[[.134,.049,.053,s*.055],[.285,.169,.074,s*.131],
      [.361,.075,.051,s*.281],[.568,0,0,s*.353]],6)
  }
  mesh(blade,new T.OctahedronGeometry(.133),cloth,0,.286,0)
  const effects=skillEffects(root,scene,aura,sword)
  const bladeAngles=new T.Euler(0,0,0,'YXZ')
  const bladeRotation=new T.Quaternion()
  const target=new T.Quaternion()
  const ease=T.MathUtils.smoothstep
  let snapshot, received, linked=false
  return (p,projectiles,cyclone,t) => {
    const id=p.action
    const skill=moves[id]
    const roll=id==='roll'
    if (snapshot!==p) {
      if (id==='slash' && (snapshot?.action!==id || p.combo!==snapshot.combo))
        linked=snapshot?.action==='slash' && snapshot.queuedSlash
      snapshot=p
      received=t
    }
    const elapsed=p.elapsed+Math.min(.03,(t-received)/1000)
    const phase=skill ? Math.min(1,elapsed/skill.duration) : 0
    const {strafe,forward,jumping}=p
    const moving=!!(strafe || forward)
    const stride=moving && !jumping ? Math.sin(t*.016) : 0
    const tuck=jumping ? Math.min(1,.25+p.y*1.3) : 0
    root.position.set(p.x,p.y,p.z)
    root.rotation.y=-p.yaw
    shadow.position.set(p.x,.025,p.z)
    mark.position.set(p.x,.03,p.z)
    body.rotation.x=roll ? -phase*Math.PI*2 : p.stun ? .44 : -.17*forward-.14*tuck
    body.rotation.y=id==='storm' ? -phase*Math.PI*4 : -.36*strafe
    body.rotation.z=-strafe*.18
    if (p.cycloneTime) {
      body.rotation.y=(.65-p.cycloneTime)*Math.PI*6
      body.rotation.z=.63*Math.sin(p.cycloneTime*4.8)
    }
    body.position.y=roll ? .96 : .987+Math.abs(stride)*.07
    face.rotation.x=.033*Math.sin(t*.003)
    face.rotation.y=.32*strafe
    flutter(t,moving || roll || jumping)
    legs.forEach(({leg,knee},i)=>{
      const side=i ? 1 : -1
      const gait=-side*stride
      const step=gait*forward
      const cross=gait*strafe
      leg.rotation.z=side*(.145+.16*Math.abs(strafe))+cross*.32
      leg.rotation.x=roll ? 1.32 : .15+step*.76+Math.abs(cross)*.27+tuck*(i ? .38 : 1.05)
      knee.rotation.x=roll ? -1.72 : -.25-Math.max(0,-step)*.81-Math.abs(cross)*.48-tuck*(i ? 1.2 : .82)
    })
    const balance=Math.abs(strafe)*.32+tuck*.54
    arms[0].rotation.set(roll ? .78 : stride*forward*.5+.14,0,-.21-balance-.17*stride*strafe)
    arm.rotation.set(roll ? .9 : .22-stride*forward*.24,0,.21+balance-.17*stride*strafe,'YXZ')
    sword.rotation.set(-.48,-.94,-1.04,'YXZ')
    if (skill && !roll) {
      const guarding=id==='guard' || id==='parry' || id==='deflect'
      const flurry=id==='flurry'
      const rapid=id==='hacking' || id==='infinity'
      const heavy=id==='cleave'
      const combo=p.combo
      const overhead=heavy || (id==='slash' && combo===3)
      const backhand=id==='slash' && combo===2
      const beat=flurry || rapid ? Math.min(1,(elapsed-.18*Math.min(2,Math.floor(elapsed/.18)))/.18) : phase
      const drive=heavy ? ease(beat,.43,.81) : ease(beat,.12,flurry || rapid ? .8 : .51)
      const chained=id==='slash' && linked
      const weight=(chained ? 1 : ease(phase,0,.13))*(p.queuedSlash ? 1 : 1-ease(phase,.69,1))
      const side=backhand ? -1 : 1
      const sweep=(drive*2-1)*side
      let yaw=sweep*1.43
      let pitch=backhand ? -.48+drive*1.27 : .68-drive*1.04
      let twist=sweep*.64
      let reach=1.28+pitch*.57
      let lean=-.32*drive
      if (flurry || rapid) {
        const strike=Math.min(2,Math.floor(elapsed/.18))
        const thrust=Math.sin(beat*Math.PI)
        yaw=(strike-1)*.49*(1-thrust)+.16
        pitch=(strike-1)*.28
        reach=.56+thrust*1.18
        lean=-.14-.34*thrust
        twist=-.5+.94*thrust
      } else if (heavy) {
        pitch=1.98-2.6*drive
        yaw=.14
        twist=-.46+.88*drive
        reach=2.7-1.75*drive
        lean=.29-.98*drive
        body.position.y+=.36*Math.sin(Math.PI*Math.min(1,phase/.64))
      } else if (overhead) {
        pitch=1.61-drive*2.05
        yaw=-.3+drive*.52
        twist=yaw
        reach=1.11+pitch*.76
        lean=.23-drive*.73
      } else if (id==='rise') {
        pitch=-.67+drive*2.02
        yaw=-.72+drive*.86
        twist=yaw
        reach=.58+drive*1.94
        lean=-.5+drive*.79
        body.position.y+=weight*(drive*.46-.23)
        legs[1].leg.rotation.x+=drive*weight
      } else if (id==='cyclone') {
        const release=ease(phase,.08,.58)
        pitch=-.62+release*1.83
        yaw=-1.54+release*2.49
        twist=-1.12+release*2.12
        reach=.67+release*1.62
        lean=-.41+release*.57
        arms[0].rotation.z-=weight*.82
      } else if (id==='wave' || id==='crescent') {
        const release=ease(phase,.08,.34)
        pitch=.13
        yaw=1.85-release*3.3
        twist=.83-release*1.56
        reach=1.66
        lean=.1-.25*release
        arms[0].rotation.x+=1.26*weight
      } else if (id==='guard') {
        yaw=.21
        pitch=1.54
        reach=.98
        twist=.07
        lean=.04
      } else if (guarding) {
        twist=.28
        yaw=.94
        pitch=1.02
        reach=1.16
        lean=-.13
      } else if (id==='charge' || id==='thrust' || id==='luring') {
        twist=.34
        reach=1.75
        pitch=.04
        yaw=.08
        lean=-.55
      } else if (id==='spin' || id==='halfmoon') {
        const release=ease(phase,.07,.34)
        twist=.88-1.85*release
        reach=1.5
        pitch=.92-release*1.12
        yaw=1.21-release*2.68
        lean=-.27
        body.position.y-=.2*weight
        arms[0].rotation.z-=release*.81*weight
      } else if (id==='storm') {
        twist=0
        reach=1.15+phase*.97
        pitch=-.26+phase*.95
        yaw=-1.48
        lean=-.13
        body.position.y+=.34*Math.sin(phase*Math.PI)
        legs[0].knee.rotation.x-=weight*.95
      }
      if (chained) {
        const from=combo===2 ? 1.43 : combo===3 ? -1.43 : .22
        const ready=ease(phase,0,.16)
        yaw=T.MathUtils.lerp(from,yaw,ready)
        pitch=T.MathUtils.lerp(combo===2 ? -.36 : combo===3 ? .79 : -.44,pitch,ready)
        twist=T.MathUtils.lerp(combo===1 ? .22 : from*.45,twist,ready)
      }
      body.rotation.x+=lean*weight
      body.rotation.y+=twist*weight
      body.rotation.z=-twist*.22*weight
      body.position.y-=weight*(overhead ? .16 : .085)
      face.rotation.y=-twist*.7*weight
      arms[0].rotation.x+=(guarding || overhead ? reach : -.73)*weight
      arms[0].rotation.z-=.52*weight
      arm.rotation.x+=(reach-arm.rotation.x)*weight
      arm.rotation.y=(yaw*.45+.23)*weight
      legs[backhand?1:0].leg.rotation.x+=.51*weight
      legs[backhand?1:0].knee.rotation.x-=.42*weight
      // Aim in fighter space so shoulder and torso rotation don't double the blade arc.
      bladeAngles.set(pitch,yaw,overhead ? 0 : -.82+pitch)
      target.multiplyQuaternions(body.quaternion,arm.quaternion).invert()
      target.multiply(bladeRotation.setFromEuler(bladeAngles))
      sword.quaternion.slerp(target,weight)
    }
    effects(p,projectiles,cyclone,t,phase)
  }
}

export function createArena(canvas) {
  const renderer=new T.WebGLRenderer({canvas,context:canvas.getContext('webgl2')})
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(58,1,.08,200)
  const pillars=environment(scene)
  const position=new T.Vector3()
  const models=[knight(scene,0),knight(scene,1)]
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
    renderer.setSize(innerWidth,innerHeight,false)
    camera.aspect=innerWidth/innerHeight
    camera.updateProjectionMatrix()
  }
  window.addEventListener('resize',resize)
  function draw(game,seat,yaw,pitch,t) {
    models.forEach((drawModel,i)=>{
      const projectiles=game.waves.filter(w=>w.i===i)
      const cyclone=projectiles.find(w=>w.id==='cyclone')
      const rival=game.players[1-i]
      drawModel(game.players[i],projectiles,cyclone || (rival.cycloneTime ? rival : null),t)
    })
    const me=game.players[seat]
    const distance=6.4*Math.cos(pitch)
    const height=1.5+me.y*.55
    camera.position.set(me.x-Math.sin(yaw)*distance+Math.cos(yaw)*1.25,
      height+6.4*Math.sin(pitch),me.z+Math.cos(yaw)*distance+Math.sin(yaw)*1.25)
    camera.lookAt(me.x+Math.sin(yaw)*2.4,height,me.z-Math.cos(yaw)*2.4)
    for (const pillar of pillars)
      pillar.visible=pillar.getWorldPosition(position).distanceTo(camera.position)>7.5
    renderer.render(scene,camera)
  }
  return { resize,draw }
}
