import { useRef, useState } from 'react'
import { ArrowUp, Repeat, Swords, Zap } from 'lucide-react'
import { Button } from '#/components/ui/button.tsx'
import type { Engine } from '#/components/arena/engine.ts'

const STICK_RADIUS = 48

type Stick = { id: number; ox: number; oy: number }

export function TouchControls({ engine }: { engine: Engine | null }) {
  const stick = useRef<Stick | null>(null)
  const look = useRef<{ id: number; x: number; y: number } | null>(null)
  const [knob, setKnob] = useState<{
    ox: number
    oy: number
    dx: number
    dy: number
  } | null>(null)

  const moveStick = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = stick.current
    if (s === null || s.id !== e.pointerId) return
    let dx = e.clientX - s.ox
    let dy = e.clientY - s.oy
    const d = Math.hypot(dx, dy)
    if (d > STICK_RADIUS) {
      dx = (dx / d) * STICK_RADIUS
      dy = (dy / d) * STICK_RADIUS
    }
    setKnob({ ox: s.ox, oy: s.oy, dx, dy })
    engine?.touchMove(dx / STICK_RADIUS, dy / STICK_RADIUS)
  }

  const endStick = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stick.current?.id !== e.pointerId) return
    stick.current = null
    setKnob(null)
    engine?.touchMove(0, 0)
  }

  const act =
    (action: 'swing' | 'dash' | 'jump' | 'weapon') =>
    (e: React.PointerEvent) => {
      e.preventDefault()
      engine?.touchAction(action)
    }

  return (
    <div className="absolute inset-0 touch-none select-none">
      <div
        className="absolute inset-y-0 left-0 w-1/2 touch-none"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          const rect = e.currentTarget.getBoundingClientRect()
          stick.current = { id: e.pointerId, ox: e.clientX, oy: e.clientY }
          setKnob({
            ox: e.clientX - rect.left,
            oy: e.clientY - rect.top,
            dx: 0,
            dy: 0,
          })
        }}
        onPointerMove={(e) => {
          const s = stick.current
          if (s === null || s.id !== e.pointerId) return
          const rect = e.currentTarget.getBoundingClientRect()
          moveStick(e)
          setKnob((k) =>
            k === null
              ? k
              : { ...k, ox: s.ox - rect.left, oy: s.oy - rect.top },
          )
        }}
        onPointerUp={endStick}
        onPointerCancel={endStick}
      >
        {knob !== null ? (
          <div
            className="pointer-events-none absolute size-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-foreground/40 bg-foreground/10"
            style={{ left: knob.ox, top: knob.oy }}
          >
            <div
              className="absolute top-1/2 left-1/2 size-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground/60"
              style={{
                transform: `translate(calc(-50% + ${knob.dx}px), calc(-50% + ${knob.dy}px))`,
              }}
            />
          </div>
        ) : null}
      </div>

      <div
        className="absolute inset-y-0 top-16 right-0 w-1/2 touch-none"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          look.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
        }}
        onPointerMove={(e) => {
          const l = look.current
          if (l === null || l.id !== e.pointerId) return
          engine?.touchLook(e.clientX - l.x, e.clientY - l.y)
          l.x = e.clientX
          l.y = e.clientY
        }}
        onPointerUp={(e) => {
          if (look.current?.id === e.pointerId) look.current = null
        }}
        onPointerCancel={(e) => {
          if (look.current?.id === e.pointerId) look.current = null
        }}
      />

      <div className="absolute right-4 bottom-16 flex flex-col items-end gap-3">
        <Button
          size="icon-lg"
          variant="outline"
          aria-label="Switch weapon"
          className="size-14 rounded-full"
          onPointerDown={act('weapon')}
        >
          <Repeat />
        </Button>
        <Button
          size="icon-lg"
          variant="outline"
          aria-label="Switch weapon"
          className="size-14 rounded-full"
          onPointerDown={act('weapon')}
        >
          <Repeat />
        </Button>
        <Button
          size="icon-lg"
          variant="outline"
          aria-label="Jump"
          className="size-14 rounded-full"
          onPointerDown={act('jump')}
        >
          <ArrowUp />
        </Button>
        <div className="flex items-end gap-3">
          <Button
            size="icon-lg"
            variant="outline"
            aria-label="Dash"
            className="size-14 rounded-full"
            onPointerDown={act('dash')}
          >
            <Zap />
          </Button>
          <Button
            size="icon-lg"
            aria-label="Swing sword"
            className="size-20 rounded-full"
            onPointerDown={act('swing')}
          >
            <Swords className="size-8" />
          </Button>
        </div>
      </div>
    </div>
  )
}
