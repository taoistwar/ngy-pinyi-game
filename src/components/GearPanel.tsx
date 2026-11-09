import { GEAR, GEAR_SLOT_LABELS, type Equipped, type GearSlot, type GearStats } from '../game/gear'

type Props = {
  stats: GearStats
  equipped: Equipped
  onEquip: (slot: GearSlot, id: string) => void
}

export function GearPanel({ stats, equipped, onEquip }: Props) {
  const slots = Object.keys(GEAR_SLOT_LABELS) as GearSlot[]

  return (
    <section className="section gear-section">
      <div className="section-head">
        <h2>侦探装备</h2>
        <span>破案家伙什，越练越顺手</span>
      </div>
      <p className="gear-goals">
        连签 {stats.streak} 天 · 完美侦查 {stats.perfectRounds} 次 · 破获 {stats.casesCleared} 个案件
        · 徽章 {stats.badges} 枚
      </p>
      {slots.map((slot) => (
        <div className="gear-slot" key={slot}>
          <p className="gear-slot-label">{GEAR_SLOT_LABELS[slot]}</p>
          <div className="gear-row">
            {GEAR.filter((item) => item.slot === slot).map((item) => {
              const unlocked = item.requires(stats)
              const active = equipped[slot] === item.id
              return (
                <button
                  key={item.id}
                  className={['gear-card', active && 'is-equipped', !unlocked && 'is-locked']
                    .filter(Boolean)
                    .join(' ')}
                  disabled={active || !unlocked}
                  onClick={() => onEquip(slot, item.id)}
                  title={unlocked ? item.desc : `解锁条件：${item.need}`}
                >
                  <span className="gear-mark">{unlocked ? item.label.slice(0, 1) : '?'}</span>
                  <span className="gear-name">{item.label}</span>
                  <span className="gear-need">
                    {active ? '已装备' : unlocked ? item.desc : `解锁：${item.need}`}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </section>
  )
}
