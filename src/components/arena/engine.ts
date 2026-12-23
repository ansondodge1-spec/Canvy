import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { SKILLS, anyAvailable, isAvailable } from '#/components/arena/skills.ts'
import { COLORS, DEFAULT_LOOK } from '#/components/arena/look.ts'
import type { ColorId, Look, ModelId } from '#/components/arena/look.ts'

export type Phase = 'menu' | 'playing' | 'transit' | 'basement' | 'over'

export type SkillState = { points: number; owned: Array<string> }

export type WeaponId = 'sword' | 'bow' | 'spear' | 'hammer'

export const WEAPONS: ReadonlyArray<{ id: WeaponId; title: string }> = [
  { id: 'sword', title: 'Sword' },
  { id: 'bow', title: 'Bow' },
  { id: 'spear', title: 'Spear' },
  { id: 'hammer', title: 'Hammer' },
]

export type Hud = {
  wave: number
  score: number
  hp: number
  maxHp: number
  dash: number
  left: number
  kills: number
  points: number
  nearBot: boolean
  onPlatform: boolean
  canLeave: boolean
  lift: 'down' | 'up' | 'none'
  weapon: WeaponId
  weapons: Array<WeaponId>
  nearPaint: boolean
}

export type Summary = { score: number; wave: number; kills: number }

export type EngineEvents = {
  onPhase: (phase: Phase) => void
  onHud: (hud: Hud) => void
  onSkills: (state: SkillState) => void
  onTree: () => void
  onPaint: () => void
  onLook: (look: Look) => void
  onOver: (summary: Summary) => void
  onLock: (locked: boolean) => void
  onNoLock: () => void
  onHit: (kill: boolean) => void
  onHurt: () => void
}

export type Engine = {
  begin: () => void
  buy: (id: string) => void
  openTree: () => void
  openPaint: () => void
  setLook: (look: Look) => void
  closeTree: () => void
  lock: () => void
  setTouch: (on: boolean) => void
  touchMove: (x: number, y: number) => void
  touchLook: (dx: number, dy: number) => void
  touchAction: (action: 'swing' | 'dash' | 'jump' | 'weapon') => void
  setWeapon: (id: WeaponId) => void
  unlock: () => void
  dispose: () => void
}

type Stats = {
  damage: number
  reach: number
  speed: number
  swingTime: number
  maxHp: number
  dmgTaken: number
  crit: number
  dashCd: number
  jumps: number
  ram: boolean
  waveHeal: number
  regen: number
  weapons: Array<WeaponId>
  bowRate: number
  pierce: boolean
  twin: boolean
  triple: boolean
  explosive: boolean
  hammerReach: number
  spearReach: number
  spearRate: number
  spearDmg: number
  hammerDmg: number
  hammerAround: boolean
  quake: boolean
}

function baseStats(): Stats {
  return {
    damage: 1,
    reach: 3.1,
    speed: 6.5,
    swingTime: 0.5,
    maxHp: 100,
    dmgTaken: 1,
    crit: 0,
    dashCd: 1.2,
    jumps: 1,
    ram: false,
    waveHeal: 25,
    regen: 0,
    weapons: ['sword'],
    bowRate: 1,
    pierce: false,
    twin: false,
    triple: false,
    explosive: false,
    hammerReach: 0,
    spearReach: 0,
    spearRate: 1,
    spearDmg: 0,
    hammerDmg: 2,
    hammerAround: false,
    quake: false,
  }
}

type Kind = 'grunt' | 'runner' | 'brute' | 'spearman' | 'archer'

type KindConfig = {
  color: number
  glow: number
  scale: number
  speed: number
  dmg: number
  windup: number
  score: number
  reach?: number
}

const KINDS: Record<Kind, KindConfig> = {
  grunt: {
    color: 0x4b4f5a,
    glow: 0xff3b30,
    scale: 1,
    speed: 3.2,
    dmg: 10,
    windup: 0.55,
    score: 10,
  },
  runner: {
    color: 0x2b3f4a,
    glow: 0x22d3ee,
    scale: 0.85,
    speed: 5.4,
    dmg: 7,
    windup: 0.4,
    score: 15,
  },
  brute: {
    color: 0x4a3560,
    glow: 0xc084fc,
    scale: 1.5,
    speed: 2.1,
    dmg: 22,
    windup: 0.85,
    score: 50,
  },
  spearman: {
    color: 0x2f4a3a,
    glow: 0xfacc15,
    scale: 1.05,
    speed: 3,
    dmg: 12,
    windup: 0.6,
    score: 20,
    reach: 1.7,
  },
  archer: {
    color: 0x3b3a52,
    glow: 0xf472b6,
    scale: 0.95,
    speed: 2.6,
    dmg: 9,
    windup: 0.9,
    score: 25,
  },
}

type Enemy = {
  kind: Kind
  group: THREE.Group
  bodyMat: THREE.MeshStandardMaterial
  glowMat: THREE.MeshBasicMaterial
  armR: THREE.Group
  armL: THREE.Group
  legL: THREE.Group
  legR: THREE.Group
  hp: number
  maxHp: number
  radius: number
  scale: number
  vx: number
  vz: number
  windup: number
  strike: number
  cooldown: number
  flash: number
  walk: number
  hitId: number
  burn: number
  burnTick: number
  poison: number
  poisonTick: number
}

type Particle = {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  life: number
  max: number
}

type Debris = {
  mesh: THREE.Mesh
  vx: number
  vy: number
  vz: number
  sx: number
  sy: number
  life: number
}

type Pose = {
  x: number
  y: number
  z: number
  rx: number
  ry: number
  rz: number
}

const ARENA_R = 26
const PLAY_R = 23
const MAX_PARTICLES = 500
const PLAT_R = 4.55
const SHAFT_R = 4.65
const HOLE_R = 4.5
const CEIL_Y = -5.5
const ROOM_R = 11
const DOWN_Y = -11
const ROOM_FLOOR_Y = -11.12
const BOT_Z = -7
const PAINT_X = -7.4
const PAINT_Z = -1.6
const MANNEQUIN_X = -7.4
const MANNEQUIN_Z = 3.4
const GATE_ANGLES = [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2]

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

function clamp01(t: number) {
  return Math.min(1, Math.max(0, t))
}

function easeOut(t: number) {
  return 1 - (1 - t) * (1 - t) * (1 - t)
}

function mixPose(a: Pose, b: Pose, t: number): Pose {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    z: lerp(a.z, b.z, t),
    rx: lerp(a.rx, b.rx, t),
    ry: lerp(a.ry, b.ry, t),
    rz: lerp(a.rz, b.rz, t),
  }
}

const POSE_IDLE: Pose = {
  x: 0.36,
  y: -0.34,
  z: -0.62,
  rx: -0.45,
  ry: 0,
  rz: 0.28,
}
const POSE_RAISED: Pose = {
  x: 0.52,
  y: -0.18,
  z: -0.5,
  rx: -0.1,
  ry: 0.3,
  rz: -0.75,
}
const POSE_STRUCK: Pose = {
  x: -0.18,
  y: -0.46,
  z: -0.82,
  rx: -1.15,
  ry: -0.6,
  rz: 1.5,
}

