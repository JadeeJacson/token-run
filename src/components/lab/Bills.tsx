import { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { compareBills, PRICES, SCOPES } from '../../game/lab/bills'
import { TEA } from '../../game/lab/cases'
import { Modal } from '../Common'

const num = (x: number) => x.toLocaleString('en-US')
const signed = (x: number) => (x > 0 ? '+' : '') + x.toFixed(5)

export function Bills({ initialScope = 'both', onClose }: { initialScope?: string; onClose: () => void }) {
  const [scope, setScope] = useState(initialScope)
  const [rateId, setRateId] = useState('original')
  const { rows, rate, change } = compareBills(scope, rateId)
  return (
    <Modal title="账单重算" eyebrow="TEA / DEV12" onClose={onClose}>
      <div className="lab-bills">
        <p>固定两版 TEA 的历史用量，换一张价目表。费率只影响估算，不会切换真实模型或消耗值班资源。</p>
        <div className="lab-pickers">
          <label>任务范围<select value={scope} onChange={e => setScope(e.target.value)}>
            {SCOPES.map(([key, title]) => <option key={key} value={key}>{title}</option>)}
          </select></label>
          <label>模拟费率<select value={rateId} onChange={e => setRateId(e.target.value)}>
            {PRICES.map(p => <option key={p.id} value={p.id}>{p.parodyName}</option>)}
          </select></label>
        </div>
        <div className="lab-pair" aria-live="polite">
          {rows.map((r, i) => <div key={i}>
            <small>{i ? '新版复测' : '旧版首测'} · 通过 {r.passed} 轮</small>
            <strong>¥{r.bill.toFixed(4)}</strong>
            <span>{num(r.tokens)} Token</span><span>{r.requests} 次请求</span>
          </div>)}
        </div>
        <div className="lab-delta">费用变化 <b className={change > 0 ? 'lab-bad' : 'lab-good'}>{change > 0 ? '+' : ''}{change.toFixed(2)}%</b></div>
        <table>
          <thead><tr><th>计费项</th><th>元 / 百万</th><th>Token 增减</th><th>差额（元）</th></tr></thead>
          <tbody>{['未命中', '命中', '输出'].map((name, i) => {
            const diff = rows[1].usage[i] - rows[0].usage[i]
            const cost = rows[1].costs[i] - rows[0].costs[i]
            return <tr key={name}><th>{name}</th><td>{[rate.input, rate.cached, rate.output][i]}</td>
              <td>{diff > 0 ? '+' : ''}{num(diff)}</td><td className={cost > 0 ? 'lab-bad' : 'lab-good'}>{signed(cost)}</td></tr>
          })}</tbody>
        </table>
        <p>{rows[0].passed !== rows[1].passed
          ? '注意，提前停止会改变工作量。可以切到共同通过的轮次再比较。'
          : '试试 Gloom Air 和「两版均通过的 9 题」，再去掉 D-P03。单题单次记录不能代表普遍表现。'}</p>
        <a className="lab-link" href={TEA + 'docs/controlcode/round2-stage-closeout.md'} target="_blank" rel="noreferrer">查看 TEA 原始报告 <ArrowUpRight size={14} /></a>
      </div>
    </Modal>
  )
}
