export type GearSlot = 'glasses' | 'lens'

export type GearStats = {
  badges: number
  streak: number
  perfectRounds: number
  casesCleared: number
}

export type GearItem = {
  id: string
  slot: GearSlot
  label: string
  desc: string
  need: string
  look: string
  requires: (stats: GearStats) => boolean
}

export type Equipped = Record<GearSlot, string>

export const GEAR_SLOT_LABELS: Record<GearSlot, string> = {
  glasses: '眼镜',
  lens: '放大镜'
}

export const DEFAULT_EQUIPPED: Equipped = { glasses: 'glasses_round', lens: 'lens_wood' }

export const GEAR: GearItem[] = [
  {
    id: 'glasses_round',
    slot: 'glasses',
    label: '圆框眼镜',
    desc: '新侦探的第一副眼镜。',
    need: '入职即有',
    look: 'round',
    requires: () => true
  },
  {
    id: 'glasses_square',
    slot: 'glasses',
    label: '方框眼镜',
    desc: '连续出勤换来的稳当眼神。',
    need: '连签 3 天',
    look: 'square',
    requires: (stats) => stats.streak >= 3
  },
  {
    id: 'glasses_gold',
    slot: 'glasses',
    label: '金框眼镜',
    desc: '只看形状也能听准的证物。',
    need: '完美侦查 3 次',
    look: 'gold',
    requires: (stats) => stats.perfectRounds >= 3
  },
  {
    id: 'lens_wood',
    slot: 'lens',
    label: '木柄放大镜',
    desc: '现场标配，够用。',
    need: '入职即有',
    look: 'wood',
    requires: () => true
  },
  {
    id: 'lens_brass',
    slot: 'lens',
    label: '铜柄放大镜',
    desc: '破过几桩案子的人才配拿。',
    need: '破获 3 个案件',
    look: 'brass',
    requires: (stats) => stats.casesCleared >= 3
  },
  {
    id: 'lens_gold',
    slot: 'lens',
    label: '星徽放大镜',
    desc: '金牌侦探的信物，镜片上刻着一颗星。',
    need: '集齐 10 枚徽章',
    look: 'gold',
    requires: (stats) => stats.badges >= 10
  }
]

const BY_ID = new Map(GEAR.map((item) => [item.id, item] as const))

export function isUnlocked(id: string, stats: GearStats): boolean {
  const item = BY_ID.get(id)
  return item ? item.requires(stats) : false
}

export function unlockedGear(stats: GearStats): string[] {
  return GEAR.filter((item) => item.requires(stats)).map((item) => item.id)
}

export function gearLabel(id: string): string {
  return BY_ID.get(id)?.label ?? ''
}

export function looksFor(equipped: Equipped): Record<GearSlot, string> {
  const fallback = (slot: GearSlot) => BY_ID.get(DEFAULT_EQUIPPED[slot])!.look
  return {
    glasses: BY_ID.get(equipped.glasses)?.look ?? fallback('glasses'),
    lens: BY_ID.get(equipped.lens)?.look ?? fallback('lens')
  }
}
