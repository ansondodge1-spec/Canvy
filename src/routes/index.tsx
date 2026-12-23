import { createFileRoute } from '@tanstack/react-router'
import { definePage, guardRoute, pageHead } from '@softr/sdk'
import { ArenaGame } from '#/components/ArenaGame.tsx'
import { PasswordGate } from '#/components/PasswordGate.tsx'
import { APP_NAME, AppMark } from '#/lib/app.ts'

const pageSettings = definePage({
  name: 'Game',
  title: 'Steel Arena',
  visibility: { userGroupTypes: ['NON_LOGGED_IN_USERS', 'LOGGED_IN_USERS'] },
})

export const Route = createFileRoute('/')({
  beforeLoad: guardRoute(pageSettings),
  head: pageHead(pageSettings),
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
