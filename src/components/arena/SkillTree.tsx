import { Button } from '#/components/ui/button.tsx'
import { Badge } from '#/components/ui/badge.tsx'
import { BRANCHES, SKILLS, isAvailable } from '#/components/arena/skills.ts'

export function SkillTree({
  points,
  owned,
  onBuy,
  onClose,
}: {
  points: number
  owned: ReadonlyArray<string>
  onBuy: (id: string) => void
  onClose: () => void
}) {
  return (
    <div className="absolute inset-0 overflow-y-auto bg-background/95 p-4 backdrop-blur-sm sm:p-6">
      <div className="mx-auto flex max-w-5xl flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-2xl">Upgrade bot</h2>
            <p className="text-sm text-muted-foreground">
              Spend your skill point, then step onto the platform to return.
            </p>
          </div>
          <Badge>
            {points} skill {points === 1 ? 'point' : 'points'}
          </Badge>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BRANCHES.map((branch) => {
            const skills = SKILLS.filter((s) => s.branch === branch.id)
            return (
              <section key={branch.id} className="flex flex-col gap-2">
                <div>
                  <h3 className="font-medium">{branch.title}</h3>
                  <p className="text-xs text-muted-foreground">
                    {branch.blurb}
                  </p>
                </div>
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((tier) => (
                  <div key={tier} className="flex flex-col gap-2">
                    {skills
                      .filter((s) => s.tier === tier)
                      .map((skill) => {
                        const has = owned.includes(skill.id)
                        const open = isAvailable(skill, owned)
                        const needs = skill.requires
                          .filter((r) => !owned.includes(r))
                          .map(
                            (r) => SKILLS.find((k) => k.id === r)?.title ?? r,
                          )
                        return (
                          <Button
                            key={skill.id}
                            variant={has ? 'secondary' : 'outline'}
                            disabled={has || !open || points < 1}
                            onClick={() => onBuy(skill.id)}
                            className="h-auto flex-col items-start gap-0.5 py-2 text-left whitespace-normal"
                          >
                            <span className="font-medium">{skill.title}</span>
                            <span className="text-xs font-normal text-muted-foreground">
                              {skill.text}
                            </span>
                            <span className="text-xs font-normal text-muted-foreground">
                              {has
                                ? 'Owned'
                                : needs.length > 0
                                  ? `Needs ${needs.join(' and ')}`
                                  : 'Costs 1 point'}
                            </span>
                          </Button>
                        )
                      })}
                  </div>
                ))}
              </section>
            )
          })}
        </div>

        <div className="flex justify-end">
          <Button onClick={onClose}>Back to the platform</Button>
        </div>
      </div>
    </div>
  )
}
