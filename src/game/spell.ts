import type { Syllable } from '../data/syllables'
import type { NpcErrorType } from './npc'
import { markTone, type Tone } from './tone'

export type SpellSelection = {
  initial: string | null
  medial: string | null
  final: string | null
  tone: Tone | null
  whole: string | null
}

export function emptySpellSelection(): SpellSelection {
  return { initial: null, medial: null, final: null, tone: null, whole: null }
}

export function correctSpellSelection(target: Syllable): SpellSelection {
  return {
    initial: target.whole ? null : target.initial,
    medial: target.triple ? target.medial : null,
    final: target.whole ? null : target.triple ? target.finalPart : target.final,
    tone: target.tone,
    whole: target.whole ? target.base : null
  }
}

export function spellComplete(selection: SpellSelection, target: Syllable): boolean {
  if (selection.tone === null) return false
  if (target.whole) return selection.whole !== null
  if (selection.initial === null || selection.final === null) return false
  if (target.triple && selection.medial === null) return false
  return true
}

export function spellText(selection: SpellSelection, target: Syllable): string | null {
  if (selection.tone === null) return null
  if (target.whole) {
    return selection.whole === null ? null : markTone(selection.whole, selection.tone)
  }
  if (selection.initial === null || selection.final === null) return null
  if (target.triple && selection.medial === null) return null

  const final = target.triple ? `${selection.medial ?? ''}${selection.final}` : selection.final
  const written = 'jqx'.includes(selection.initial) ? final.replace(/ü/g, 'u') : final
  return markTone(`${selection.initial}${written}`, selection.tone)
}

export function spellCorrect(selection: SpellSelection, target: Syllable): boolean {
  if (target.whole) {
    return selection.whole === target.base && selection.tone === target.tone
  }
  if (selection.initial !== target.initial || selection.tone !== target.tone) return false
  if (target.triple) {
    return selection.medial === target.medial && selection.final === target.finalPart
  }
  return selection.final === target.final
}

export function spellErrorType(selection: SpellSelection, target: Syllable): NpcErrorType {
  if (target.whole) {
    return selection.whole === target.base ? 'tone' : 'whole'
  }
  if (selection.initial !== target.initial) return 'initial'
  if (target.triple && selection.medial !== target.medial) return 'medial'
  if (selection.tone !== target.tone) return 'tone'
  return 'final'
}
