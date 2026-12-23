import { useEffect, useState } from 'react'
import { Lock } from 'lucide-react'
import { Button } from '#/components/ui/button.tsx'
import { Input } from '#/components/ui/input.tsx'
import { Label } from '#/components/ui/label.tsx'
import { APP_NAME } from '#/lib/app.ts'

const PASSWORD = 'Doofenshmirtz'
const KEY = 'steel-arena-unlocked'

export function PasswordGate({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<'checking' | 'locked' | 'open'>('checking')
  const [value, setValue] = useState('')
  const [error, setError] = useState(false)

  useEffect(() => {
    setState(window.localStorage.getItem(KEY) === 'yes' ? 'open' : 'locked')
  }, [])

  if (state === 'checking') return null
  if (state === 'open') return children

  return (
    <main className="flex min-h-svh items-center justify-center p-4">
      <form
        className="flex w-full max-w-sm flex-col gap-4 rounded-xl border bg-card p-6 text-card-foreground"
        onSubmit={(e) => {
          e.preventDefault()
          if (value === PASSWORD) {
            window.localStorage.setItem(KEY, 'yes')
            setState('open')
          } else {
            setError(true)
          }
        }}
      >
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Lock className="size-5" />
          </span>
          <h1 className="font-heading text-2xl">{APP_NAME}</h1>
          <p className="text-sm text-muted-foreground">
            Enter the password to come in.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="site-password">Password</Label>
          <Input
            id="site-password"
            type="password"
            autoComplete="off"
            autoFocus
            value={value}
            aria-invalid={error}
            onChange={(e) => {
              setValue(e.target.value)
              setError(false)
            }}
          />
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              That password is not right. Try again.
            </p>
          ) : null}
        </div>
        <Button type="submit">Enter</Button>
      </form>
    </main>
  )
}
