import { useState } from 'react'
import { TRIALS } from '../../game/lab/bills'
import { ROUNDS } from '../../game/lab/rounds'

export function Trace({ id }: { id: string }) {
  const data = ROUNDS[id]
  const trial = TRIALS.find(t => t.id === id)
  const [turn, setTurn] = useState(id === 'S-H02' ? 3 : 6)
  if (!data || !trial) return null

  return (
    <div className="lab-trace">
      <div className="lab-row-title"><b>逐轮回放</b><small>选轮次查看两版用量</small></div>
      <div className="lab-trace-track">
        {Array.from({ length: trial.planned }, (_, i) =>
          <button key={i} aria-label={`第 ${i+1} 轮`} aria-pressed={turn === i} onClick={() => setTurn(i)}>
            {i+1}
            {data.map((rounds, version) => <i key={version} className={!rounds[i] ? '' : trial.passed[version] <= i ? 'stop' : 'ok'} />)}
          </button>)}
      </div>
      <div className="lab-trace-results" aria-live="polite">
        {data.map((rounds, version) => {
          const round = rounds[turn]
          const passed = trial.passed[version] > turn
          return <div key={version}>
            <small>{version ? '新版' : '旧版'} · 第 {turn + 1} 轮</small>
            {!round ? <b>未执行</b> : <>
              <b className={passed ? 'lab-good' : 'lab-bad'}>{passed ? '通过' : id === 'S-H02' ? '产物缺字段' : '预算停止'}</b>
              <span>{round[1].toLocaleString('en-US')} Token</span>
              <small>{round[0]} 次请求{round[2] !== undefined && ` · ${round[2]} 次写后核验`}</small>
            </>}
          </div>
        })}
      </div>
    </div>
  )
}