function makeFloorTexture() {
  const size = 1024
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const x = c.getContext('2d')
  if (x !== null) {
    x.fillStyle = '#1d212a'
    x.fillRect(0, 0, size, size)
    for (let i = 0; i < 14000; i += 1) {
      const v = 22 + Math.random() * 34
      x.fillStyle = `rgba(${v + 8},${v + 12},${v + 22},0.45)`
      x.fillRect(Math.random() * size, Math.random() * size, 2, 2)
    }
    for (let i = 0; i < 90; i += 1) {
      x.strokeStyle = `rgba(150,160,175,${0.03 + Math.random() * 0.07})`
      x.lineWidth = 1
      x.beginPath()
      const sx = Math.random() * size
      const sy = Math.random() * size
      x.moveTo(sx, sy)
      x.lineTo(
        sx + (Math.random() - 0.5) * 160,
        sy + (Math.random() - 0.5) * 160,
      )
      x.stroke()
    }
    x.strokeStyle = '#06070a'
    x.lineWidth = 8
    for (let i = 0; i <= 4; i += 1) {
      const p = (i * size) / 4
      x.beginPath()
      x.moveTo(p, 0)
      x.lineTo(p, size)
      x.stroke()
      x.beginPath()
      x.moveTo(0, p)
      x.lineTo(size, p)
      x.stroke()
    }
    x.strokeStyle = 'rgba(255,255,255,0.06)'
    x.lineWidth = 2
    for (let i = 0; i < 4; i += 1) {
      for (let j = 0; j < 4; j += 1) {
        x.strokeRect(i * 256 + 14, j * 256 + 14, 228, 228)
        x.fillStyle = '#0b0d11'
        for (const [ox, oy] of [
          [26, 26],
          [230, 26],
          [26, 230],
          [230, 230],
        ] as const) {
          x.beginPath()
          x.arc(i * 256 + ox, j * 256 + oy, 5, 0, Math.PI * 2)
          x.fill()
        }
      }
    }
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = THREE.RepeatWrapping
  t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

export function createEngine(
  canvas: HTMLCanvasElement,
  container: HTMLElement,
  ev: EngineEvents,
): Engine {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x05060a)
  scene.fog = new THREE.FogExp2(0x080a10, 0.026)
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.4

  const camera = new THREE.PerspectiveCamera(78, 16 / 9, 0.05, 160)
  camera.rotation.order = 'YXZ'
  scene.add(camera)

  const composer = new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene, camera))
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.42, 0.55, 0.92)
  composer.addPass(bloom)
  composer.addPass(new OutputPass())

  // ---------- Lights ----------
  scene.add(new THREE.HemisphereLight(0x5b6b8c, 0x1a120c, 0.7))
  const key = new THREE.DirectionalLight(0xffe0c0, 2.4)
  key.position.set(9, 22, 7)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  key.shadow.camera.left = -28
  key.shadow.camera.right = 28
  key.shadow.camera.top = 28
  key.shadow.camera.bottom = -28
  key.shadow.camera.near = 1
  key.shadow.camera.far = 60
  key.shadow.bias = -0.0004
  key.shadow.normalBias = 0.04
  scene.add(key)
  const warm = new THREE.PointLight(0xff7a1a, 42, 36, 2)
  warm.position.set(-13, 3.2, -4)
  scene.add(warm)
  const cool = new THREE.PointLight(0x2bb6ff, 42, 36, 2)
  cool.position.set(13, 3.2, 4)
  scene.add(cool)

  // ---------- Arena ----------
  const floorTex = makeFloorTexture()
  floorTex.repeat.set(9, 9)
  const floorMat = new THREE.MeshPhysicalMaterial({
    map: floorTex,
    bumpMap: floorTex,
    bumpScale: 1.4,
    roughness: 0.5,
    metalness: 0.75,
    clearcoat: 0.35,
    clearcoatRoughness: 0.4,
  })
  const floor = new THREE.Mesh(
    new THREE.RingGeometry(HOLE_R, ARENA_R, 96).rotateX(-Math.PI / 2),
    floorMat,
  )
  floor.receiveShadow = true
  scene.add(floor)

  const glowColor = (hex: number, k: number) =>
    new THREE.Color(hex).multiplyScalar(k)
  const orangeGlow = new THREE.MeshBasicMaterial({
    color: glowColor(0xff7a1a, 3),
    toneMapped: false,
  })
  const cyanGlow = new THREE.MeshBasicMaterial({
    color: glowColor(0x2bb6ff, 3),
    toneMapped: false,
  })

  for (const [inner, outer, mat] of [
    [5, 5.16, orangeGlow],
    [11.5, 11.6, cyanGlow],
    [PLAY_R - 0.2, PLAY_R, orangeGlow],
  ] as const) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(inner, outer, 128).rotateX(-Math.PI / 2),
      mat,
    )
    ring.position.y = 0.02
    scene.add(ring)
  }
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.01, 6.3),
      cyanGlow,
    )
    spoke.position.set(Math.sin(a) * 8.3, 0.02, Math.cos(a) * 8.3)
    spoke.rotation.y = a
    scene.add(spoke)
  }

  const wallTex = floorTex.clone()
  wallTex.needsUpdate = true
  wallTex.repeat.set(26, 1.6)
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    bumpMap: wallTex,
    bumpScale: 1,
    color: 0x9aa0ad,
    metalness: 0.85,
    roughness: 0.5,
    side: THREE.BackSide,
  })
  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(ARENA_R, ARENA_R, 6, 96, 1, true),
    wallMat,
  )
  wall.position.y = 3
  wall.receiveShadow = true
  scene.add(wall)

  for (const [y, mat] of [
    [0.25, orangeGlow],
    [2.6, cyanGlow],
    [5.9, orangeGlow],
  ] as const) {
    const t = new THREE.Mesh(
      new THREE.TorusGeometry(ARENA_R - 0.08, 0.07, 8, 192).rotateX(
        Math.PI / 2,
      ),
      mat,
    )
    t.position.y = y
    scene.add(t)
  }

  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x1a1d24,
    metalness: 0.9,
    roughness: 0.4,
  })
  const pillarGeo = new THREE.BoxGeometry(1.3, 6.4, 1.3)
  const stripGeo = new THREE.BoxGeometry(0.12, 5, 0.1)
  for (let i = 0; i < 16; i += 1) {
    const a = ((i + 0.5) / 16) * Math.PI * 2
    const p = new THREE.Mesh(pillarGeo, pillarMat)
    p.position.set(
      Math.sin(a) * (ARENA_R - 0.4),
      3.2,
      Math.cos(a) * (ARENA_R - 0.4),
    )
    p.rotation.y = a
    p.castShadow = true
    p.receiveShadow = true
    scene.add(p)
    const s = new THREE.Mesh(stripGeo, i % 2 === 0 ? orangeGlow : cyanGlow)
    s.position.set(
      Math.sin(a) * (ARENA_R - 1.08),
      3.2,
      Math.cos(a) * (ARENA_R - 1.08),
    )
    s.rotation.y = a
    scene.add(s)
  }

  const gateMat = new THREE.MeshStandardMaterial({
    color: 0x0a0b0e,
    metalness: 0.6,
    roughness: 0.6,
  })
  const redGlow = new THREE.MeshBasicMaterial({
    color: glowColor(0xff3b30, 3),
    toneMapped: false,
  })
  const gates = GATE_ANGLES.map((a) => {
    const g = new THREE.Group()
    g.position.set(
      Math.sin(a) * (ARENA_R - 0.5),
      0,
      Math.cos(a) * (ARENA_R - 0.5),
    )
    g.rotation.y = a
    const door = new THREE.Mesh(new THREE.BoxGeometry(4.4, 4, 0.5), gateMat)
    door.position.y = 2
    g.add(door)
    for (const sx of [-2.3, 2.3]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4.2, 0.2), redGlow)
      post.position.set(sx, 2.1, -0.3)
      g.add(post)
    }
    const top = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.2, 0.2), redGlow)
    top.position.set(0, 4.2, -0.3)
    g.add(top)
    scene.add(g)
    return {
      x: Math.sin(a) * (ARENA_R - 3.5),
      z: Math.cos(a) * (ARENA_R - 3.5),
    }
  })

  // ---------- Basement ----------
  const shaftMat = new THREE.MeshStandardMaterial({
    color: 0x14171d,
    metalness: 0.9,
    roughness: 0.45,
    side: THREE.DoubleSide,
  })
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(SHAFT_R, SHAFT_R, -CEIL_Y, 48, 1, true),
    shaftMat,
  )
  shaft.position.y = CEIL_Y / 2
  scene.add(shaft)
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, -CEIL_Y - 0.2, 0.08),
      i % 2 === 0 ? orangeGlow : cyanGlow,
    )
    strip.position.set(
      Math.sin(a) * (SHAFT_R - 0.06),
      CEIL_Y / 2,
      Math.cos(a) * (SHAFT_R - 0.06),
    )
    strip.rotation.y = a
    scene.add(strip)
  }
  const ceiling = new THREE.Mesh(
    new THREE.RingGeometry(SHAFT_R, ROOM_R, 64).rotateX(Math.PI / 2),
    shaftMat,
  )
  ceiling.position.y = CEIL_Y
  scene.add(ceiling)
  const roomWall = new THREE.Mesh(
    new THREE.CylinderGeometry(
      ROOM_R,
      ROOM_R,
      CEIL_Y - ROOM_FLOOR_Y,
      64,
      1,
      true,
    ),
    wallMat,
  )
  roomWall.position.y = (CEIL_Y + ROOM_FLOOR_Y) / 2
  scene.add(roomWall)
  const roomFloor = new THREE.Mesh(
    new THREE.CircleGeometry(ROOM_R, 64).rotateX(-Math.PI / 2),
    floorMat,
  )
  roomFloor.position.y = ROOM_FLOOR_Y
  roomFloor.receiveShadow = true
  scene.add(roomFloor)
  for (const [y, mat] of [
    [CEIL_Y - 0.1, orangeGlow],
    [ROOM_FLOOR_Y + 0.1, cyanGlow],
  ] as const) {
    const t = new THREE.Mesh(
      new THREE.TorusGeometry(ROOM_R - 0.08, 0.06, 8, 128).rotateX(Math.PI / 2),
      mat,
    )
    t.position.y = y
    scene.add(t)
  }
  const roomTeal = new THREE.PointLight(0x2dd4bf, 70, 30, 2)
  roomTeal.position.set(0, -7.5, -4)
  scene.add(roomTeal)
  const roomWarm = new THREE.PointLight(0xff7a1a, 45, 30, 2)
  roomWarm.position.set(0, -7, 6)
  scene.add(roomWarm)

  const padMat = new THREE.MeshBasicMaterial({
    color: glowColor(0xff7a1a, 3),
    toneMapped: false,
  })
  const platform = new THREE.Group()
  const platBody = new THREE.Mesh(
    new THREE.CylinderGeometry(PLAT_R, PLAT_R, 0.5, 64),
    floorMat,
  )
  platBody.position.y = -0.26
  platBody.receiveShadow = true
  platform.add(platBody)
  for (const [inner, outer] of [
    [3.7, 3.85],
    [1.1, 1.22],
  ] as const) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(inner, outer, 96).rotateX(-Math.PI / 2),
      padMat,
    )
    ring.position.y = 0.01
    platform.add(ring)
  }
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(PLAT_R - 0.06, 0.05, 8, 96).rotateX(Math.PI / 2),
    padMat,
  )
  rim.position.y = 0
  platform.add(rim)
  scene.add(platform)

  const tealGlow = new THREE.MeshBasicMaterial({
    color: glowColor(0x2dd4bf, 3),
    toneMapped: false,
  })
  const botMetal = new THREE.MeshStandardMaterial({
    color: 0xdfe5ee,
    metalness: 0.85,
    roughness: 0.28,
  })
  const botDark = new THREE.MeshStandardMaterial({
    color: 0x15171c,
    metalness: 0.8,
    roughness: 0.45,
  })
  const bot = new THREE.Group()
  bot.position.set(0, ROOM_FLOOR_Y, BOT_Z)
  const botBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.7, 0.9, 0.3, 24),
    botDark,
  )
  botBase.position.y = 0.15
  bot.add(botBase)
  const botRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.8, 0.03, 8, 48).rotateX(Math.PI / 2),
    tealGlow,
  )
  botRing.position.y = 0.32
  bot.add(botRing)
  const botBody = new THREE.Group()
  bot.add(botBody)
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.6, 32, 24), botMetal)
  torso.scale.set(1, 1.15, 1)
  torso.position.y = 1.2
  torso.castShadow = true
  botBody.add(torso)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 24), botMetal)
  head.position.y = 2.25
  head.castShadow = true
  botBody.add(head)
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), tealGlow)
  visor.scale.set(1.6, 0.7, 0.5)
  visor.position.set(0, 2.27, 0.34)
  botBody.add(visor)
  const antenna = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.4, 8),
    botDark,
  )
  antenna.position.y = 2.85
  botBody.add(antenna)
  const antennaTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 12, 12),
    tealGlow,
  )
  antennaTip.position.y = 3.07
  botBody.add(antennaTip)
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.6, 0.12), botDark)
    arm.position.set(side * 0.78, 1.3, 0.1)
    arm.rotation.z = side * 0.35
    botBody.add(arm)
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 12), botMetal)
    hand.position.set(side * 0.93, 0.98, 0.15)
    botBody.add(hand)
  }
  const holoMat = new THREE.MeshBasicMaterial({
    color: glowColor(0x2dd4bf, 1.5),
    transparent: true,
    opacity: 0.18,
    side: THREE.DoubleSide,
    toneMapped: false,
    depthWrite: false,
  })
  const holo = new THREE.Group()
  holo.position.set(0, 1.9, 1.3)
  holo.add(new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.1), holoMat))
  for (const [w, h, x, y] of [
    [1.8, 0.04, 0, 0.55],
    [1.8, 0.04, 0, -0.55],
    [0.04, 1.1, -0.9, 0],
    [0.04, 1.1, 0.9, 0],
    [0.04, 0.4, 0, 0.2],
    [0.7, 0.04, 0, 0],
    [0.04, 0.3, -0.35, -0.17],
    [0.04, 0.3, 0.35, -0.17],
  ] as const) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.02), tealGlow)
    bar.position.set(x, y, 0)
    holo.add(bar)
  }
  for (const [x, y] of [
    [0, 0.4],
    [-0.35, -0.32],
    [0.35, -0.32],
  ] as const) {
    const node = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 12, 12),
      tealGlow,
    )
    node.position.set(x, y, 0.02)
    holo.add(node)
  }
  bot.add(holo)
  const botLight = new THREE.PointLight(0x2dd4bf, 14, 9, 2)
  botLight.position.set(0, 2, 1.5)
  bot.add(botLight)
  scene.add(bot)

  const tmpColor = new THREE.Color()

  // ---------- Embers ----------
  const embers = Array.from({ length: 180 }, () => ({
    x: (Math.random() - 0.5) * ARENA_R * 2,
    y: Math.random() * 12,
    z: (Math.random() - 0.5) * ARENA_R * 2,
    s: 0.02 + Math.random() * 0.04,
    v: 0.2 + Math.random() * 0.5,
    phase: Math.random() * 10,
  }))
  const emberMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({
      color: glowColor(0xff8a3a, 3),
      toneMapped: false,
    }),
    embers.length,
  )
  scene.add(emberMesh)

  // ---------- Sparks ----------
  const particles: Array<Particle> = []
  const sparkMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.05, 0.05, 0.05),
    new THREE.MeshBasicMaterial({ toneMapped: false }),
    MAX_PARTICLES,
  )
  sparkMesh.frustumCulled = false
  for (let i = 0; i < MAX_PARTICLES; i += 1) {
    sparkMesh.setColorAt(i, tmpColor.setRGB(3, 1.4, 0.3))
  }
  scene.add(sparkMesh)

  function emit(x: number, y: number, z: number, n: number, speed: number) {
    for (let i = 0; i < n; i += 1) {
      if (particles.length >= MAX_PARTICLES) particles.shift()
      const a = Math.random() * Math.PI * 2
      const up = Math.random() * 0.9
      const s = speed * (0.35 + Math.random())
      const life = 0.3 + Math.random() * 0.6
      particles.push({
        x,
        y,
        z,
        vx: Math.cos(a) * s,
        vy: up * s + 1,
        vz: Math.sin(a) * s,
        life,
        max: life,
      })
    }
  }

  const debris: Array<Debris> = []
  const debrisGeo = new THREE.BoxGeometry(1, 1, 1)
  const debrisMat = new THREE.MeshStandardMaterial({
    color: 0x30343d,
    metalness: 0.9,
    roughness: 0.4,
  })

  // ---------- Viewmodel sword ----------
  const hand = new THREE.Group()
  camera.add(hand)
  const steel = new THREE.MeshStandardMaterial({
    color: 0xcfd5de,
    metalness: 1,
    roughness: 0.18,
    envMapIntensity: 1.6,
  })
  const leather = new THREE.MeshStandardMaterial({
    color: 0x15171c,
    metalness: 0.6,
    roughness: 0.5,
  })
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.95, 0.014), steel)
  blade.position.y = 0.58
  hand.add(blade)
  const edge = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.93, 0.02),
    orangeGlow,
  )
  edge.position.y = 0.58
  hand.add(edge)
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.0375, 0.1, 4), steel)
  tip.position.y = 1.1
  tip.rotation.y = Math.PI / 4
  tip.scale.z = 0.19
  hand.add(tip)
  const guard = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.035, 0.06),
    leather,
  )
  guard.position.y = 0.09
  hand.add(guard)
  const grip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.026, 0.22, 12),
    leather,
  )
  grip.position.y = -0.04
  hand.add(grip)
  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 12), steel)
  pommel.position.y = -0.17
  hand.add(pommel)
  const gauntlet = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.12, 0.12),
    leather,
  )
  gauntlet.position.y = -0.04
  hand.add(gauntlet)
  const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.55), leather)
  forearm.position.set(0.04, -0.2, 0.28)
  forearm.rotation.x = 0.35
  hand.add(forearm)
  const bladeLight = new THREE.PointLight(0xff7a1a, 1.6, 4, 2)
  bladeLight.position.y = 0.6
  hand.add(bladeLight)
  const swordParts: Array<THREE.Object3D> = [
    blade,
    edge,
    tip,
    guard,
    grip,
    pommel,
    bladeLight,
  ]

  const hammerGroup = new THREE.Group()
  const hammerShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.03, 1.1, 12),
    leather,
  )
  hammerShaft.position.y = 0.42
  hammerGroup.add(hammerShaft)
  const hammerHead = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.28, 0.28),
    steel,
  )
  hammerHead.position.y = 1.02
  hammerGroup.add(hammerHead)
  const hammerGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.04, 0.3),
    orangeGlow,
  )
  hammerGlow.position.y = 1.02
  hammerGroup.add(hammerGlow)
  hand.add(hammerGroup)

  const spearGroup = new THREE.Group()
  const spearShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 1.6, 10),
    leather,
  )
  spearShaft.position.y = 0.6
  spearGroup.add(spearShaft)
  const spearTip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.32, 6), steel)
  spearTip.position.y = 1.58
  spearGroup.add(spearTip)
  const spearBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.05, 10),
    orangeGlow,
  )
  spearBand.position.y = 1.38
  spearGroup.add(spearBand)
  hand.add(spearGroup)

  const bowGroup = new THREE.Group()
  const bowArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.48, 0.035, 10, 40, Math.PI * 1.08),
    leather,
  )
  bowArc.rotation.z = -Math.PI / 2
  bowArc.position.y = 0.3
  bowGroup.add(bowArc)
  const bowGrip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.055, 0.24, 10),
    botDark,
  )
  bowGrip.position.set(0, 0.3, 0)
  bowGroup.add(bowGrip)
  const bowTipMat = new THREE.MeshStandardMaterial({ color: 0xc7a879, metalness: 0.35, roughness: 0.5 })
  for (const side of [-1, 1]) {
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), bowTipMat)
    tip.position.set(side * 0.46, 0.3, 0)
    bowGroup.add(tip)
  }
  const bowString = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, 0.92, 5),
    new THREE.MeshStandardMaterial({ color: 0xe8e2d2, roughness: 0.8 }),
  )
  bowString.position.set(0, 0.3, 0.015)
  bowGroup.add(bowString)
  const nock = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), orangeGlow)
  nock.position.set(0, 0.3, 0.035)
  bowGroup.add(nock)
  hand.add(bowGroup)

  hammerGroup.visible = false
  spearGroup.visible = false
  bowGroup.visible = false

  const arrowGeo = new THREE.BoxGeometry(0.05, 0.05, 1)
  const arrowMine = new THREE.MeshBasicMaterial({
    color: glowColor(0xffa040, 4),
    toneMapped: false,
  })
  const arrowFoe = new THREE.MeshBasicMaterial({
    color: glowColor(0xff3b6b, 4),
    toneMapped: false,
  })

  // ---------- Robot builder ----------
  const boxCache = new Map<string, THREE.BoxGeometry>()
  function box(w: number, h: number, d: number) {
    const k = `${w}|${h}|${d}`
    const found = boxCache.get(k)
    if (found !== undefined) return found
    const g = new THREE.BoxGeometry(w, h, d)
    boxCache.set(k, g)
    return g
  }
  const sphereGeo = new THREE.SphereGeometry(0.2, 16, 12)
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x15171c,
    metalness: 0.8,    roughness: 0.45,
  })

  function part(
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
  ) {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.castShadow = true
    m.receiveShadow = true
    parent.add(m)
    return m
  }

  function buildRobot(kind: Kind, hp: number): Enemy {
    const cfg = KINDS[kind]
    const group = new THREE.Group()
    const inner = new THREE.Group()
    group.add(inner)
    const bodyMat = new THREE.MeshStandardMaterial({
      color: cfg.color,
      metalness: 0.88,
      roughness: 0.36,
      emissive: 0x000000,
    })
    const glowMat = new THREE.MeshBasicMaterial({
      color: glowColor(cfg.glow, 3),
      toneMapped: false,
    })
    part(inner, box(0.6, 0.2, 0.36), darkMat, 0, 0.9, 0)
    part(inner, box(0.78, 0.72, 0.46), bodyMat, 0, 1.32, 0)
    part(inner, box(0.42, 0.07, 0.03), glowMat, 0, 1.4, 0.24)
    part(inner, box(0.2, 0.2, 0.03), darkMat, 0, 1.18, 0.24)
    part(inner, sphereGeo, darkMat, -0.52, 1.58, 0)
    part(inner, sphereGeo, darkMat, 0.52, 1.58, 0)
    part(inner, box(0.4, 0.34, 0.4), bodyMat, 0, 1.84, 0)
    part(inner, box(0.32, 0.075, 0.03), glowMat, 0, 1.86, 0.21)
    part(inner, box(0.04, 0.3, 0.04), darkMat, 0.12, 2.1, 0)

    const legL = new THREE.Group()
    legL.position.set(-0.2, 0.8, 0)
    part(legL, box(0.22, 0.8, 0.26), bodyMat, 0, -0.4, 0)
    part(legL, box(0.26, 0.1, 0.4), darkMat, 0, -0.78, 0.06)
    inner.add(legL)
    const legR = new THREE.Group()
    legR.position.set(0.2, 0.8, 0)
    part(legR, box(0.22, 0.8, 0.26), bodyMat, 0, -0.4, 0)
    part(legR, box(0.26, 0.1, 0.4), darkMat, 0, -0.78, 0.06)
    inner.add(legR)

    const armL = new THREE.Group()
    armL.position.set(-0.52, 1.58, 0)
    part(armL, box(0.15, 0.62, 0.15), bodyMat, 0, -0.31, 0)
    inner.add(armL)
    const armR = new THREE.Group()
    armR.position.set(0.52, 1.58, 0)
    part(armR, box(0.15, 0.62, 0.15), bodyMat, 0, -0.31, 0)
    part(armR, box(0.13, 0.12, 0.13), darkMat, 0, -0.66, 0)
    if (kind === 'brute') {
      part(armR, box(0.08, 1.3, 0.08), darkMat, 0, -1.1, 0)
      part(armR, box(0.55, 0.42, 0.42), bodyMat, 0, -1.8, 0)
      part(armR, box(0.57, 0.06, 0.44), glowMat, 0, -1.8, 0)
    } else if (kind === 'spearman') {
      part(armR, box(0.05, 2.5, 0.05), darkMat, 0, -1.5, 0)
      part(armR, box(0.12, 0.4, 0.04), glowMat, 0, -2.9, 0)
    } else if (kind === 'archer') {
      const bow = part(
        armL,
        new THREE.TorusGeometry(0.5, 0.03, 6, 16, Math.PI),
        darkMat,
        0,
        -0.62,
        0.12,
      )
      bow.rotation.z = -Math.PI / 2
      part(armL, box(0.015, 1, 0.015), glowMat, 0, -0.62, 0.12)
    } else {
      part(armR, box(0.12, 1.1, 0.025), darkMat, 0, -1.2, 0)
      part(armR, box(0.025, 1.08, 0.035), glowMat, 0, -1.2, 0)
    }
    inner.add(armR)

    armR.rotation.x = -1.25
    group.scale.setScalar(cfg.scale)
    return {
      kind,
      group,
      bodyMat,
      glowMat,
      armR,
      armL,
      legL,
      legR,
      hp,
      maxHp: hp,
      radius: 0.55 * cfg.scale,
      scale: cfg.scale,
      vx: 0,
      vz: 0,
      windup: 0,
      strike: 0,
      cooldown: 0.6,
      flash: 0,
      walk: Math.random() * 6,
      hitId: -1,
      burn: 0,
      burnTick: 0,
      poison: 0,
      poisonTick: 0,
    }
  }

  // ---------- Paint bot, mannequin and looks ----------
  const playerGlow = new THREE.MeshBasicMaterial({
    color: glowColor(0xff7a1a, 3),
    toneMapped: false,
  })
  for (const m of [edge, hammerGlow, spearBand, bowString]) {
    m.material = playerGlow
  }
  const viewSpikes = new THREE.Group()
  for (const [x, y, z] of [
    [0.1, -0.16, 0.1],
    [0.1, -0.2, 0.28],
    [0.1, -0.24, 0.46],
  ] as const) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.14, 6), steel)
    spike.position.set(x, y, z)
    spike.rotation.z = -Math.PI / 2
    viewSpikes.add(spike)
  }
  hand.add(viewSpikes)

  const paintGlow = new THREE.MeshBasicMaterial({
    color: glowColor(0xf472b6, 3),
    toneMapped: false,
  })
  const paintBot = new THREE.Group()
  paintBot.position.set(PAINT_X, ROOM_FLOOR_Y, PAINT_Z)
  const pBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.7, 0.9, 0.3, 24),
    botDark,
  )
  pBase.position.y = 0.15
  paintBot.add(pBase)
  const pRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.8, 0.03, 8, 48).rotateX(Math.PI / 2),
    paintGlow,
  )
  pRing.position.y = 0.32
  paintBot.add(pRing)
  const pBody = new THREE.Group()
  paintBot.add(pBody)
  const pTorso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.65, 1.3, 20),
    botMetal,
  )
  pTorso.position.y = 1.1
  pTorso.castShadow = true
  pBody.add(pTorso)
  const pHead = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.6), botMetal)
  pHead.position.y = 2.05
  pHead.castShadow = true
  pBody.add(pHead)
  const pVisor = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.12, 0.05),
    paintGlow,
  )
  pVisor.position.set(0, 2.08, 0.31)
  pBody.add(pVisor)
  const pBrush = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8),
    botDark,
  )
  pBrush.position.set(0.8, 1.5, 0.35)
  pBrush.rotation.x = 0.9
  pBody.add(pBrush)
  const pBrushTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 12, 12),
    paintGlow,
  )
  pBrushTip.position.set(0.8, 1.88, 0.68)
  pBody.add(pBrushTip)
  const pArmL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.7, 0.12), botDark)
  pArmL.position.set(-0.75, 1.2, 0.05)
  pArmL.rotation.z = 0.3
  pBody.add(pArmL)
  const swatches: Array<THREE.Mesh> = []
  for (const [i, c] of COLORS.entries()) {
    const sw = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 12, 12),
      new THREE.MeshBasicMaterial({
        color: glowColor(c.glow, 2),
        toneMapped: false,
      }),
    )
    const a = (i / COLORS.length) * Math.PI * 2
    sw.position.set(Math.cos(a) * 0.7, 2.9, Math.sin(a) * 0.7)
    swatches.push(sw)
    pBody.add(sw)
  }
  const pLight = new THREE.PointLight(0xf472b6, 14, 9, 2)
  pLight.position.set(0, 2, 1.5)
  paintBot.add(pLight)
  scene.add(paintBot)

  const mannequin = buildRobot('grunt', 1)
  mannequin.group.position.set(MANNEQUIN_X, ROOM_FLOOR_Y + 0.3, MANNEQUIN_Z)
  const standMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.2, 0.3, 32),
    botDark,
  )
  standMesh.position.set(MANNEQUIN_X, ROOM_FLOOR_Y + 0.15, MANNEQUIN_Z)
  scene.add(standMesh)
  const standRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.05, 0.03, 8, 48).rotateX(Math.PI / 2),
    paintGlow,
  )
  standRing.position.set(MANNEQUIN_X, ROOM_FLOOR_Y + 0.31, MANNEQUIN_Z)
  scene.add(standRing)
  const mannequinSpikes = new THREE.Group()
  for (const sx of [-1, 1]) {
    for (const [y, tilt] of [
      [1.78, 0.6],
      [1.98, 0.25],
    ] as const) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.34, 6), steel)
      sp.position.set(sx * 0.6, y, 0)
      sp.rotation.z = -sx * (Math.PI / 2 - tilt)
      mannequinSpikes.add(sp)
    }
  }
  mannequin.group.add(mannequinSpikes)
  scene.add(mannequin.group)
  const mannequinLight = new THREE.PointLight(0xffffff, 10, 8, 2)
  mannequinLight.position.set(MANNEQUIN_X + 1.5, ROOM_FLOOR_Y + 3, MANNEQUIN_Z)
  scene.add(mannequinLight)

  function loadLook(): Look {
    try {
      const raw = window.localStorage.getItem('steel-arena-look')
      if (raw !== null) {
        const parsed: unknown = JSON.parse(raw)
        if (typeof parsed === 'object' && parsed !== null) {
          const c = 'color' in parsed ? parsed.color : undefined
          const m = 'model' in parsed ? parsed.model : undefined
          const colors: ReadonlyArray<unknown> = COLORS.map((x) => x.id)
          const models: ReadonlyArray<unknown> = [
            'standard',
            'heavy',
            'slim',
            'spiked',
            'titan',
            'scout',
            'striker',
            'guardian',
          ]
          if (colors.includes(c) && models.includes(m)) {
            return { color: c as ColorId, model: m as ModelId }
          }
        }
      }
    } catch {
      // ignore a broken saved look
    }
    return DEFAULT_LOOK
  }

  let look: Look = loadLook()

  function applyLook(l: Look) {
    const c = COLORS.find((x) => x.id === l.color) ?? COLORS[0]
    if (c === undefined) return
    leather.color.set(c.body)
    playerGlow.color.set(c.glow).multiplyScalar(3)
    bladeLight.color.set(c.glow)
    arrowMine.color.set(c.glow).multiplyScalar(4)
    mannequin.bodyMat.color.set(c.body)
    mannequin.glowMat.color.set(c.glow).multiplyScalar(3)
    const scaleByModel: Record<ModelId, [number, number, number]> = {
      standard: [1, 1, 1], heavy: [1.5, 1.4, 1.4], slim: [0.75, 0.8, 0.8],
      spiked: [1.08, 1.05, 1.08], titan: [1.75, 1.55, 1.65], scout: [0.72, 0.82, 0.72],
      striker: [1.25, 1.12, 0.88], guardian: [1.45, 1.3, 1.5],
    }
    const [sx, sy, sz] = scaleByModel[l.model]
    gauntlet.scale.set(sx, sy, sz)
    forearm.scale.set(sx, sy, sz)
    mannequin.group.scale.set(sx, sy, sz)
    viewSpikes.visible = l.model === 'spiked' || l.model === 'striker'
    mannequinSpikes.visible = l.model === 'spiked' || l.model === 'striker'
  }
  applyLook(look)
  ev.onLook(look)

  // ---------- Audio ----------
  let audio: AudioContext | null = null
  function ensureAudio() {
    if (audio === null) {
      try {
        audio = new AudioContext()
      } catch {
        audio = null
      }
    } else if (audio.state === 'suspended') {
      void audio.resume()
    }
  }
  function noise(dur: number, freq: number, vol: number) {
    const a = audio
    if (a === null) return
    const len = Math.floor(a.sampleRate * dur)
    const buf = a.createBuffer(1, len, a.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < len; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len)
    }
    const src = a.createBufferSource()
    src.buffer = buf
    const f = a.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.value = freq
    const g = a.createGain()
    g.gain.value = vol
    src.connect(f)
    f.connect(g)
    g.connect(a.destination)
    src.start()
  }
  function tone(
    from: number,
    to: number,
    dur: number,
    type: OscillatorType,
    vol: number,
  ) {
    const a = audio
    if (a === null) return
    const o = a.createOscillator()
    o.type = type
    o.frequency.setValueAtTime(from, a.currentTime)
    o.frequency.exponentialRampToValueAtTime(to, a.currentTime + dur)
    const g = a.createGain()
    g.gain.setValueAtTime(vol, a.currentTime)
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur)
    o.connect(g)
    g.connect(a.destination)
    o.start()
    o.stop(a.currentTime + dur)
  }

  // ---------- Game state ----------
  let phase: Phase = 'menu'
  let stats: Stats = baseStats()
  let wave = 0
  let score = 0
  let kills = 0
  let hp = 100
  let toSpawn = 0
  let spawnTimer = 0
  let enemies: Array<Enemy> = []

  let px = 0
  let pz = 6
  let py = 0
  let vy = 0
  let vx = 0
  let vz = 0
  let yaw = 0
  let pitch = 0
  let invuln = 0
  let shake = 0
  let dashT = 0
  let dashCd = 0
  let dashX = 0
  let dashZ = 0
  let swingT = -1
  let swingId = 0
  let swingHit = false
  let bobT = 0
  let idleT = 0
  let roll = 0
  let fovKick = 0
  let locked = false
  let noLock = false
  let everLocked = false
  let dragging = false
  let hudTimer = 0
  let touchMode = false
  let tMoveX = 0
  let tMoveY = 0
  let dashReq = false
  let jumpReq = false
  let jumpPrev = false
  let jumpsUsed = 0
  let groundY = 0
  let platformY = 0
  let awaitCenter = false
  let points = 0
  let owned: Array<string> = []
  let transitDir: 'down' | 'up' = 'down'
  let transitT = 0
  let nearBot = false
  let nearPaint = false
  let onPlatform = false
  let treeOpen = false
  let rammed = new Set<Enemy>()
  let weapon: WeaponId = 'sword'
  let swingDur = 0.5
  type Arrow = {
    mesh: THREE.Mesh
    vx: number
    vy: number
    vz: number
    life: number
    mine: boolean
    dmg: number
    hit: Set<Enemy>
  }
  let arrows: Array<Arrow> = []

  function weaponDur() {
    if (weapon === 'hammer') return stats.swingTime * 1.7
    if (weapon === 'spear') return stats.swingTime * 0.75 * stats.spearRate
    if (weapon === 'bow') return stats.swingTime * 1.3 * stats.bowRate
    return stats.swingTime
  }

  function showWeapon() {
    for (const p of swordParts) p.visible = weapon === 'sword'
    hammerGroup.visible = weapon === 'hammer'
    spearGroup.visible = weapon === 'spear'
    bowGroup.visible = weapon === 'bow'
  }

  function setWeapon(id: WeaponId) {
    if (swingT >= 0 || weapon === id || !stats.weapons.includes(id)) return
    weapon = id
    showWeapon()
    tone(300, 600, 0.1, 'triangle', 0.12)
    emitHud()
  }

  function cycleWeapon() {
    const list = stats.weapons
    const i = list.indexOf(weapon)
    const next = list[(i + 1) % list.length]
    if (next !== undefined) setWeapon(next)
  }

  function clearArrows() {
    for (const a of arrows) scene.remove(a.mesh)
    arrows = []
  }

  function applyElemental(e: Enemy) {
    if (owned.includes('elem1')) {
      e.burn = Math.max(e.burn, owned.includes('elem3') ? 8 : 4)
      e.burnTick = Math.min(e.burnTick || 0.5, 0.5)
    }
    if (owned.includes('elem2')) {
      e.poison = Math.max(e.poison, owned.includes('elem4') ? 10 : 5)
      e.poisonTick = Math.min(e.poisonTick || 0.8, 0.8)
    }
    if (owned.includes('elem9') && e.burn > 0 && e.poison > 0) e.hp -= 2
  }

  function spawnArrow(
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    speed: number,
    mine: boolean,
    dmg: number,
  ) {
    const mesh = new THREE.Mesh(arrowGeo, mine ? arrowMine : arrowFoe)
    mesh.position.set(x, y, z)
    mesh.lookAt(x + dx, y + dy, z + dz)
    scene.add(mesh)
    arrows.push({
      mesh,
      vx: dx * speed,
      vy: dy * speed,
      vz: dz * speed,
      life: 3,
      mine,
      dmg,
      hit: new Set<Enemy>(),
    })
  }

  function fireArrow() {
    const offsets = stats.triple ? [-0.08, 0, 0.08] : stats.twin ? [-0.05, 0.05] : [0]
    const cp = Math.cos(pitch)
    for (const off of offsets) {
      const dx = -Math.sin(yaw + off) * cp
      const dy = Math.sin(pitch)
      const dz = -Math.cos(yaw + off) * cp
      spawnArrow(
        px + dx * 0.6,
        1.6 + groundY + py + dy * 0.6,
        pz + dz * 0.6,
        dx,
        dy,
        dz,
        owned.includes('bow13') ? 54 : 46,
        true,
        stats.damage + 1,
      )
    }
    tone(700, 200, 0.12, 'triangle', 0.15)
  }

  function updateArrows(dt: number) {
    for (let i = arrows.length - 1; i >= 0; i -= 1) {
      const a = arrows[i]
      if (a === undefined) continue
      a.life -= dt
      a.vy -= (a.mine && owned.includes('bow8') ? 1.5 : a.mine ? 4 : 2) * dt
      const p = a.mesh.position
      p.x += a.vx * dt
      p.y += a.vy * dt
      p.z += a.vz * dt
      a.mesh.lookAt(p.x + a.vx, p.y + a.vy, p.z + a.vz)
      let done =
        a.life <= 0 || p.y < groundY + 0.05 || Math.hypot(p.x, p.z) > ARENA_R
      if (!done && a.mine) {
        for (const e of enemies) {
          const dx = e.group.position.x - p.x
          const dz = e.group.position.z - p.z
          if (a.hit.has(e)) continue
          if (Math.hypot(dx, dz) > e.radius + 0.3) continue
          if (p.y < 0 || p.y > 2.3 * e.scale) continue
          const crit = Math.random() < stats.crit
          e.hp -= a.dmg * (crit ? 2 : 1)
          applyElemental(e)
          if (stats.explosive) {
            for (const other of enemies) {
              if (other !== e && Math.hypot(other.group.position.x - e.group.position.x, other.group.position.z - e.group.position.z) < 2.6) {
                other.hp -= Math.max(1, Math.floor(a.dmg * 0.5))
                other.flash = 0.12
              }
            }
          }
          e.flash = 0.16
          e.windup = 0
          e.strike = 0
          e.cooldown = 0.6
          const n = Math.hypot(a.vx, a.vz) || 1
          e.vx += (a.vx / n) * 4
          e.vz += (a.vz / n) * 4
          emit(p.x, p.y, p.z, 14, 5)
          fovKick = 3
          noise(0.15, 2400, 0.4)
          ev.onHit(e.hp <= 0)
          if (stats.pierce) {
            a.hit.add(e)
            continue
          }
          done = true
          break
        }
      } else if (!done) {
        const hx = px - p.x
        const hz = pz - p.z
        const low = groundY + py
        if (Math.hypot(hx, hz) < 0.7 && p.y > low && p.y < low + 1.9) {
          if (invuln <= 0) hurt(a.dmg, p.x - a.vx, p.z - a.vz)
          done = true
        }
      }
      if (done) {
        emit(p.x, Math.max(p.y, groundY + 0.1), p.z, 6, 3)
        scene.remove(a.mesh)
        arrows.splice(i, 1)
      }
    }
  }

  function inWorld() {
    return phase === 'playing' || phase === 'transit' || phase === 'basement'
  }

  function leaveOk() {
    return points === 0 || !anyAvailable(owned)
  }

  function emitSkills() {
    ev.onSkills({ points, owned: [...owned] })
  }

  function emitHud() {
    ev.onHud({
      wave,
      score,
      hp,
      maxHp: stats.maxHp,
      dash: 1 - dashCd / stats.dashCd,
      left: toSpawn + enemies.length,
      kills,
      points,
      nearBot,
      onPlatform,
      canLeave: leaveOk(),
      lift: phase === 'transit' ? transitDir : 'none',
      weapon,
      weapons: [...stats.weapons],
      nearPaint,
    })
  }

  function recomputeStats() {
    const s = baseStats()
    for (const id of owned) {
      if (id === 'blade1') s.damage += 1
      if (id === 'blade2') s.reach += 0.6
      if (id === 'blade3') s.swingTime *= 0.75
      if (id === 'blade4') s.crit = 0.25
      if (id === 'blade10') s.damage += 1
      if (id === 'blade11') s.reach += 0.4
      if (id === 'blade12') s.swingTime *= 0.9
      if (id === 'blade13') s.crit += 0.1
      if (id === 'blade14') s.damage += 2
      if (id === 'hull1') s.maxHp += 30
      if (id === 'hull2') s.waveHeal += 25
      if (id === 'hull3') s.dmgTaken = 0.75
      if (id === 'hull4') s.regen = 1.5
      if (id === 'hull10') s.maxHp += 25
      if (id === 'hull11') s.dmgTaken *= 0.9
      if (id === 'hull12') s.regen += 1
      if (id === 'hull13') s.waveHeal += 20
      if (id === 'hull14') s.maxHp += 35
      if (id === 'rig1') s.speed *= 1.15
      if (id === 'rig2') s.dashCd *= 0.65
      if (id === 'rig3') s.jumps = 2
      if (id === 'rig4') s.ram = true
      if (id === 'rig10') s.speed *= 1.1
      if (id === 'rig11') s.dashCd *= 0.9
      if (id === 'rig12') s.jumps = 3
      if (id === 'rig13') s.dashCd *= 0.85
      if (id === 'rig14') s.speed *= 1.1
      if (id === 'bow1') s.weapons.push('bow')
      if (id === 'bow2') s.bowRate *= 0.65
      if (id === 'bow3') s.pierce = true
      if (id === 'bow4') s.twin = true
      if (id === 'bow7') s.triple = true
      if (id === 'bow9') s.explosive = true
      if (id === 'bow10') s.bowRate *= 0.9
      if (id === 'bow11') s.damage += 2
      if (id === 'bow12') s.triple = true
      if (id === 'bow14') s.damage += 3
      if (id === 'spear1') s.weapons.push('spear')
      if (id === 'spear2') s.spearReach += 1.2
      if (id === 'spear3') s.spearRate *= 0.7
      if (id === 'spear4') s.spearDmg += 2
      if (id === 'spear10') s.spearDmg += 2
      if (id === 'spear11') s.spearReach += 1
      if (id === 'spear12') s.spearRate *= 0.85
      if (id === 'spear13') s.spearDmg += 2
      if (id === 'spear14') s.spearReach += 1
      if (id === 'hammer1') s.weapons.push('hammer')
      if (id === 'hammer2') s.hammerDmg += 2
      if (id === 'hammer3') s.hammerAround = true
      if (id === 'hammer4') s.quake = true
      if (id === 'hammer10') s.hammerDmg += 2
      if (id === 'hammer11') s.hammerReach += 0.8
      if (id === 'hammer12') s.swingTime *= 0.9
      if (id === 'hammer13') s.quake = true
      if (id === 'hammer14') s.hammerDmg += 3
      if (id === 'elem10') s.damage += 1
      if (id === 'elem11') s.damage += 1
      if (id === 'elem12') s.damage += 1
      if (id === 'elem13') s.dmgTaken *= 0.9
      if (id === 'elem14') s.damage += 2
    }
    stats = s
    hp = Math.min(hp, stats.maxHp)
  }

  function openTree() {
    if (phase !== 'basement' || treeOpen) return
    treeOpen = true
    keys.clear()
    releaseLock()
    ev.onTree()
  }

  function openPaint() {
    if (phase !== 'basement' || treeOpen) return
    treeOpen = true
    keys.clear()
    releaseLock()
    ev.onPaint()
  }

  function tryOpenTree() {
    if (phase !== 'basement') return
    if (nearBot) openTree()
    else if (nearPaint) openPaint()
  }

  const keys = new Set<string>()

  function resetRun() {
    for (const e of enemies) {
      scene.remove(e.group)
      e.bodyMat.dispose()
      e.glowMat.dispose()
    }
    enemies = []
    for (const d of debris) scene.remove(d.mesh)
    debris.length = 0
    particles.length = 0
    owned = []
    points = 0
    awaitCenter = false
    stats = baseStats()
    groundY = 0
    platformY = 0
    jumpsUsed = 0
    nearBot = false
    onPlatform = false
    treeOpen = false
    transitT = 0
    weapon = 'sword'
    showWeapon()
    clearArrows()
    emitSkills()
    wave = 0
    score = 0
    kills = 0
    hp = stats.maxHp
    px = 0
    pz = 6
    py = 0
    vy = 0
    vx = 0
    vz = 0
    yaw = 0
    pitch = 0
    invuln = 0
    dashCd = 0
    swingT = -1
  }

  function startWave() {
    wave += 1
    toSpawn = 3 + wave * 2
    spawnTimer = 1
  }

  function setPhase(p: Phase) {
    phase = p
    ev.onPhase(p)
  }

  function spawnEnemy() {
    const gate = gates[Math.floor(Math.random() * gates.length)]
    if (gate === undefined) return
    const r = Math.random()
    const bruteChance = wave >= 3 ? 0.12 : 0
    const archerChance = wave >= 3 ? 0.16 : 0
    const spearChance = wave >= 2 ? 0.18 : 0
    const runnerChance = wave >= 2 ? 0.22 : 0
    let kind: Kind = 'grunt'
    let hpv = 2 + Math.floor(wave / 3)
    if (r < bruteChance) {
      kind = 'brute'
      hpv = 6 + wave
    } else if (r < bruteChance + archerChance) {
      kind = 'archer'
      hpv = 1 + Math.floor(wave / 3)
    } else if (r < bruteChance + archerChance + spearChance) {
      kind = 'spearman'
      hpv = 2 + Math.floor(wave / 3)
    } else if (r < bruteChance + archerChance + spearChance + runnerChance) {
      kind = 'runner'
      hpv = 1 + Math.floor(wave / 5)
    }
    const e = buildRobot(kind, hpv)
    e.group.position.set(
      gate.x + (Math.random() - 0.5) * 2,
      0,
      gate.z + (Math.random() - 0.5) * 2,
    )
    scene.add(e.group)
    enemies.push(e)
    emit(e.group.position.x, 1, e.group.position.z, 18, 4)
  }

  function hurt(dmg: number, fromX: number, fromZ: number) {
    hp -= dmg * stats.dmgTaken
    invuln = 0.6
    shake = 0.35
    const dx = px - fromX
    const dz = pz - fromZ
    const d = Math.hypot(dx, dz) || 1
    vx += (dx / d) * 9
    vz += (dz / d) * 9
    noise(0.25, 220, 0.5)
    tone(110, 50, 0.3, 'sawtooth', 0.25)
    ev.onHurt()
  }

  function killEnemy(e: Enemy) {
    if (owned.includes('elem5') && e.burn > 0) {
      for (const other of enemies) {
        if (other !== e && Math.hypot(other.group.position.x - e.group.position.x, other.group.position.z - e.group.position.z) < 4) {
          other.burn = Math.max(other.burn, 3)
          other.burnTick = Math.min(other.burnTick || 0.5, 0.5)
        }
      }
    }
    if (owned.includes('elem6') && e.poison > 0) {
      for (const other of enemies) {
        if (other !== e && Math.hypot(other.group.position.x - e.group.position.x, other.group.position.z - e.group.position.z) < 4) {
          other.poison = Math.max(other.poison, 4)
          other.poisonTick = Math.min(other.poisonTick || 0.8, 0.8)
        }
      }
    }
    kills += 1
    score += KINDS[e.kind].score
    const p = e.group.position
    emit(p.x, 1 * e.scale, p.z, 40, 7)
    for (let i = 0; i < 10; i += 1) {
      const m = new THREE.Mesh(debrisGeo, debrisMat)
      const s = (0.08 + Math.random() * 0.16) * e.scale
      m.scale.set(s, s * (0.6 + Math.random()), s)
      m.position.set(p.x, (0.4 + Math.random() * 1.4) * e.scale, p.z)
      m.castShadow = true
      scene.add(m)
      const a = Math.random() * Math.PI * 2
      debris.push({
        mesh: m,
        vx: Math.cos(a) * (2 + Math.random() * 4) + e.vx * 0.3,
        vy: 2 + Math.random() * 5,
        vz: Math.sin(a) * (2 + Math.random() * 4) + e.vz * 0.3,
        sx: (Math.random() - 0.5) * 12,
        sy: (Math.random() - 0.5) * 12,
        life: 3,
      })
    }
    scene.remove(e.group)
    e.bodyMat.dispose()
    e.glowMat.dispose()
    shake = Math.max(shake, 0.2)
    noise(0.3, 120, 0.6)
    tone(160, 40, 0.35, 'triangle', 0.35)
  }

  function swingHitCheck() {
    if (weapon === 'bow') {
      fireArrow()
      return
    }
    const reach =
      weapon === 'spear'
        ? stats.reach * 1.5 + stats.spearReach
        : weapon === 'hammer'
          ? stats.reach * 0.95 + stats.hammerReach
          : stats.reach
    const minDot =
      weapon === 'spear'
        ? 0.9
        : weapon === 'hammer'
          ? stats.hammerAround
            ? -1.1
            : -0.1
          : 0.3
    const dmg =
      weapon === 'hammer'
        ? stats.damage + stats.hammerDmg
        : weapon === 'spear'
          ? stats.damage + stats.spearDmg
          : stats.damage
    const pushK = weapon === 'hammer' ? 2 : 1
    const fx = -Math.sin(yaw)
    const fz = -Math.cos(yaw)
    let any = false
    let killed = false
    for (const e of enemies) {
      if (e.hitId === swingId) continue
      const dx = e.group.position.x - px
      const dz = e.group.position.z - pz
      const dist = Math.hypot(dx, dz) || 0.001
      if (dist - e.radius > reach) continue
      if ((dx * fx + dz * fz) / dist < minDot) continue
      e.hitId = swingId
      const crit = Math.random() < stats.crit
      e.hp -= dmg * (crit ? 2 : 1)
      applyElemental(e)
      if (crit)
        emit(e.group.position.x, 1.6 * e.scale, e.group.position.z, 24, 9)
      e.flash = 0.16
      e.windup = 0
      e.strike = 0
      e.cooldown = 0.7
      const push = (11 * pushK) / e.scale
      e.vx += (dx / dist) * push
      e.vz += (dz / dist) * push
      emit(e.group.position.x, 1.3 * e.scale, e.group.position.z, 22, 6)
      any = true
      if (e.hp <= 0) killed = true
    }
    if (weapon === 'hammer' && stats.quake) {
      for (const e of enemies) {
        if (e.hitId === swingId) continue
        const qx = e.group.position.x - px
        const qz = e.group.position.z - pz
        const qd = Math.hypot(qx, qz) || 0.001
        if (qd > 8) continue
        e.hitId = swingId
        e.hp -= 1
        e.flash = 0.16
        e.windup = 0
        e.strike = 0
        e.cooldown = 1
        e.vx += (qx / qd) * 8
        e.vz += (qz / qd) * 8
        emit(e.group.position.x, 0.3, e.group.position.z, 10, 5)
        any = true
        if (e.hp <= 0) killed = true
      }
      shake = Math.max(shake, 0.7)
    }
    if (any) {
      shake = Math.max(shake, weapon === 'hammer' ? 0.5 : 0.18)
      fovKick = 4
      noise(0.18, 2600, 0.5)
      tone(900, 300, 0.12, 'square', 0.12)
      ev.onHit(killed)
    }
  }

  function update(dt: number) {
    invuln = Math.max(0, invuln - dt)
    dashCd = Math.max(0, dashCd - dt)
    shake = Math.max(0, shake - dt * 1.2)
    if (phase === 'playing' && stats.regen > 0) {
      hp = Math.min(stats.maxHp, hp + stats.regen * dt)
    }
    fovKick = Math.max(0, fovKick - dt * 30)

    // Keyboard looking
    const turn = 1.9 * dt
    if (keys.has('arrowleft')) yaw += turn
    if (keys.has('arrowright')) yaw -= turn
    if (keys.has('arrowup')) pitch = Math.min(1.2, pitch + turn)
    if (keys.has('arrowdown')) pitch = Math.max(-1.2, pitch - turn)

    // Movement
    const fx = -Math.sin(yaw)
    const fz = -Math.cos(yaw)
    const rx = Math.cos(yaw)
    const rz = -Math.sin(yaw)
    let ix = 0
    let iz = 0
    if (keys.has('w')) {
      ix += fx
      iz += fz
    }
    if (keys.has('s')) {
      ix -= fx
      iz -= fz
    }
    if (keys.has('d')) {
      ix += rx
      iz += rz
    }
    if (keys.has('a')) {
      ix -= rx
      iz -= rz
    }
    if (touchMode) {
      ix += rx * tMoveX - fx * tMoveY
      iz += rz * tMoveX - fz * tMoveY
    }
    const il = Math.hypot(ix, iz)
    const moving = il > 0.05
    if (il > 1) {
      ix /= il
      iz /= il
    }
    if ((keys.has('shift') || dashReq) && dashCd <= 0 && dashT <= 0) {
      dashReq = false
      dashT = 0.2
      dashCd = stats.dashCd
      rammed = new Set<Enemy>()
      invuln = Math.max(invuln, 0.3)
      dashX = moving ? ix : fx
      dashZ = moving ? iz : fz
      fovKick = 14
      noise(0.25, 700, 0.35)
    }
    if (dashT > 0) {
      dashT -= dt
      vx = dashX * 22
      vz = dashZ * 22
    } else {
      const k = Math.min(1, dt * 11)
      vx = lerp(vx, ix * stats.speed, k)
      vz = lerp(vz, iz * stats.speed, k)
    }
    px += vx * dt
    pz += vz * dt
    const pr = Math.hypot(px, pz)
    const maxR = phase === 'basement' ? 9.6 : PLAY_R - 0.4
    if (pr > maxR) {
      px = (px / pr) * maxR
      pz = (pz / pr) * maxR
    }
    if (stats.ram && dashT > 0) {
      for (const e of enemies) {
        if (rammed.has(e)) continue
        const rx2 = e.group.position.x - px
        const rz2 = e.group.position.z - pz
        const rd = Math.hypot(rx2, rz2) || 0.001
        if (rd > 1.7 + e.radius) continue
        rammed.add(e)
        e.hp -= 2
        e.flash = 0.16
        e.windup = 0
        e.strike = 0
        e.cooldown = 0.7
        e.vx += (rx2 / rd) * 14
        e.vz += (rz2 / rd) * 14
        emit(e.group.position.x, 1.3 * e.scale, e.group.position.z, 22, 6)
        shake = Math.max(shake, 0.2)
        noise(0.18, 2000, 0.4)
      }
    }
    const jumpDown = keys.has(' ') || jumpReq
    if (jumpDown && !jumpPrev) {
      if (py <= 0.001) {
        vy = 6.6
        jumpsUsed = 1
      } else if (jumpsUsed < stats.jumps) {
        vy = 6.6
        jumpsUsed += 1
        emit(px, groundY + py + 0.2, pz, 14, 3)
      }
    }
    jumpPrev = jumpDown
    jumpReq = false
    vy -= 18 * dt
    py = Math.max(0, py + vy * dt)
    if (py === 0 && vy < 0) vy = 0
    if (py === 0) jumpsUsed = 0
    const speedNow = Math.hypot(vx, vz)
    if (py <= 0.001) bobT += dt * (6 + speedNow * 0.9)
    idleT += dt
    roll = lerp(roll, -(vx * rx + vz * rz) * 0.004, Math.min(1, dt * 8))

    updateArrows(dt)

    // Swing
    if (swingT >= 0) {
      const before = swingT / swingDur
      swingT += dt
      const after = swingT / swingDur
      if (!swingHit && before < 0.42 && after >= 0.42) {
        swingHit = true
        swingHitCheck()
      }
      if (after >= 1) swingT = -1
    }

    // Spawning
    if (toSpawn > 0 && enemies.length < 9) {
      spawnTimer -= dt
      if (spawnTimer <= 0) {
        spawnEnemy()        toSpawn -= 1
        spawnTimer = Math.max(0.5, 1.6 - wave * 0.07)
      }
    }

    // Enemies
    for (const e of enemies) {
      const cfg = KINDS[e.kind]
      const pos = e.group.position
      e.flash = Math.max(0, e.flash - dt)
      e.cooldown = Math.max(0, e.cooldown - dt)
      if (e.burn > 0) {
        e.burn = Math.max(0, e.burn - dt)
        e.burnTick -= dt
        if (e.burnTick <= 0) {
          e.hp -= owned.includes('elem7') ? 2 : 1
          e.burnTick = 0.75
          e.flash = 0.12
          emit(pos.x, 0.8 * e.scale, pos.z, 5, 2)
        }
      }
      if (e.poison > 0) {
        e.poison = Math.max(0, e.poison - dt)
        e.poisonTick -= dt
        if (e.poisonTick <= 0) {
          e.hp -= owned.includes('elem4') ? 2 : 1
          e.poisonTick = 0.9
          e.flash = 0.12
          emit(pos.x, 0.6 * e.scale, pos.z, 4, 1.5)
        }
      }
      const dx = px - pos.x
      const dz = pz - pos.z
      const dist = Math.hypot(dx, dz) || 0.001
      const reachK = cfg.reach ?? 1
      const startDist = (1.7 * e.scale + 0.9) * reachK
      const moveSpeed = cfg.speed * (e.poison > 0 && owned.includes('elem8') ? 0.6 : 1)
      let walking = false
      if (e.kind === 'archer') {
        if (e.strike > 0) e.strike -= dt
        if (e.windup > 0) {
          e.windup -= dt
          if (e.windup <= 0) {
            e.cooldown = 2.2
            e.strike = 0.25
            const sy = 1.5 * e.scale
            const tx = px - pos.x
            const tz = pz - pos.z
            const ty = groundY + py + 1.3 - sy
            const tl = Math.hypot(tx, ty, tz) || 1
            spawnArrow(
              pos.x,
              sy,
              pos.z,
              tx / tl,
              ty / tl,
              tz / tl,
              24,
              false,
              cfg.dmg,
            )
            noise(0.15, 1800, 0.25)
          }
        } else if (e.cooldown <= 0 && dist < 26 && dist > 4) {
          e.windup = cfg.windup
        } else if (dist > 14) {
          pos.x += (dx / dist) * moveSpeed * dt
          pos.z += (dz / dist) * moveSpeed * dt
          walking = true
        } else if (dist < 7) {
          pos.x -= (dx / dist) * moveSpeed * dt
          pos.z -= (dz / dist) * moveSpeed * dt
          walking = true
        }
      } else if (e.strike > 0) {
        e.strike -= dt
      } else if (e.windup > 0) {
        e.windup -= dt
        if (e.windup <= 0) {
          e.strike = 0.22
          e.cooldown = e.kind === 'runner' ? 0.8 : 1.3
          if (dist < (2.2 * e.scale + 1) * reachK && invuln <= 0 && py < 1.2) {
            hurt(cfg.dmg, pos.x, pos.z)
          }
        }
      } else if (dist < startDist && e.cooldown <= 0) {
        e.windup = cfg.windup
      } else if (dist > startDist * 0.8) {
        pos.x += (dx / dist) * moveSpeed * dt
        pos.z += (dz / dist) * moveSpeed * dt
        walking = true
      }
      pos.x += e.vx * dt
      pos.z += e.vz * dt
      e.vx *= Math.max(0, 1 - dt * 7)
      e.vz *= Math.max(0, 1 - dt * 7)
      pos.y = walking ? Math.abs(Math.sin(e.walk)) * 0.06 * e.scale : 0
      if (walking) e.walk += dt * moveSpeed * 2.4
      e.group.rotation.y = Math.atan2(dx, dz)

      // Pose
      const windTotal = cfg.windup
      if (e.strike > 0) {
        e.armR.rotation.x = lerp(-3, -0.4, easeOut(1 - e.strike / 0.22))
      } else if (e.windup > 0) {
        e.armR.rotation.x = lerp(-1.25, -3, easeOut(1 - e.windup / windTotal))
      } else {
        e.armR.rotation.x = lerp(e.armR.rotation.x, -1.25, Math.min(1, dt * 8))
      }
      e.armL.rotation.x = Math.sin(e.walk) * 0.5
      e.legL.rotation.x = Math.sin(e.walk) * 0.6
      e.legR.rotation.x = -Math.sin(e.walk) * 0.6
      const glowK = e.windup > 0 ? 8 : 3
      e.glowMat.color.set(cfg.glow).multiplyScalar(glowK)
      e.bodyMat.emissive.setRGB(e.flash * 5, e.flash * 4, e.flash * 3)
    }

    // Separation
    for (const [i, a] of enemies.entries()) {
      for (const b of enemies.slice(i + 1)) {
        const dx = b.group.position.x - a.group.position.x
        const dz = b.group.position.z - a.group.position.z
        const d = Math.hypot(dx, dz) || 0.001
        const min = a.radius + b.radius
        if (d < min) {
          const push = (min - d) / 2
          a.group.position.x -= (dx / d) * push
          a.group.position.z -= (dz / d) * push
          b.group.position.x += (dx / d) * push
          b.group.position.z += (dz / d) * push
        }
      }
      const dx = a.group.position.x - px
      const dz = a.group.position.z - pz
      const d = Math.hypot(dx, dz) || 0.001
      const min = a.radius + 0.45
      if (d < min) {
        a.group.position.x += (dx / d) * (min - d)
        a.group.position.z += (dz / d) * (min - d)
      }
      const r = Math.hypot(a.group.position.x, a.group.position.z)
      if (r > PLAY_R) {
        a.group.position.x = (a.group.position.x / r) * PLAY_R
        a.group.position.z = (a.group.position.z / r) * PLAY_R
      }
    }

    // Deaths
    const alive: Array<Enemy> = []
    for (const e of enemies) {
      if (e.hp > 0) alive.push(e)
      else killEnemy(e)
    }
    enemies = alive

    // Phase changes
    if (hp <= 0) {
      hp = 0
      ev.onOver({ score, wave, kills })
      setPhase('over')
      releaseLock()
    } else if (phase === 'playing' && toSpawn === 0 && enemies.length === 0 && !awaitCenter) {
      points += 1
      hp = Math.min(stats.maxHp, hp + stats.waveHeal)
      awaitCenter = true
      swingT = -1
      clearArrows()
      emitSkills()
      emitHud()
    }

    if (phase === 'playing' && awaitCenter && Math.hypot(px, pz) < 2.4) {
      awaitCenter = false
      transitDir = 'down'
      transitT = 0
      setPhase('transit')
      noise(2.5, 80, 0.5)
    }

    if (phase === 'basement') {
      const bd = Math.hypot(px, pz - BOT_Z) || 0.001
      if (bd < 1.3) {
        px += (px / bd) * (1.3 - bd)
        pz += ((pz - BOT_Z) / bd) * (1.3 - bd)
      }
      nearBot = bd < 3.6
      const pd = Math.hypot(px - PAINT_X, pz - PAINT_Z) || 0.001
      if (pd < 1.3) {
        px += ((px - PAINT_X) / pd) * (1.3 - pd)
        pz += ((pz - PAINT_Z) / pd) * (1.3 - pd)
      }
      nearPaint = !nearBot && pd < 3.6
      const md = Math.hypot(px - MANNEQUIN_X, pz - MANNEQUIN_Z) || 0.001
      if (md < 1.6) {
        px += ((px - MANNEQUIN_X) / md) * (1.6 - md)
        pz += ((pz - MANNEQUIN_Z) / md) * (1.6 - md)
      }
      onPlatform = Math.hypot(px, pz) < 2.4
      if (onPlatform && leaveOk()) {
        transitDir = 'up'
        transitT = 0
        nearBot = false
        onPlatform = false
        setPhase('transit')
        noise(2.5, 80, 0.5)
      }
    }

    hudTimer += dt
    if (hudTimer > 0.08) {
      hudTimer = 0
      emitHud()
    }
  }

  function updateTransit(dt: number) {
    transitT = Math.min(1, transitT + dt / 3.4)
    const t = transitT
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
    platformY =
      transitDir === 'down' ? lerp(0, DOWN_Y, eased) : lerp(DOWN_Y, 0, eased)
    groundY = platformY
    const k = Math.min(1, dt * 3)
    px = lerp(px, 0, k)
    pz = lerp(pz, 0, k)
    vx = 0
    vz = 0
    vy = 0
    py = 0
    shake = Math.max(shake, 0.1)
    if (swingT >= 0) {
      swingT += dt
      if (swingT / swingDur >= 1) swingT = -1
    }
    hudTimer += dt
    if (hudTimer > 0.08) {
      hudTimer = 0
      emitHud()
    }
    if (t >= 1) {
      if (transitDir === 'down') {
        platformY = DOWN_Y
        groundY = DOWN_Y
        setPhase('basement')
        emitSkills()
      } else {
        platformY = 0
        groundY = 0
        startWave()
        setPhase('playing')
      }
      emitHud()
    }
  }

  function animate(dt: number, time: number) {
    // Camera
    const bob =
      py <= 0.001 ? Math.sin(bobT) * 0.045 * clamp01(Math.hypot(vx, vz) / 6) : 0
    const sx = shake > 0 ? (Math.random() - 0.5) * shake * 0.25 : 0
    const sy = shake > 0 ? (Math.random() - 0.5) * shake * 0.25 : 0
    camera.position.set(px + sx, 1.7 + groundY + py + bob + sy, pz)
    camera.rotation.set(
      pitch + (shake > 0 ? (Math.random() - 0.5) * shake * 0.05 : 0),
      yaw,
      roll,
    )
    const dashBoost = dashT > 0 ? 12 : 0
    camera.fov = lerp(
      camera.fov,
      78 + fovKick + dashBoost,
      Math.min(1, dt * 14),
    )
    camera.updateProjectionMatrix()

    // Sword
    let pose = POSE_IDLE
    if (swingT >= 0) {
      const p = swingT / swingDur
      if (p < 0.25) {
        pose = mixPose(POSE_IDLE, POSE_RAISED, easeOut(p / 0.25))
      } else if (p < 0.6) {
        pose = mixPose(POSE_RAISED, POSE_STRUCK, easeOut((p - 0.25) / 0.35))
      } else {
        const q = clamp01((p - 0.6) / 0.4)
        pose = mixPose(POSE_STRUCK, POSE_IDLE, q * q * (3 - 2 * q))
      }
    }
    const sway = swingT < 0 ? Math.sin(idleT * 1.7) * 0.006 : 0
    hand.position.set(
      pose.x + Math.sin(bobT * 0.5) * 0.008 * bob * 10,
      pose.y + sway + bob * 0.4,
      pose.z,
    )
    hand.rotation.set(pose.rx, pose.ry, pose.rz)

    // Sparks
    const dummy = new THREE.Object3D()
    for (const [i, p] of particles.entries()) {
      p.life -= dt
      p.vy -= 12 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.z += p.vz * dt
      if (p.y < 0.03) {
        p.y = 0.03
        p.vy *= -0.4
        p.vx *= 0.7
        p.vz *= 0.7
      }
      const s = Math.max(0, p.life / p.max)
      dummy.position.set(p.x, p.y, p.z)
      dummy.scale.setScalar(s * 1.6 + 0.1)
      dummy.updateMatrix()
      sparkMesh.setMatrixAt(i, dummy.matrix)
    }
    for (let i = particles.length; i < MAX_PARTICLES; i += 1) {
      dummy.scale.setScalar(0)
      dummy.updateMatrix()
      sparkMesh.setMatrixAt(i, dummy.matrix)
    }
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i]
      if (p !== undefined && p.life <= 0) particles.splice(i, 1)
    }
    sparkMesh.instanceMatrix.needsUpdate = true
    if (sparkMesh.instanceColor !== null)
      sparkMesh.instanceColor.needsUpdate = true

    // Debris
    for (let i = debris.length - 1; i >= 0; i -= 1) {
      const d = debris[i]
      if (d === undefined) continue
      d.life -= dt
      d.vy -= 16 * dt
      d.mesh.position.x += d.vx * dt
      d.mesh.position.y += d.vy * dt
      d.mesh.position.z += d.vz * dt
      d.mesh.rotation.x += d.sx * dt
      d.mesh.rotation.y += d.sy * dt
      if (d.mesh.position.y < 0.06) {
        d.mesh.position.y = 0.06
        d.vy *= -0.35
        d.vx *= 0.7
        d.vz *= 0.7
        d.sx *= 0.6
        d.sy *= 0.6
      }
      if (d.life <= 0) {
        scene.remove(d.mesh)
        debris.splice(i, 1)
      } else if (d.life < 0.6) {
        d.mesh.scale.multiplyScalar(0.94)
      }
    }

    // Embers
    for (const [i, m] of embers.entries()) {
      m.y += m.v * dt
      if (m.y > 12) m.y = 0
      dummy.position.set(m.x + Math.sin(time * 0.6 + m.phase) * 0.6, m.y, m.z)
      dummy.scale.setScalar(m.s)
      dummy.updateMatrix()
      emberMesh.setMatrixAt(i, dummy.matrix)
    }
    emberMesh.instanceMatrix.needsUpdate = true

    warm.intensity = 42 + Math.sin(time * 5) * 4
    cool.intensity = 42 + Math.cos(time * 4.3) * 4

    // Platform, lift pad and upgrade bot
    platform.position.y = platformY
    if (phase === 'basement') {
      padMat.color
        .set(leaveOk() ? 0x34d399 : 0xfbbf24)
        .multiplyScalar(3 + Math.sin(time * 5) * 1)
    } else {
      padMat.color.set(0xff7a1a).multiplyScalar(3)
    }
    botBody.position.y = Math.sin(time * 2) * 0.06
    bot.rotation.y = Math.atan2(px - bot.position.x, pz - bot.position.z)
    holoMat.opacity = 0.16 + Math.sin(time * 9) * 0.03
    antennaTip.scale.setScalar(1 + Math.sin(time * 6) * 0.3)
    paintBot.rotation.y = Math.atan2(px - PAINT_X, pz - PAINT_Z)
    pBody.position.y = Math.sin(time * 2 + 1) * 0.06
    for (const [i, sw] of swatches.entries()) {
      const a = time * 1.2 + (i / swatches.length) * Math.PI * 2
      sw.position.set(
        Math.cos(a) * 0.7,
        2.9 + Math.sin(a * 2) * 0.05,
        Math.sin(a) * 0.7,
      )
    }
    mannequin.group.rotation.y = time * 0.6
  }

  // ---------- Controls ----------
  function requestLock() {
    if (touchMode) return
    try {
      void Promise.resolve(canvas.requestPointerLock()).catch(() => {
        lockFailed()
      })
    } catch {
      lockFailed()
    }
  }
  // A browser refuses a new lock for a moment after Esc. Only a lock that has
  // never worked switches the game to drag-to-look.
  function lockFailed() {
    if (everLocked) return
    noLock = true
    ev.onNoLock()
  }
  function releaseLock() {
    dragging = false
    keys.clear()
    if (document.pointerLockElement === canvas) document.exitPointerLock()
  }

  function trySwing() {
    if (phase !== 'playing' || swingT >= 0) return
    swingT = 0
    swingDur = weaponDur()
    swingId += 1
    swingHit = false
    noise(0.22, 1400, 0.3)
  }

  const onLockChange = () => {
    locked = document.pointerLockElement === canvas
    if (locked) everLocked = true
    ev.onLock(locked)
    if (!locked) keys.clear()
  }
  const onLockError = () => {
    lockFailed()
  }
  const onBlur = () => {
    keys.clear()
    dragging = false
  }
  const onMouseMove = (e: MouseEvent) => {
    if (!inWorld() || treeOpen) return
    if (locked || (noLock && dragging)) {
      yaw -= e.movementX * 0.0022
      pitch = Math.min(1.25, Math.max(-1.25, pitch - e.movementY * 0.0022))
    }
  }
  const onMouseDown = (e: MouseEvent) => {
    if (!inWorld() || treeOpen) return
    if (phase === 'basement' && e.button === 0 && nearBot) {
      openTree()
      return
    }
    if (phase === 'basement' && e.button === 0 && nearPaint) {
      openPaint()
      return
    }
    if (locked) {
      if (e.button === 0) trySwing()
    } else if (noLock) {
      dragging = true
    }
  }
  const onMouseUp = () => {
    dragging = false
  }
  const onKeyDown = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase()
    if (inWorld() && !treeOpen && (locked || noLock || touchMode)) {
      if (
        [' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)
      ) {
        e.preventDefault()
      }
      keys.add(k)
      if (noLock && (k === 'f' || k === 'j' || k === 'enter')) trySwing()
      if (k === 'e') tryOpenTree()
      if (k === 'q') cycleWeapon()
      if (k === '1') setWeapon('sword')
      if (k === '2') setWeapon('bow')
      if (k === '3') setWeapon('spear')
      if (k === '4') setWeapon('hammer')
    }
  }
  const onKeyUp = (e: KeyboardEvent) => {
    keys.delete(e.key.toLowerCase())
  }

  document.addEventListener('pointerlockchange', onLockChange)
  document.addEventListener('pointerlockerror', onLockError)
  document.addEventListener('mousemove', onMouseMove)
  canvas.addEventListener('mousedown', onMouseDown)
  window.addEventListener('mouseup', onMouseUp)
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', onBlur)

  // ---------- Size and loop ----------
  function resize() {
    const w = Math.max(1, container.clientWidth)
    const h = Math.max(1, container.clientHeight)
    renderer.setSize(w, h, false)
    composer.setPixelRatio(renderer.getPixelRatio())
    composer.setSize(w, h)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(container)

  let raf = 0
  let last = performance.now()
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    const live = inWorld() && !treeOpen && (locked || noLock || touchMode)
    if (phase === 'transit') updateTransit(dt)
    else if (live) update(dt)
    animate(live ? dt : 0, now / 1000)
    composer.render(dt)
    raf = requestAnimationFrame(frame)
  }
  raf = requestAnimationFrame(frame)

  return {
    begin: () => {
      ensureAudio()
      resetRun()
      startWave()
      setPhase('playing')
      requestLock()
    },
    buy: (id) => {
      const skill = SKILLS.find((s) => s.id === id)
      if (skill === undefined || points < 1 || !isAvailable(skill, owned)) {
        return
      }
      owned.push(id)
      points -= 1
      recomputeStats()
      if (id === 'hull1') hp = stats.maxHp
      emitSkills()
      emitHud()
      tone(520, 1040, 0.25, 'sine', 0.2)
    },
    setWeapon,
    openPaint: () => {
      ensureAudio()
      openPaint()
    },
    setLook: (l) => {
      look = l
      applyLook(l)
      try {
        window.localStorage.setItem('steel-arena-look', JSON.stringify(l))
      } catch {
        // storage may be unavailable
      }
      ev.onLook(l)
      tone(480, 720, 0.12, 'sine', 0.15)
    },
    openTree: () => {
      ensureAudio()
      openTree()
    },
    closeTree: () => {
      treeOpen = false
      emitHud()
      requestLock()
    },
    lock: () => {
      ensureAudio()
      requestLock()
    },
    setTouch: (on) => {
      touchMode = on
      if (!on) {
        tMoveX = 0
        tMoveY = 0
      }
    },
    touchMove: (x, y) => {
      tMoveX = x
      tMoveY = y
    },
    touchLook: (dx, dy) => {
      if (!inWorld() || treeOpen) return
      yaw -= dx * 0.005
      pitch = Math.min(1.25, Math.max(-1.25, pitch - dy * 0.005))
    },
    touchAction: (action) => {
      ensureAudio()
      if (!inWorld() || treeOpen) return
      if (action === 'swing') trySwing()
      if (action === 'weapon') cycleWeapon()
      if (action === 'dash') dashReq = true
      if (action === 'jump') jumpReq = true
    },
    unlock: releaseLock,
    dispose: () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      document.removeEventListener('pointerlockchange', onLockChange)
      document.removeEventListener('pointerlockerror', onLockError)
      document.removeEventListener('mousemove', onMouseMove)
      canvas.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('mouseup', onMouseUp)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      releaseLock()
      composer.dispose()
      pmrem.dispose()
      renderer.dispose()
      if (audio !== null) void audio.close()
    },
  }
}