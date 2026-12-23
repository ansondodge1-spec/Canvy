import * as THREE from 'three'
import type { Look } from './look'
import { COLORS } from './look'
import { SKILLS } from './skills'

export type Phase = 'menu' | 'playing' | 'paused' | 'over'
export type WeaponId = 'blade' | 'bow' | 'spear' | 'hammer'
export type SkillState = { points: number; owned: string[] }
export type Summary = { score: number; wave: number; kills: number }
export const WEAPONS: ReadonlyArray<{ id: WeaponId; title: string; description: string }> = [
  { id: 'blade', title: 'Energy blade', description: 'Fast close-range strikes' },
  { id: 'bow', title: 'Recurve bow', description: 'Accurate ranged shots' },
  { id: 'spear', title: 'Lancer spear', description: 'Long-reaching thrusts' },
  { id: 'hammer', title: 'Siege hammer', description: 'Slow, powerful blows' },
]
export type Hud = {
  wave:number; score:number; hp:number; maxHp:number; dash:number; left:number; kills:number; points:number;
  nearBot:boolean; onPlatform:boolean; canLeave:boolean; lift:number; weapon:WeaponId; weapons:WeaponId[]; nearPaint:boolean
}
export type EngineEvents = {
  onPhase:(phase:Phase)=>void; onPaint:()=>void; onLook:(look:Look)=>void; onHud:(hud:Hud)=>void;
  onSkills:(state:SkillState)=>void; onTree:()=>void; onOver:(summary:Summary)=>void;
  onLock:(locked:boolean)=>void; onNoLock:()=>void; onHit:(hit:boolean)=>void; onHurt:()=>void; onCommentary:(speaker:string,line:string)=>void
}
export type Engine = {
  begin:()=>void; buy:(id:string)=>void; openTree:()=>void; openPaint:()=>void; closeTree:()=>void;
  setLook:(look:Look)=>void; lock:()=>void; setTouch:(enabled:boolean)=>void; touchMove:(x:number,y:number)=>void;
  touchLook:(dx:number,dy:number)=>void; touchAction:(action:'swing'|'dash'|'jump'|'weapon')=>void;
  setWeapon:(weapon:WeaponId)=>void; unlock:()=>void; dispose:()=>void
}

type Bot = { mesh:THREE.Group; hp:number; maxHp:number; speed:number; hitAt:number }
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n))

