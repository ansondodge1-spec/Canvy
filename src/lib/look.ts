export type ColorId =
  | 'ember'
  | 'azure'
  | 'toxic'
  | 'crimson'
  | 'violet'
  | 'gold'
  | 'steel'

export type ModelId = 'standard' | 'heavy' | 'slim' | 'spiked'

export type Look = { color: ColorId; model: ModelId }

export const DEFAULT_LOOK: Look = { color: 'ember', model: 'standard' }

export const COLORS: ReadonlyArray<{
  id: ColorId
  title: string
  body: number
  glow: number
}> = [
  { id: 'ember', title: 'Ember', body: 0x7a4a24, glow: 0xff7a1a },
  { id: 'azure', title: 'Azure', body: 0x2f5f8f, glow: 0x2bb6ff },
  { id: 'toxic', title: 'Toxic', body: 0x2f7a46, glow: 0x4ade80 },
  { id: 'crimson', title: 'Crimson', body: 0x8f2f36, glow: 0xff3b30 },
  { id: 'violet', title: 'Violet', body: 0x6a45a0, glow: 0xc084fc },
  { id: 'gold', title: 'Gold', body: 0xa88a26, glow: 0xfacc15 },
  { id: 'steel', title: 'Steel', body: 0x6b7280, glow: 0xe5e7eb },
]

export const MODELS: ReadonlyArray<{
  id: ModelId
  title: string
  text: string
}> = [
  { id: 'standard', title: 'Standard', text: 'Balanced frame' },
  { id: 'heavy', title: 'Heavy', text: 'Broad, thick plating' },
  { id: 'slim', title: 'Slim', text: 'Light, narrow frame' },
  { id: 'spiked', title: 'Spiked', text: 'Armour with spikes' },
]

export function hex(n: number) {
  return `#${n.toString(16).padStart(6, '0')}`
}
