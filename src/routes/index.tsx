import { createFileRoute } from '@tanstack/react-router'
import { ArenaGame } from '#/components/ArenaGame.tsx'
import { PasswordGate } from '#/components/PasswordGate.tsx'
import { APP_NAME, AppMark } from '#/lib/app.ts'

export const Route = createFileRoute('/')({
  component: Game,
})

function Game() {
  return (
    <PasswordGate>
      <main className="mx-auto flex min-h-svh w-full max-w-6xl flex-col gap-4 px-4 py-6">
        <h1 className="flex items-center gap-2.5 font-heading text-2xl tracking-wide">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <AppMark className="size-4" />
          </span>
          {APP_NAME}
        </h1>
        <ArenaGame />
      </main>
    </PasswordGate>
  )
}
