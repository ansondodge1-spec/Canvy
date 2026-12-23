import { Button } from '#/components/ui/button.tsx'
import { COLORS, MODELS, hex } from '#/components/arena/look.ts'
import type { Look } from '#/components/arena/look.ts'

export function PaintStation({
  look,
  onChange,
  onClose,
}: {
  look: Look
  onChange: (look: Look) => void
  onClose: () => void
}) {
  return (
    <div className="absolute inset-0 overflow-y-auto bg-background/95 p-4 backdrop-blur-sm sm:p-6">
      <div className="mx-auto flex max-w-2xl flex-col gap-5">
        <div>
          <h2 className="font-heading text-2xl">Paint bot</h2>
          <p className="text-sm text-muted-foreground">
            Pick a colour and a model. Your robot on the stand and your arm in
            the arena change right away.
          </p>
        </div>

        <section className="flex flex-col gap-2">
          <h3 className="font-medium">Colour</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {COLORS.map((c) => (
              <Button
                key={c.id}
                variant={look.color === c.id ? 'secondary' : 'outline'}
                aria-pressed={look.color === c.id}
                onClick={() => onChange({ ...look, color: c.id })}
                className="justify-start gap-2"
              >
                <span
                  className="size-4 shrink-0 rounded-full"
                  style={{
                    backgroundColor: hex(c.glow),
                    boxShadow: `0 0 0 3px ${hex(c.body)}`,
                  }}
                />
                {c.title}
              </Button>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <h3 className="font-medium">Model</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {MODELS.map((m) => (
              <Button
                key={m.id}
                variant={look.model === m.id ? 'secondary' : 'outline'}
                aria-pressed={look.model === m.id}
                onClick={() => onChange({ ...look, model: m.id })}
                className="h-auto flex-col items-start gap-0.5 py-2 text-left whitespace-normal"
              >
                <span className="font-medium">{m.title}</span>
                <span className="text-xs font-normal text-muted-foreground">
                  {m.text}
                </span>
              </Button>
            ))}
          </div>
        </section>

        <div className="flex justify-end">
          <Button onClick={onClose}>Done</Button>
        </div>
      </div>
    </div>
  )
}
