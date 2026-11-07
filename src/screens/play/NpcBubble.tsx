import { useEffect } from 'react'
import { Mascot } from '../../components/Mascot'
import { speakNpc } from '../../game/audio'
import type { NpcReply } from '../../game/npc'

export function NpcBubble({ reply, fallback }: { reply: NpcReply | null; fallback?: string }) {
  const line = reply?.line ?? fallback

  useEffect(() => {
    if (!reply?.line) return
    const timer = window.setTimeout(() => speakNpc(reply.line), 350)
    return () => window.clearTimeout(timer)
  }, [reply?.line])

  if (!line) return null

  return (
    <div className="npc-row">
      <Mascot mood={reply?.emotion ?? 'idle'} size={58} />
      <div className={`bubble ${reply?.emotion === 'cheer' ? 'cheer' : ''}`}>
        <strong>调调</strong>
        <p>{line}</p>
      </div>
    </div>
  )
}
