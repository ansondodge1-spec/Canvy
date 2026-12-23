import { useEffect, useRef, useState } from 'react'
import { Maximize } from 'lucide-react'
import { Badge } from '#/components/ui/badge.tsx'
import { Button } from '#/components/ui/button.tsx'
import { PaintStation } from '#/components/arena/PaintStation.tsx'
import { SkillTree } from '#/components/arena/SkillTree.tsx'
import { DEFAULT_LOOK } from '#/components/arena/look.ts'
import type { Look } from '#/components/arena/look.ts'
import { TouchControls } from '#/components/arena/TouchControls.tsx'
import { WEAPONS, createEngine } from '#/components/arena/engine.ts'
import type {
  Engine,
  Hud,
  Phase,
  SkillState,
  Summary,
} from '#/components/arena/engine.ts'

const EMPTY_HUD: Hud = {
  wave: 1,
  score: 0,
  hp: 100,
  maxHp: 100,
  dash: 1,
  left: 0,
  kills: 0,
  points: 0,
  nearBot: false,
  onPlatform: false,
  canLeave: false,
  lift: 'none',
  weapon: 'sword',
  weapons: ['sword'],
  nearPaint: false,
}

export function ArenaGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const engineRef = useRef<Engine | null>(null)
  const [phase, setPhase] = useState<Phase>('menu')
  const [hud, setHud] = useState<Hud>(EMPTY_HUD)
  const [skills, setSkills] = useState<SkillState>({ points: 0, owned: [] })
  const [treeOpen, setTreeOpen] = useState(false)
  const [paintOpen, setPaintOpen] = useState(false)
  const [look, setLook] = useState<Look>(DEFAULT_LOOK)
  const [summary, setSummary] = useState<Summary>({
    score: 0,
    wave: 0,
    kills: 0,
  })
  const [best, setBest] = useState(0)
  const [locked, setLocked] = useState(false)
  const [noLock, setNoLock] = useState(false)
  const [hitKey, setHitKey] = useState(0)
  const [hitKill, setHitKill] = useState(false)
  const [hurtKey, setHurtKey] = useState(0)
  const [failed, setFailed] = useState(false)
  const [touch, setTouch] = useState(false)
  const [ready, setReady] = useState<Engine | null>(null)
  const [commentIndex, setCommentIndex] = useState(0)
  const commentary = [
    ['Rivet', 'That robot has the tactical awareness of a traffic cone.'],
    ['Bolt', 'I have seen shopping carts with better steering.'],
    ['Rivet', 'A bold strategy: run directly into the problem.'],
    ['Bolt', 'Somebody tell that bot the floor is not a trampoline.'],
    ['Rivet', 'The crowd is on its feet. The robots are mostly on the floor.'],
    ['Bolt', 'That was less a dodge and more an unscheduled dance move.'],
    ['Rivet', 'Steel nerves! Questionable navigation, but steel nerves.'],
    ['Bolt', 'Our repair crew just sighed in three different languages.'],
  ]

  useEffect(() => {
    if (phase !== 'playing') return
    const timer = window.setInterval(() => setCommentIndex((i) => (i + 1) % commentary.length), 6500)
    return () => window.clearInterval(timer)
  }, [phase])

  useEffect(() => {
    const stored = Number(window.localStorage.getItem('steel-arena-best'))
    if (Number.isFinite(stored)) setBest(stored)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (canvas === null || container === null) return
    let engine: Engine
    try {
      engine = createEngine(canvas, container, {
        onPhase: (p) => {
          setPhase(p)
          if (p !== 'basement') {
            setTreeOpen(false)
            setPaintOpen(false)
          }
        },
        onPaint: () => setPaintOpen(true),
        onLook: setLook,
        onHud: setHud,
        onSkills: setSkills,
        onTree: () => setTreeOpen(true),
        onOver: (s) => {
          setSummary(s)
          setBest((prev) => {
            const next = Math.max(prev, s.score)
            window.localStorage.setItem('steel-arena-best', String(next))
            return next
          })
        },
        onLock: setLocked,
        onNoLock: () => setNoLock(true),
        onHit: (kill) => {
          setHitKill(kill)
          setHitKey((k) => k + 1)
        },
        onHurt: () => setHurtKey((k) => k + 1),
      })
    } catch {
      setFailed(true)
      return
    }
    engineRef.current = engine
    const coarse = window.matchMedia('(pointer: coarse)').matches
    engine.setTouch(coarse)
    setTouch(coarse)
    setReady(engine)
    return () => {
      engine.dispose()
      engineRef.current = null
      setReady(null)
    }
  }, [])

  const hpPct = Math.max(0, (hud.hp / hud.maxHp) * 100)
  const inWorld = phase === 'playing' || phase === 'basement'
  const overlayOpen = treeOpen || paintOpen
  const paused = phase === 'playing' && !locked && !noLock && !touch && !overlayOpen

  const closeTree = () => {
    setTreeOpen(false)
    setPaintOpen(false)
    engineRef.current?.closeTree()
  }

  const fullscreen = () => {
    const el = containerRef.current
    if (el === null) return
    if (document.fullscreenElement === null) {
      void el.requestFullscreen().catch(() => undefined)
    } else {
      void document.exitFullscreen()
    }
  }

  const title =
    phase === 'basement'
      ? 'Upgrade bay'
      : phase === 'transit'
        ? `Wave ${hud.wave} cleared`
        : `Wave ${hud.wave}`

  let prompt = ''
  if (phase === 'playing' && hud.left === 0 && hud.wave > 0) {
    prompt = 'Wave cleared — walk to the centre platform to lower into the upgrade bay.'
  }
  if (phase === 'basement') {
    if (hud.onPlatform && !hud.canLeave) {
      prompt = 'Spend your skill point at the upgrade bot first'
    } else if (hud.nearBot) {
      prompt = touch ? '' : 'Press E to open the skill tree'
    } else if (hud.nearPaint) {
      prompt = touch ? '' : "Press E to change your robot's colour and model"
    } else if (hud.canLeave) {
      prompt = 'Step onto the glowing platform to return to the arena'
    } else {
      prompt = 'Walk over to the upgrade bot'
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div
        ref={containerRef}
        className="relative aspect-[3/4] w-full overflow-hidden rounded-xl border bg-background sm:aspect-video"
      >
        <canvas
          ref={canvasRef}
          className="size-full"
          aria-label="Steel Arena first-person game"
        />

        {failed ? (
          <Overlay>
            <h2 className="font-heading text-3xl">Graphics unavailable</h2>
            <p className="max-w-md text-sm text-muted-foreground">
              This browser could not start 3D graphics. Try a recent version of
              Chrome, Edge, Firefox or Safari with hardware acceleration on.
            </p>
          </Overlay>
        ) : null}

        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.55) 100%)',
          }}
        />

        {hurtKey > 0 ? (
          <div
            key={hurtKey}
            className="pointer-events-none absolute inset-0 animate-out fade-out duration-500 fill-mode-forwards"
            style={{
              background:
                'radial-gradient(ellipse at center, transparent 30%, rgba(220,30,30,0.6) 100%)',
            }}
          />
        ) : null}

        {phase === 'playing' || phase === 'transit' || phase === 'basement' ? (
          <>
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-4 p-4 text-sm">
              <div className="flex flex-col gap-1">
                <p className="font-heading text-2xl tracking-wide">{title}</p>
                <p className="text-muted-foreground">
                  {phase === 'playing'
                    ? `Robots left ${hud.left} · Score ${hud.score} · Best ${best}`
                    : `Score ${hud.score} · Best ${best}`}
                </p>
                <div>
                  <Badge variant={skills.points > 0 ? 'default' : 'secondary'}>
                    {skills.points} skill{' '}
                    {skills.points === 1 ? 'point' : 'points'}
                  </Badge>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="pointer-events-auto"
                onClick={fullscreen}
              >
                <Maximize data-icon="inline-start" />
                Fullscreen
              </Button>
            </div>

            {phase === 'transit' ? (
              <div className="pointer-events-none absolute inset-x-0 top-1/3 text-center">
                <p className="font-heading text-2xl">
                  {hud.lift === 'down'
                    ? 'Lowering to the upgrade bay…'
                    : 'Rising to the arena…'}
                </p>
              </div>
            ) : null}

            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 p-4">
              {prompt !== '' ? (
                <p className="mb-1 rounded-md bg-background/80 px-3 py-1 text-sm">
                  {prompt}
                </p>
              ) : null}
              {phase === 'basement' && hud.nearBot ? (
                <Button
                  className="pointer-events-auto mb-1"
                  onClick={() => engineRef.current?.openTree()}
                >
                  Open upgrade menu
                </Button>
              ) : null}
              {hud.weapons.length > 1 ? (
                <div className="pointer-events-auto mb-1 flex gap-1">
                  {WEAPONS.filter((w) => hud.weapons.includes(w.id)).map(
                    (w) => (
                      <Button
                        key={w.id}
                        size="xs"
                        variant={hud.weapon === w.id ? 'default' : 'outline'}
                        onClick={() => engineRef.current?.setWeapon(w.id)}
                      >
                        {WEAPONS.findIndex((x) => x.id === w.id) + 1} {w.title}
                      </Button>
                    ),
                  )}
                </div>
              ) : null}
              {phase === 'basement' && touch && hud.nearPaint ? (
                <Button
                  className="pointer-events-auto mb-1"
                  onClick={() => engineRef.current?.openPaint()}
                >
                  Change look
                </Button>
              ) : null}
              <div className="flex w-full max-w-md items-center gap-3 text-xs">
                <span className="w-10 text-muted-foreground">Hull</span>
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-muted/70">
                  <div
                    className="h-full bg-primary transition-[width]"
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
              </div>
              <div className="flex w-full max-w-md items-center gap-3 text-xs">
                <span className="w-10 text-muted-foreground">Dash</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted/70">
                  <div
                    className="h-full bg-foreground/80"
                    style={{ width: `${Math.round(hud.dash * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            {phase === 'playing' ? (
              <>
              <div className="pointer-events-none absolute right-4 top-24 max-w-xs rounded-lg border border-border/60 bg-background/75 px-3 py-2 text-left text-xs backdrop-blur-sm">
                <p className="font-semibold text-primary">{commentary[commentIndex][0]} &amp; {commentary[commentIndex][0] === 'Rivet' ? 'Bolt' : 'Rivet'}</p>
                <p>{commentary[commentIndex][1]}</p>
              </div>
              <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                <div className="size-1.5 rounded-full bg-foreground/80" />
                {hitKey > 0 ? (
                  <div
                    key={hitKey}
                    className={
                      hitKill
                        ? 'absolute top-1/2 left-1/2 size-10 -translate-x-1/2 -translate-y-1/2 rotate-45 animate-out fade-out zoom-out-150 border-2 border-primary duration-300 fill-mode-forwards'
                        : 'absolute top-1/2 left-1/2 size-7 -translate-x-1/2 -translate-y-1/2 rotate-45 animate-out fade-out zoom-out-125 border-2 border-foreground duration-200 fill-mode-forwards'
                    }
                  />
                ) : null}
              </div>
              </>
            ) : null}
          </>
        ) : null}

        {paintOpen ? (
          <PaintStation
            look={look}
            onChange={(l) => engineRef.current?.setLook(l)}
            onClose={closeTree}
          />
        ) : null}

        {inWorld && touch && !overlayOpen ? (
          <TouchControls engine={ready} />
        ) : null}

        {treeOpen ? (
          <SkillTree
            points={skills.points}
            owned={skills.owned}
            onBuy={(id) => engineRef.current?.buy(id)}
            onClose={closeTree}
          />
        ) : null}

        {paused ? (
          <Overlay>
            <h2 className="font-heading text-3xl">Paused</h2>
            <p className="text-sm text-muted-foreground">
              Click to jump back in.
            </p>
            <Button size="lg" onClick={() => engineRef.current?.lock()}>
              Resume
            </Button>
          </Overlay>
        ) : null}

        {phase === 'menu' && !failed ? (
          <Overlay>
            <h2 className="font-heading text-4xl">Enter the arena</h2>
            <p className="max-w-lg text-sm text-muted-foreground">
              You are a robot gladiator in first person. Cut down every rival to
              clear a wave and earn a skill point. The centre platform then
              lowers you into the upgrade bay to spend it.
            </p>
            <Controls />
            <Button size="lg" onClick={() => engineRef.current?.begin()}>
              Start fighting
            </Button>
          </Overlay>
        ) : null}

        {phase === 'over' ? (
          <Overlay>
            <h2 className="font-heading text-4xl">Scrapped</h2>
            <p className="text-sm text-muted-foreground">
              You reached wave {summary.wave} with {summary.kills} kills and a
              score of {summary.score}.
            </p>
            <Button size="lg" onClick={() => engineRef.current?.begin()}>
              Fight again
            </Button>
          </Overlay>
        ) : null}
      </div>

      <p className="mt-3 text-center text-xs text-muted-foreground">
        {touch
          ? 'Left thumb to move, drag on the right to look, then use the buttons to swing, dash and jump'
          : noLock
            ? 'Mouse capture is blocked here: drag to look, W A S D to move, F to swing, Shift to dash, Space to jump, E to use the bot. Open the page in its own tab for full mouse control.'
            : 'W A S D to move, mouse to look, click to swing, Shift to dash, Space to jump, E to use the upgrade bot, 1-4 or Q to switch weapons, Esc to pause'}
      </p>
    </div>
  )
}

function Overlay({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center gap-4 overflow-y-auto bg-background/80 p-6 text-center backdrop-blur-sm *:first:mt-auto *:last:mb-auto">
      {children}
    </div>
  )
}

function Controls() {
  const items = [
    ['W A S D', 'Move'],
    ['Mouse', 'Look'],
    ['Click', 'Swing sword'],
    ['Shift', 'Dash'],
    ['Space', 'Jump'],
    ['E', 'Use upgrade bot'],
  ]
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-6">
      {items.map(([key, what]) => (
        <div key={key}>
          <dt className="font-medium">{key}</dt>
          <dd className="text-muted-foreground">{what}</dd>
        </div>
      ))}
    </dl>
  )
}
