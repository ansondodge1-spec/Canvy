export type BranchId =
  | 'blade'
  | 'hull'
  | 'rig'
  | 'bow'
  | 'spear'
  | 'hammer'
  | 'elem'

export type Skill = {
  id: string
  branch: BranchId
  tier: number
  title: string
  text: string
  requires: ReadonlyArray<string>
}

export const BRANCHES: ReadonlyArray<{
  id: BranchId
  title: string
  blurb: string
}> = [
  { id: 'blade', title: 'Blade', blurb: 'Hit harder and faster' },
  { id: 'hull', title: 'Hull', blurb: 'Survive longer' },
  { id: 'rig', title: 'Rig', blurb: 'Move and dash better' },
  { id: 'bow', title: 'Bow', blurb: 'Ranged arrows' },
  { id: 'spear', title: 'Spear', blurb: 'Long reach thrusts' },
  { id: 'hammer', title: 'Hammer', blurb: 'Crushing slams' },
  { id: 'elem', title: 'Flame and poison', blurb: 'Burn and poison rivals' },
]

function skill(
  id: string,
  branch: BranchId,
  tier: number,
  title: string,
  text: string,
  requires: ReadonlyArray<string>,
): Skill {
  return { id, branch, tier, title, text, requires }
}

export const SKILLS: ReadonlyArray<Skill> = [
  // Blade
  skill('blade1', 'blade', 0, 'Sharper edge', '+1 sword damage', []),
  skill('blade2', 'blade', 1, 'Long arm', '+0.6 m sword reach', ['blade1']),
  skill('blade3', 'blade', 1, 'Quick wrists', 'Swing 25% faster', ['blade1']),
  skill('blade4', 'blade', 2, 'Critical edge', '25% of hits deal double damage', ['blade2', 'blade3']),
  skill('blade5', 'blade', 3, 'Wide arc', 'Sword hits a much wider arc', ['blade4']),
  skill('blade6', 'blade', 4, 'Leech edge', 'Repair 3 hull for every kill', ['blade5']),
  skill('blade7', 'blade', 5, 'Reaching blade', '+0.8 m sword reach', ['blade6']),
  skill('blade8', 'blade', 6, 'Heavy steel', '+1 damage with every weapon', ['blade7']),
  skill('blade9', 'blade', 7, 'Executioner', 'Critical hits deal triple', ['blade8']),
  skill('blade10', 'blade', 8, 'Monomolecular edge', '+1 weapon damage', ['blade9']),
  skill('blade11', 'blade', 9, 'Extended guard', '+0.4 m melee reach', ['blade10']),
  skill('blade12', 'blade', 10, 'Servo rhythm', 'Swing 10% faster', ['blade11']),
  skill('blade13', 'blade', 11, 'Precision core', '+10% critical chance', ['blade12']),
  skill('blade14', 'blade', 12, 'Titan cutter', '+2 weapon damage', ['blade13']),

  // Hull
  skill('hull1', 'hull', 0, 'Plating', '+30 max hull and a full repair', []),
  skill('hull2', 'hull', 1, 'Field repair', 'Repair 25 extra hull after each wave', ['hull1']),
  skill('hull3', 'hull', 1, 'Hardened armour', 'Take 25% less damage', ['hull1']),
  skill('hull4', 'hull', 2, 'Regenerator', 'Slowly repair hull during a fight', ['hull2', 'hull3']),
  skill('hull5', 'hull', 3, 'Reinforced frame', '+40 max hull', ['hull4']),
  skill('hull6', 'hull', 4, 'Ablative coat', 'Take 15% less damage', ['hull5']),
  skill('hull7', 'hull', 5, 'Repair drones', 'Repair 30 extra hull after each wave', ['hull6']),
  skill('hull8', 'hull', 6, 'Shock absorbers', 'Stay safe longer after a hit', ['hull7']),
  skill('hull9', 'hull', 7, 'Last stand', 'Once per wave, survive a deadly hit', ['hull8']),
  skill('hull10', 'hull', 8, 'Ceramic layers', '+25 max hull', ['hull9']),
  skill('hull11', 'hull', 9, 'Impact mesh', 'Take 10% less damage', ['hull10']),
  skill('hull12', 'hull', 10, 'Nanite swarm', 'Regenerate 1 extra hull per second', ['hull11']),
  skill('hull13', 'hull', 11, 'Wave reserves', 'Repair 20 extra hull after each wave', ['hull12']),
  skill('hull14', 'hull', 12, 'Fortress frame', '+35 max hull', ['hull13']),

  // Rig
  skill('rig1', 'rig', 0, 'Servo boost', '+15% move speed', []),
  skill('rig2', 'rig', 1, 'Quick recharge', 'Dash recharges 35% faster', ['rig1']),
  skill('rig3', 'rig', 1, 'Double jump', 'Jump once more in mid-air', ['rig1']),
  skill('rig4', 'rig', 2, 'Ram dash', 'Dashing through robots hurts and shoves them', ['rig2', 'rig3']),
  skill('rig5', 'rig', 3, 'Overdrive', '+15% move speed', ['rig4']),
  skill('rig6', 'rig', 4, 'Capacitors', 'Dash recharges 25% faster', ['rig5']),
  skill('rig7', 'rig', 5, 'Triple jump', 'Jump twice more in mid-air', ['rig6']),
  skill('rig8', 'rig', 6, 'Long dash', 'Dash travels further', ['rig7']),
  skill('rig9', 'rig', 7, 'Battering ram', 'Ram dash deals much more damage', ['rig8']),
  skill('rig10', 'rig', 8, 'Turbo servos', '+10% move speed', ['rig9']),
  skill('rig11', 'rig', 9, 'Dash cells', 'Dash recharges 10% faster', ['rig10']),
  skill('rig12', 'rig', 10, 'Air control', 'Unlock a third jump', ['rig11']),
  skill('rig13', 'rig', 11, 'Overclocked dash', 'Dash recharges 15% faster', ['rig12']),
  skill('rig14', 'rig', 12, 'Velocity drive', '+10% move speed', ['rig13']),

  // Bow
  skill('bow1', 'bow', 0, 'Recurve bow', 'Unlock a ranged bow that fires fast arrows', []),
  skill('bow2', 'bow', 1, 'Swift draw', 'Bow fires 35% faster', ['bow1']),
  skill('bow3', 'bow', 1, 'Piercing heads', 'Arrows pass through robots', ['bow1']),
  skill('bow4', 'bow', 2, 'Twin shot', 'Bow fires two arrows at once', ['bow2', 'bow3']),
  skill('bow5', 'bow', 3, 'Hunter draw', 'Bow fires 25% faster', ['bow4']),
  skill('bow6', 'bow', 4, 'Heavy arrows', 'Arrows deal +2 damage', ['bow5']),
  skill('bow7', 'bow', 5, 'Triple shot', 'Bow fires three arrows at once', ['bow6']),
  skill('bow8', 'bow', 6, 'Eagle eye', 'Arrows fly much faster and flatter', ['bow7']),
  skill('bow9', 'bow', 7, 'Explosive tips', 'Arrows blast robots near the target', ['bow8']),
  skill('bow10', 'bow', 8, 'Carbon limbs', 'Bow fires 10% faster', ['bow9']),
  skill('bow11', 'bow', 9, 'Razor fletching', 'Arrows deal +2 damage', ['bow10']),
  skill('bow12', 'bow', 10, 'Four-string volley', 'Fire one additional arrow', ['bow11']),
  skill('bow13', 'bow', 11, 'Rail-guided shafts', 'Arrows fly faster', ['bow12']),
  skill('bow14', 'bow', 12, 'Siege tips', 'Arrows deal +3 damage', ['bow13']),

  // Spear
  skill('spear1', 'spear', 0, 'Lancer spear', 'Unlock a long spear that thrusts through a line of robots', []),
  skill('spear2', 'spear', 1, 'Longer shaft', 'Spear reaches 1.2 m further', ['spear1']),
  skill('spear3', 'spear', 1, 'Quick thrust', 'Spear attacks 30% faster', ['spear1']),
  skill('spear4', 'spear', 2, 'Impaler', 'Spear deals +2 damage', ['spear2', 'spear3']),
  skill('spear5', 'spear', 3, 'Broad head', 'Spear thrusts in a wider cone', ['spear4']),
  skill('spear6', 'spear', 4, 'Barbed point', 'Spear deals +2 damage', ['spear5']),
  skill('spear7', 'spear', 5, 'Extended haft', 'Spear reaches 1.5 m further', ['spear6']),
  skill('spear8', 'spear', 6, 'Lightning jabs', 'Spear attacks 30% faster', ['spear7']),
  skill('spear9', 'spear', 7, 'Skewer', 'Spear hits throw robots far back', ['spear8']),
  skill('spear10', 'spear', 8, 'Tempered point', 'Spear deals +2 damage', ['spear9']),
  skill('spear11', 'spear', 9, 'Long pike', '+1 m spear reach', ['spear10']),
  skill('spear12', 'spear', 10, 'Rapid lunge', 'Spear attacks 15% faster', ['spear11']),
  skill('spear13', 'spear', 11, 'Piercer head', 'Spear deals +2 damage', ['spear12']),
  skill('spear14', 'spear', 12, 'Grand lancer', '+1 m spear reach', ['spear13']),

  // Hammer
  skill('hammer1', 'hammer', 0, 'Siege hammer', 'Unlock a slow hammer with heavy damage and knockback', []),
  skill('hammer2', 'hammer', 1, 'Heavy head', 'Hammer deals +2 damage', ['hammer1']),
  skill('hammer3', 'hammer', 1, 'Shock slam', 'Hammer hits robots all around you', ['hammer1']),
  skill('hammer4', 'hammer', 2, 'Earthquake', 'Each slam shakes and hurts every robot nearby', ['hammer2', 'hammer3']),
  skill('hammer5', 'hammer', 3, 'Granite head', 'Hammer deals +2 damage', ['hammer4']),
  skill('hammer6', 'hammer', 4, 'Light handle', 'Hammer swings 25% faster', ['hammer5']),
  skill('hammer7', 'hammer', 5, 'Wide slam', 'Hammer reaches 1 m further', ['hammer6']),
  skill('hammer8', 'hammer', 6, 'Stagger', 'Hammer hits stun robots for a moment', ['hammer7']),
  skill('hammer9', 'hammer', 7, 'Cataclysm', 'Earthquakes reach much further and hurt more', ['hammer8']),
  skill('hammer10', 'hammer', 8, 'Meteor core', 'Hammer deals +2 damage', ['hammer9']),
  skill('hammer11', 'hammer', 9, 'Shockwave ring', 'Hammer reaches 0.8 m further', ['hammer10']),
  skill('hammer12', 'hammer', 10, 'Counterweight', 'Hammer swings 10% faster', ['hammer11']),
  skill('hammer13', 'hammer', 11, 'Seismic plates', 'Earthquake effect gains power', ['hammer12']),
  skill('hammer14', 'hammer', 12, 'Worldbreaker', 'Hammer deals +3 damage', ['hammer13']),

  // Flame and poison
  skill('elem1', 'elem', 0, 'Flame edge', 'Your weapons set robots on fire', []),
  skill('elem2', 'elem', 0, 'Venom coating', 'Your weapons poison robots', []),
  skill('elem3', 'elem', 1, 'Slow burn', 'Fire lasts twice as long', ['elem1']),
  skill('elem4', 'elem', 1, 'Deep toxin', 'Poison hurts twice as much', ['elem2']),
  skill('elem5', 'elem', 2, 'Wildfire', 'Burning robots set nearby robots alight', ['elem3']),
  skill('elem6', 'elem', 2, 'Plague', 'Poisoned robots spread poison when they die', ['elem4']),
  skill('elem7', 'elem', 3, 'Inferno', 'Fire deals double damage', ['elem5']),
  skill('elem8', 'elem', 3, 'Sluggish toxin', 'Poisoned robots move 40% slower', ['elem6']),
  skill('elem9', 'elem', 4, 'Chemical reaction', 'Robots that burn and are poisoned take heavy extra damage', ['elem7', 'elem8']),
  skill('elem10', 'elem', 5, 'Blue flame', 'Elemental weapon damage +1', ['elem9']),
  skill('elem11', 'elem', 6, 'Caustic mist', 'Elemental damage +1', ['elem10']),
  skill('elem12', 'elem', 7, 'Thermal coating', 'All weapons deal +1 damage', ['elem11']),
  skill('elem13', 'elem', 8, 'Corrosive shell', 'Take 10% less damage', ['elem12']),
  skill('elem14', 'elem', 9, 'Toxic inferno', 'All weapons deal +2 damage', ['elem13']),
]

export function isAvailable(item: Skill, owned: ReadonlyArray<string>) {
  return !owned.includes(item.id) && item.requires.every((r) => owned.includes(r))
}

export function anyAvailable(owned: ReadonlyArray<string>) {
  return SKILLS.some((s) => isAvailable(s, owned))
}
