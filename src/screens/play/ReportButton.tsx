import { useState } from 'react'
import { reportQuestion, type ReportDraft } from '../../game/issue'

type SendState = 'idle' | 'sending' | 'sent' | 'failed'

const LABELS: Record<SendState, string> = {
  idle: '报错',
  sending: '送出中',
  sent: '已报错',
  failed: '报错失败'
}

export function ReportButton({ draft }: { draft: ReportDraft }) {
  const [state, setState] = useState<SendState>('idle')

  async function submit() {
    if (state === 'sending' || state === 'sent') return
    setState('sending')
    const result = await reportQuestion(draft)
    setState(result.ok ? 'sent' : 'failed')
  }

  return (
    <button
      type="button"
      className={`report-btn is-${state}`}
      onClick={() => void submit()}
      disabled={state === 'sending' || state === 'sent'}
      aria-label="报告声音有问题"
      title="这个声音听起来不对？点一下告诉开发者"
    >
      {LABELS[state]}
    </button>
  )
}
