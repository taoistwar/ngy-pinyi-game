import { useCallback, useState } from 'react'
import {
  askNpc,
  cheerReply,
  comboReply,
  localHint,
  type NpcContext,
  type NpcReply
} from '../../game/npc'

export function useNpc() {
  const [reply, setReply] = useState<NpcReply | null>(null)
  const [used, setUsed] = useState(false)

  const request = useCallback((context: NpcContext) => {
    setUsed(true)
    setReply(localHint(context))
    void askNpc(context).then((remote) => setReply(remote))
  }, [])

  const reveal = useCallback((context: NpcContext) => {
    setUsed(true)
    setReply(localHint({ ...context, hintLevel: 3 }))
  }, [])

  const cheer = useCallback(() => {
    setReply(cheerReply())
  }, [])

  const cheerCombo = useCallback((combo: number) => {
    setReply(comboReply(combo))
  }, [])

  const reset = useCallback(() => {
    setReply(null)
    setUsed(false)
  }, [])

  return { reply, used, request, reveal, cheer, cheerCombo, reset }
}