export function createEngine(canvas:HTMLCanvasElement, container:HTMLElement, ev:EngineEvents):Engine {
  const scene=new THREE.Scene()
  scene.background=new THREE.Color(0x080d18)
  scene.fog=new THREE.Fog(0x080d18,22,62)
  const camera=new THREE.PerspectiveCamera(76,1,0.1,120)
  camera.position.set(0,2.1,8)
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false})
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=THREE.PCFSoftShadowMap
  renderer.toneMapping=THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.05
  const hemi=new THREE.HemisphereLight(0x9ebcff,0x17121b,.8); scene.add(hemi)
  const key=new THREE.DirectionalLight(0xffd6a0,1.25); key.position.set(8,16,6); key.castShadow=true; key.shadow.mapSize.set(1024,1024); scene.add(key)
  const arena=new THREE.Group(); scene.add(arena)
  const floor=new THREE.Mesh(new THREE.CylinderGeometry(17,17,1,64),new THREE.MeshStandardMaterial({color:0x202a38,metalness:.65,roughness:.65}))
  floor.position.y=-.55; floor.receiveShadow=true; arena.add(floor)
  const inner=new THREE.Mesh(new THREE.CylinderGeometry(15.5,15.5,.08,64),new THREE.MeshStandardMaterial({color:0x303c4d,metalness:.35,roughness:.8}))
  inner.position.y=-.01; arena.add(inner)
  const grid=new THREE.GridHelper(30,30,0x52718d,0x26384c); grid.position.y=.045; arena.add(grid)
  const wallMat=new THREE.MeshStandardMaterial({color:0x35475d,metalness:.6,roughness:.45})
  for(let i=0;i<32;i++){const a=i/32*Math.PI*2;const p=new THREE.Mesh(new THREE.BoxGeometry(1.2,3,.8),wallMat);p.position.set(Math.cos(a)*16,1,Math.sin(a)*16);p.lookAt(0,1,0);p.castShadow=true;arena.add(p)}
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2;const light=new THREE.PointLight(0x4aaaff,5,9,2);light.position.set(Math.cos(a)*13,4,Math.sin(a)*13);scene.add(light)}
  const player={hp:100,maxHp:100,score:0,kills:0,wave:0,points:0,dash:100,weapon:'blade' as WeaponId,look:{color:'ember',model:'standard'} as Look}
  const owned:string[]=[]
  const bots:Bot[]=[]
  const keys=new Set<string>()
  const clock=new THREE.Clock()
  let phase:Phase='menu',running=true,locked=false,touch=false,moveX=0,moveY=0,lookX=0,lookY=0,velY=0,onGround=true,lastAttack=0,lastDash=0,lastHud=0,lastRegen=0,spawnTimer=0,invulnerable=0,lift=5,paintOpen=false,treeOpen=false
  const eye=new THREE.Vector3(); const forward=new THREE.Vector3(); const right=new THREE.Vector3()
  const elevator=new THREE.Mesh(new THREE.CylinderGeometry(2.3,2.3,.45,32),new THREE.MeshStandardMaterial({color:0x4e6d87,metalness:.75,roughness:.35,emissive:0x102638}));elevator.position.set(0,5,0);elevator.castShadow=true;scene.add(elevator)
  const upgradeBot=new THREE.Group();upgradeBot.position.set(2,0,8);scene.add(upgradeBot)
  const vendorBody=new THREE.Mesh(new THREE.BoxGeometry(.8,1.05,.6),new THREE.MeshStandardMaterial({color:0x9b7835,metalness:.7,roughness:.35}));vendorBody.position.y=.85;upgradeBot.add(vendorBody)
  const vendorHead=new THREE.Mesh(new THREE.BoxGeometry(.65,.4,.55),new THREE.MeshStandardMaterial({color:0x536d82,metalness:.7,emissive:0x102c40}));vendorHead.position.y=1.58;upgradeBot.add(vendorHead)
  const vendorEye=new THREE.Mesh(new THREE.BoxGeometry(.28,.07,.05),new THREE.MeshBasicMaterial({color:0xffc45e}));vendorEye.position.set(0,1.6,-.29);upgradeBot.add(vendorEye)
  const vendorLamp=new THREE.PointLight(0xffb84a,2.5,5);vendorLamp.position.set(0,2.1,0);upgradeBot.add(vendorLamp)
  const upgradePad=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.1,.12,24),new THREE.MeshStandardMaterial({color:0x263d52,metalness:.6,emissive:0x142c3f}));upgradePad.position.set(2,.08,8);scene.add(upgradePad)
  const weaponMeshes=new THREE.Group(); camera.add(weaponMeshes); scene.add(camera)
  const weaponMat=new THREE.MeshStandardMaterial({color:0xb9d8ef,metalness:.85,roughness:.22,emissive:0x15334a})
  const blade=new THREE.Mesh(new THREE.BoxGeometry(.09,.85,.12),weaponMat); blade.position.set(.42,-.28,-.65); blade.rotation.z=-.25; weaponMeshes.add(blade)
  const bow=new THREE.Group()
  const bowCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,-.36,0),new THREE.Vector3(.15,-.25,0),new THREE.Vector3(.22,0,0),new THREE.Vector3(.15,.25,0),new THREE.Vector3(0,.36,0)])
  const bowArc=new THREE.Mesh(new THREE.TubeGeometry(bowCurve,28,.035,8,false),new THREE.MeshStandardMaterial({color:0x9c7040,metalness:.72,roughness:.3}))
  bow.add(bowArc)
  const bowString=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,-.36,.025),new THREE.Vector3(0,.36,.025)]),new THREE.LineBasicMaterial({color:0xd7e6ef}))
  bow.add(bowString)
  const bowGrip=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.16,8),new THREE.MeshStandardMaterial({color:0x4b3323,metalness:.3}))
  bowGrip.position.set(.18,0,0);bowGrip.rotation.z=Math.PI/2;bow.add(bowGrip)
