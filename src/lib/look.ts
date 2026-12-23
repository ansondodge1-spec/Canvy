export type ColorId =
  | 'ember' | 'azure' | 'toxic' | 'crimson' | 'violet' | 'gold' | 'steel'
  | 'plasma' | 'ice' | 'rust' | 'neon' | 'shadow' | 'pearl' | 'magenta' | 'lime'

export type ModelId = 'standard' | 'heavy' | 'slim' | 'spiked' | 'titan' | 'scout' | 'striker' | 'guardian'
export type Look = { color: ColorId; model: ModelId }
export const DEFAULT_LOOK: Look = { color: 'ember', model: 'standard' }

export const COLORS: ReadonlyArray<{ id: ColorId; title: string; body: number; glow: number }> = [
  { id: 'ember', title: 'Ember', body: 0x7a4a24, glow: 0xff7a1a },
  { id: 'azure', title: 'Azure', body: 0x2f5f8f, glow: 0x2bb6ff },
  { id: 'toxic', title: 'Toxic', body: 0x2f7a46, glow: 0x4ade80 },
  { id: 'crimson', title: 'Crimson', body: 0x8f2f36, glow: 0xff3b30 },
  { id: 'violet', title: 'Violet', body: 0x6a45a0, glow: 0xc084fc },
  { id: 'gold', title: 'Gold', body: 0xa88a26, glow: 0xfacc15 },
  { id: 'steel', title: 'Steel', body: 0x6b7280, glow: 0xe5e7eb },
  { id: 'plasma', title: 'Plasma', body: 0x5637a8, glow: 0x9b5cff },
  { id: 'ice', title: 'Glacier', body: 0x477d9b, glow: 0x8ceaff },
  { id: 'rust', title: 'Rust', body: 0x87472b, glow: 0xff9a52 },
  { id: 'neon', title: 'Neon', body: 0x244f45, glow: 0x00ffb3 },
  { id: 'shadow', title: 'Shadow', body: 0x292d3c, glow: 0x777caa },
  { id: 'pearl', title: 'Pearl', body: 0xb6b9c2, glow: 0xffffff },
  { id: 'magenta', title: 'Magenta', body: 0x873b78, glow: 0xff58d6 },
  { id: 'lime', title: 'Lime', body: 0x547a24, glow: 0xc4ff3d },
]

export const MODELS: ReadonlyArray<{ id: ModelId; title: string; text: string }> = [
  { id: 'standard', title: 'Standard', text: 'Balanced frame' },
  { id: 'heavy', title: 'Heavy', text: 'Broad, thick plating' },
  { id: 'slim', title: 'Slim', text: 'Light, narrow frame' },
  { id: 'spiked', title: 'Spiked', text: 'Armour with spikes' },
  { id: 'titan', title: 'Titan', text: 'Massive reinforced chassis' },
  { id: 'scout', title: 'Scout', text: 'Compact agile chassis' },
  { id: 'striker', title: 'Striker', text: 'Angular attack frame' },
  { id: 'guardian', title: 'Guardian', text: 'Heavy defensive frame' },
]

export function hex(n: number) {
  return `#${n.toString(16).padStart(6, '0')}`
}
