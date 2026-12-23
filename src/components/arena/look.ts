export type ColorId =
  | 'ember' | 'azure' | 'toxic' | 'crimson' | 'violet' | 'gold' | 'steel'
  | 'plasma' | 'ice' | 'rust' | 'neon' | 'shadow' | 'pearl' | 'magenta' | 'lime'
  | 'cobalt' | 'copper' | 'rose' | 'mint' | 'amber' | 'arctic' | 'obsidian' | 'sunset'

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
  { id: 'cobalt', title: 'Cobalt', body: 0x183b83, glow: 0x4d83ff },
  { id: 'copper', title: 'Copper', body: 0x754329, glow: 0xffad70 },
  { id: 'rose', title: 'Rose', body: 0x843d55, glow: 0xff86a9 },
  { id: 'mint', title: 'Mint', body: 0x367b70, glow: 0x83ffe1 },
  { id: 'amber', title: 'Amber', body: 0x80521b, glow: 0xffc04a },
  { id: 'arctic', title: 'Arctic', body: 0x477c91, glow: 0xc2f4ff },
  { id: 'obsidian', title: 'Obsidian', body: 0x171923, glow: 0x9aa1b8 },
  { id: 'sunset', title: 'Sunset', body: 0x883c38, glow: 0xff765e },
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