bow.position.set(.42,-.22,-.65);weaponMeshes.add(bow)
  const spear=new THREE.Mesh(new THREE.CylinderGeometry(.035,.045,.95,8),new THREE.MeshStandardMaterial({color:0x92734c,metalness:.65}));spear.position.set(.42,-.25,-.7);spear.rotation.x=-.2;weaponMeshes.add(spear)
  const hammer=new THREE.Group();const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.035,.04,.8,8),new THREE.MeshStandardMaterial({color:0x806143}));const head=new THREE.Mesh(new THREE.BoxGeometry(.42,.25,.25),new THREE.MeshStandardMaterial({color:0x687b90,metalness:.8}));head.position.y=.4;hammer.add(shaft,head);hammer.position.set(.42,-.28,-.7);hammer.rotation.z=-.2;weaponMeshes.add(hammer)
  const armsMat=new THREE.MeshStandardMaterial({color:0x7a4a24,metalness:.6,roughness:.4,emissive:0x201008})
  const leftArm=new THREE.Mesh(new THREE.BoxGeometry(.22,.42,.34),armsMat);leftArm.position.set(-.62,-.53,-.62);camera.add(leftArm)
  const rightArm=new THREE.Mesh(new THREE.BoxGeometry(.22,.42,.34),armsMat);rightArm.position.set(.62,-.53,-.62);camera.add(rightArm)
  const refreshWeapon=()=>{blade.visible=player.weapon==='blade';bow.visible=player.weapon==='bow';spear.visible=player.weapon==='spear';hammer.visible=player.weapon==='hammer'}
  refreshWeapon()
  function makeBot():Bot{
    const group=new THREE.Group()
    const body=new THREE.Mesh(new THREE.BoxGeometry(.9,1.15,.65),new THREE.MeshStandardMaterial({color:0x8b3f3b,metalness:.55,roughness:.45,emissive:0x250707}))
    body.position.y=.9;body.castShadow=true;group.add(body)
    const head=new THREE.Mesh(new THREE.BoxGeometry(.62,.38,.55),new THREE.MeshStandardMaterial({color:0x596d7e,metalness:.7}))
    head.position.y=1.7;head.castShadow=true;group.add(head)
    const eyeMat=new THREE.MeshBasicMaterial({color:0xff3b30})
    for(const x of [-.17,.17]){const e=new THREE.Mesh(new THREE.BoxGeometry(.1,.07,.04),eyeMat);e.position.set(x,1.72,-.29);group.add(e)}
    for(const x of [-.58,.58]){const arm=new THREE.Mesh(new THREE.BoxGeometry(.22,.8,.25),body.material);arm.position.set(x,1,.02);group.add(arm)}
    group.position.set((Math.random()-.5)*20,0,-12-Math.random()*7);scene.add(group)
    return {mesh:group,hp:35+player.wave*7,maxHp:35+player.wave*7,speed:1.2+Math.random()*.6+player.wave*.08,hitAt:0}
  }
  function sayCommentary(){const a=['That robot just walked into a bad career choice.','I have seen shopping carts with better steering.','Somebody tell that bot the match started.','The arena floor is undefeated. So far.'];const b=['A bold strategy. Not a good one, but bold.','That was almost impressive. Almost.','Our repair crew is going to need a vacation.','The champion is making scrap metal look easy.'];ev.onCommentary(Math.random()>.5?'BOLT':'SPARK',(Math.random()>.5?a:b)[Math.floor(Math.random()*4)])}
  function spawnWave(){player.wave++;if(owned.includes('hull2'))player.hp=Math.min(player.maxHp,player.hp+25);if(owned.includes('hull7'))player.hp=Math.min(player.maxHp,player.hp+30);sayCommentary();const count=Math.min(3+player.wave,12);for(let i=0;i<count;i++)bots.push(makeBot());spawnTimer=0;emitHud()}
  function emitHud(){ev.onHud({wave:player.wave,score:player.score,hp:player.hp,maxHp:player.maxHp,dash:player.dash,left:bots.length,kills:player.kills,points:player.points,nearBot:bots.some(b=>b.mesh.position.distanceTo(camera.position)<3),onPlatform:Math.hypot(camera.position.x,camera.position.z)<2.5&&lift<=0,canLeave:true,lift,weapon:player.weapon,weapons:WEAPONS.map(w=>w.id),nearPaint:camera.position.distanceTo(upgradeBot.position)<3})}
  function emitSkills(){ev.onSkills({points:player.points,owned:[...owned]})}
  function endGame(){phase='over';ev.onPhase(phase);ev.onOver({score:player.score,wave:player.wave,kills:player.kills});document.exitPointerLock?.()}
  function damagePlayer(amount:number){if(performance.now()<invulnerable)return;if(owned.includes('hull3'))amount*=.75;if(owned.includes('hull6'))amount*=.85;player.hp=Math.max(0,player.hp-amount);invulnerable=performance.now()+650;ev.onHurt();if(player.hp<=0)endGame()}
  function attack(){const now=performance.now();const baseDelay=player.weapon==='hammer'?850:player.weapon==='bow'?500:player.weapon==='spear'?520:360;const speedBoost=player.weapon==='blade'&&owned.includes('blade3')?1.25:player.weapon==='bow'?(owned.includes('bow2')?1.35:1)*(owned.includes('bow5')?1.25:1):player.weapon==='spear'?(owned.includes('spear3')?1.3:1)*(owned.includes('spear8')?1.3:1):player.weapon==='hammer'&&owned.includes('hammer6')?1.25:1;const delay=baseDelay/speedBoost;if(now-lastAttack<delay)return;lastAttack=now
    camera.getWorldDirection(forward)
    if(player.weapon==='bow'){const origin=camera.position.clone();const ray=new THREE.Raycaster(origin,forward,0,28);const hits=ray.intersectObjects(bots.flatMap(b=>b.mesh.children),true);if(hits.length){let node:THREE.Object3D|null=hits[0].object;while(node&& !bots.some(b=>b.mesh===node))node=node.parent;const target=bots.find(b=>b.mesh===node);if(target)hurtBot(target,12+bonus('bow'))}return}
    let hit=false
    for(const b of bots){const delta=b.mesh.position.clone().sub(camera.position);const dist=delta.length();delta.normalize();const reach=player.weapon==='spear'?4.2+(owned.includes('spear2')?1.2:0)+(owned.includes('spear7')?1.5:0):player.weapon==='hammer'?3.2+(owned.includes('hammer7')?1:0):2.5+(owned.includes('blade2')?.6:0)+(owned.includes('blade7')?.8:0);if(dist<reach&&delta.dot(forward)>.55){let damage=(player.weapon==='hammer'?24:player.weapon==='spear'?15:13)+bonus(player.weapon);if(player.weapon==='blade'&&owned.includes('blade4')&&Math.random()<.25)damage*=owned.includes('blade9')?3:2;if(owned.includes('elem1'))damage+=2;if(owned.includes('elem2'))damage+=2;hurtBot(b,damage);hit=true}}
    ev.onHit(hit)
    const active=player.weapon==='blade'?blade:player.weapon==='spear'?spear:hammer;active.rotation.x=-.8;setTimeout(()=>{if(active)active.rotation.x=0},120)
  }
  function bonus(branch:string){return owned.filter(id=>id.startsWith(branch)).length*2+(owned.includes('blade8')?1:0)}
  function hurtBot(b:Bot,amount:number){b.hp-=amount;if(b.hp<=0){scene.remove(b.mesh);const i=bots.indexOf(b);if(i>=0)bots.splice(i,1);player.kills++;player.score+=100;player.points++;if(player.kills%2===0)sayCommentary();emitSkills()} }
  function doDash(){const now=performance.now();if(player.dash<35||now-lastDash<(owned.includes('rig2')?160:250))return;lastDash=now;player.dash-=35;camera.getWorldDirection(forward);camera.position.addScaledVector(forward,2.8);camera.position.y=Math.max(1.7,camera.position.y)}
  function onKeyDown(e:KeyboardEvent){keys.add(e.code);if(e.code==='KeyE'&&camera.position.distanceTo(upgradeBot.position)<3.2){treeOpen=true;ev.onTree();document.exitPointerLock?.();return}if(e.code==='Space'){e.preventDefault();if(onGround){velY=7;onGround=false}}if(e.code==='KeyF')attack();if(e.code==='ShiftLeft'||e.code==='ShiftRight')doDash();if(e.code==='KeyQ')cycleWeapon();if(e.code==='Escape'&&phase==='playing'){phase='paused';ev.onPhase(phase)}}
  function onKeyUp(e:KeyboardEvent){keys.delete(e.code)}
  function cycleWeapon(){const ids=WEAPONS.map(w=>w.id);player.weapon=ids[(ids.indexOf(player.weapon)+1)%ids.length];refreshWeapon();emitHud()}
  function onMouseMove(e:MouseEvent){if(!locked||phase!=='playing')return;camera.rotation.order='YXZ';camera.rotation.y-=e.movementX*.0022;camera.rotation.x=clamp(camera.rotation.x-e.movementY*.0022,-1.35,1.35)}
  function onPointerChange(){locked=document.pointerLockElement===canvas;ev.onLock(locked);if(!locked&&phase==='playing'&&!touch){phase='paused';ev.onPhase(phase)}}
  function resize(){const w=container.clientWidth||innerWidth,h=container.clientHeight||innerHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false)}
  function update(dt:number){if(phase!=='playing')return
    const speed=owned.includes('rig1')?7.8:6.8
    let x=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+moveX
    let z=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-moveY
    const len=Math.hypot(x,z)||1;x/=len;z/=len
    forward.set(-Math.sin(camera.rotation.y),0,-Math.cos(camera.rotation.y));right.set(Math.cos(camera.rotation.y),0,-Math.sin(camera.rotation.y))
    camera.position.addScaledVector(forward,z*speed*dt);camera.position.addScaledVector(right,x*speed*dt)
    const radius=Math.hypot(camera.position.x,camera.position.z);if(radius>14.4){camera.position.x*=14.4/radius;camera.position.z*=14.4/radius}
    if(!onGround){velY-=18*dt;camera.position.y+=velY*dt;if(camera.position.y<=1.7){camera.position.y=1.7;velY=0;onGround=true}}
    player.dash=Math.min(100,player.dash+12*dt)
    const now=performance.now()
    for(const b of [...bots]){const dir=camera.position.clone().sub(b.mesh.position);dir.y=0;const d=dir.length();if(d>1.45){dir.normalize();b.mesh.position.addScaledVector(dir,b.speed*dt);b.mesh.lookAt(camera.position.x,0,camera.position.z)}else if(now-b.hitAt>1000){b.hitAt=now;damagePlayer(8+player.wave)}}
    if(lift>0&&camera.position.distanceTo(new THREE.Vector3(0,0,0))<2.5){lift=Math.max(0,lift-dt*2.2);elevator.position.y=lift}
    if(bots.length===0){spawnTimer+=dt;if(spawnTimer>2.5)spawnWave()}
    if(now-lastHud>150){lastHud=now;emitHud()}
  }
  function frame(){if(!running)return;const dt=Math.min(clock.getDelta(),.04);update(dt);renderer.render(scene,camera);requestAnimationFrame(frame)}
  canvas.addEventListener('click',()=>{if(phase==='playing'&&!touch)canvas.requestPointerLock?.()})
  window.addEventListener('keydown',onKeyDown);window.addEventListener('keyup',onKeyUp);window.addEventListener('mousemove',onMouseMove);document.addEventListener('pointerlockchange',onPointerChange);window.addEventListener('resize',resize)
  resize();requestAnimationFrame(frame)
  return {
    begin(){if(phase==='over'){player.hp=player.maxHp;player.score=0;player.kills=0;player.wave=0;player.points=0;owned.length=0;bots.splice(0).forEach(b=>scene.remove(b.mesh));emitSkills()}phase='playing';ev.onPhase(phase);if(!touch)canvas.requestPointerLock?.();if(!player.wave)spawnWave()},
    buy(id){const s=SKILLS.find(x=>x.id===id);if(!s||owned.includes(id)||player.points<=0||!s.requires.every(r=>owned.includes(r)))return;owned.push(id);player.points--;if(id==='hull1'){player.maxHp+=30;player.hp=player.maxHp}if(id==='hull5'){player.maxHp+=40;player.hp=player.maxHp}if(id==='hull7')player.hp=Math.min(player.maxHp,player.hp+30);if(id==='hull2')player.hp=Math.min(player.maxHp,player.hp+25);emitSkills();emitHud()},
    openTree(){treeOpen=true;ev.onTree();document.exitPointerLock?.()},
    openPaint(){paintOpen=true;ev.onPaint();document.exitPointerLock?.()},
    closeTree(){treeOpen=false;paintOpen=false;if(phase==='playing'&&!touch)canvas.requestPointerLock?.()},
    setLook(look){player.look=look;const c=COLORS.find(x=>x.id===look.color)||COLORS[0];(blade.material as THREE.MeshStandardMaterial).color.setHex(c.glow);armsMat.color.setHex(c.body);armsMat.emissive.setHex(c.glow).multiplyScalar(.035);const scale=look.model==='titan'||look.model==='heavy'||look.model==='guardian'?1.3:(look.model==='scout'||look.model==='slim') ? .78 : look.model==='spiked' ? 1.08 : 1;leftArm.scale.set(scale,scale,scale);rightArm.scale.set(scale,scale,scale);ev.onLook(look)},
    lock(){canvas.requestPointerLock?.()},setTouch(v){touch=v},touchMove(x,y){moveX=clamp(x,-1,1);moveY=clamp(y,-1,1)},touchLook(dx,dy){camera.rotation.order='YXZ';camera.rotation.y-=dx*.004;camera.rotation.x=clamp(camera.rotation.x-dy*.004,-1.35,1.35)},touchAction(a){if(a==='swing')attack();if(a==='dash')doDash();if(a==='jump'&&onGround){velY=7;onGround=false}if(a==='weapon')cycleWeapon()},setWeapon(w){player.weapon=w;refreshWeapon();emitHud()},unlock(){if(phase==='paused'){phase='playing';ev.onPhase(phase);if(!touch)canvas.requestPointerLock?.()}},dispose(){running=false;document.exitPointerLock?.();window.removeEventListener('keydown',onKeyDown);window.removeEventListener('keyup',onKeyUp);window.removeEventListener('mousemove',onMouseMove);document.removeEventListener('pointerlockchange',onPointerChange);window.removeEventListener('resize',resize);renderer.dispose()}
  }
}
