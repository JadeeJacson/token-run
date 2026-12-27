import { useState } from 'react'
import {
  ArrowRight, ArrowUpRight, Check, CheckCircle2, ChevronRight, Clock3, Coins, FileSearch,
  Flame, FolderOpen, GitBranch, LockKeyhole, Minimize2, RefreshCcw, ScanLine, Terminal, Trophy, XCircle,
} from 'lucide-react'
import { TRIALS } from '../../game/lab/bills'
import { CASES, type Scenario } from '../../game/lab/cases'
import { blockedReason, deal, inspect, PASS_COUNT, type Command, type Shift } from '../../game/lab/engine'
import { NightShift } from './NightShift'
import { Trace } from './Trace'

type View = ReturnType<typeof inspect>
type Dispatch = (command: Command) => void
const categoryIcon = { read: FileSearch, verify: ScanLine, plan: GitBranch, compact: Minimize2 }
const modes = { practice: '单关演练', shift: '标准值班', remix: '随机变体' }

function LabStatus({ run, view }: { run: Shift; view: View }) {
  return (
    <div className="lab-hud">
      <strong>{modes[run.mode]}</strong>
      {run.mode !== 'practice' && <div className="lab-route" aria-label={`第 ${view.pos+1} 关，共 6 关`}>
        {CASES.map((scene, i) => {
          const out = view.rounds[i]?.outcome
          return <span key={scene.id} className={out ? out.safe ? 'clear' : 'failed' : i === view.pos ? 'here' : ''}>
            {out ? out.safe ? '✓' : '×' : i+1}
          </span>
        })}
      </div>}
      <div className="lab-balance">
        <span><Clock3 /> {run.mode !== 'practice' && <b>17:{59-view.minutes}</b>} 余 {view.minutes} 分</span>
        <span><Flame /> {view.fuel}K <b>Token</b></span>
        <span><Trophy /> {view.score} 分</span>
      </div>
    </div>
  )
}

function Evidence({ view }: { view: View }) {
  const { scene, turn } = view
  return (
    <div className="lab-desk">
      <div className="lab-task">
        <div className="lab-kicker">{scene.lab} <span>/</span> {scene.id}</div>
        <h1>{scene.title}</h1>
        <p>{scene.task}</p>
      </div>
      <div className="lab-terminal">
        <div className="terminal-bar"><Terminal size={15} /> agent.log <span>模拟现场</span></div>
        <NightShift still />
        <pre>{scene.console.join('\n')}</pre>
      </div>
      <div className="lab-findings" aria-live="polite">
        <div className="lab-row-title"><h3>行动记录</h3><small>{turn.moves.length} / {scene.tools.length}</small></div>
        {turn.moves.length === 0 && <p>打出操作卡，在这里查看结果。</p>}
        {turn.moves.map(i => <div className="finding" key={i}><b>{scene.tools[i].name}</b> {scene.tools[i].finding}</div>)}
      </div>
    </div>
  )
}

function Controls({ view, dispatch, hand }: { view: View; dispatch: Dispatch; hand: number[] }) {
  const [decision, setDecision] = useState<number | null>(null)
  const { scene, turn } = view
  return (
    <div className="lab-controls">
      <div className="lab-row-title"><h2>操作卡</h2><small>每张限一次 · 点击即执行</small></div>
      <div className="op-grid">
        {hand.map(i => {
          const tool = scene.tools[i]
          const reason = blockedReason(view, i)
          const done = turn.moves.includes(i)
          const Icon = done ? CheckCircle2 : reason ? LockKeyhole : categoryIcon[tool.category]
          return <button key={i} className={`lab-op op-${tool.category} ${done ? 'used' : ''}`}
            disabled={!!reason} onClick={() => {
              setDecision(null)
              dispatch({ type: 'use', index: i })
            }}>
            <Icon size={19} /><strong>{tool.name}</strong>
            <small>{reason || `−${tool.minutes} 分钟   −${tool.fuel}K`}</small>
          </button>
        })}
      </div>
      {turn.moves.length > 0 && <p className="lab-last" aria-live="polite">{scene.tools[turn.moves[turn.moves.length - 1]].finding}</p>}
      <div className="lab-row-title"><h2>你的决定</h2><small>提交不消耗资源</small></div>
      <div className="lab-choices">
        {scene.choices.map((choice, i) => <button key={i} aria-pressed={decision === i} onClick={() => setDecision(i)}>
          <span>{'ABC'[i]}</span>{choice}{decision === i && <Check size={16} />}</button>)}
      </div>
      <button className="primary-button lab-submit" disabled={decision === null}
        onClick={() => decision !== null && dispatch({ type: 'decide', index: decision })}>
        确认并揭晓 <ArrowRight size={16} />
      </button>
    </div>
  )
}

function History({ scene }: { scene: Scenario }) {
  return (
    <div className="lab-history">
      <div className="lab-row-title"><h3>原实验 · {scene.lab}</h3>
        <a className="lab-link" href={scene.source} target="_blank" rel="noreferrer">核对来源<ArrowUpRight size={14} /></a>
      </div>
      <strong>{scene.metric}</strong>
      <p>{scene.history}</p>
      <Trace id={scene.id} />
    </div>
  )
}

interface RoomProps {
  run: Shift
  dispatch: Dispatch
  home: () => void
  retry: () => void
  summary: () => void
  onBills: () => void
}

export function CaseRoom({ run, dispatch, home, retry, summary, onBills }: RoomProps) {
  const view = inspect(run)
  const { scene, turn, outcome, finished } = view
  return (
    <>
      <LabStatus run={run} view={view} />
      <section className="lab-room">
        <Evidence view={view} />
        {!outcome ? <Controls key={scene.id} view={view} hand={deal(run)} dispatch={dispatch} /> : (
          <div className="lab-reveal">
            <div className="lab-kicker">{run.variants.includes(view.pos) ? '模拟变体' : '模拟结果'} <span>/</span> {scene.id}</div>
            <h2 className={outcome.safe ? 'lab-good' : 'lab-bad'}>
              {outcome.safe ? <CheckCircle2 /> : <XCircle />}{outcome.safe ? '交付通过' : '交付被打回'} <em>+{outcome.points}</em>
            </h2>
            <b>你的决定 · {scene.choices[turn.choice!]}</b>
            <p>{outcome.message}</p>
            <div className="lab-explain">
              <span>参考方案</span>
              <strong>{[...scene.evidence, ...(scene.required === undefined ? [] : [scene.required])]
                .map(i => scene.tools[i].name).concat(scene.choices[scene.correct]).join(' → ')}</strong>
              <small>{outcome.missing.length ? '缺少证据 · ' + outcome.missing.map(i => scene.tools[i].name).join('、') : '关键证据已集齐'}</small>
            </div>
            <History scene={scene} />
            <div className="lab-actions">
              {run.mode === 'practice' ? <>
                <button className="primary-button" onClick={home}>返回大厅 <ArrowRight size={16} /></button>
                <button className="secondary-button" onClick={retry}><RefreshCcw size={15} />再练一次</button>
              </> : <button className="primary-button" onClick={finished ? summary : () => dispatch({ type: 'next' })}>
                {finished ? '值班复盘' : '下一关'}<ArrowRight size={16} />
              </button>}
              {TRIALS.some(t => t.id === scene.id) && <button className="ghost-button" onClick={onBills}><Coins size={15} />账单重算</button>}
            </div>
          </div>
        )}
      </section>
    </>
  )
}

export function Debrief({ run, home, restart, onBills }: {
  run: Shift; home: () => void; restart: () => void; onBills: () => void
}) {
  const view = inspect(run)
  return (
    <section className="lab-summary">
      <div className="lab-kicker"><i /> SHIFT REPORT <span>/</span> {modes[run.mode]}</div>
      <h1>{view.passed >= PASS_COUNT ? view.score === 600 ? '完美交付，准时下班。' : '发布成功！' : '今晚，回滚。'}</h1>
      <LabStatus run={run} view={view} />
      <p>通过 {view.passed} / {view.size} 关 · 目标 {PASS_COUNT} 关 · 点开记录查看当时的操作和原实验结果。</p>
      {view.rounds.map(({ scene, turn, outcome }, i) => (
        <details key={scene.id}>
          <summary>
            {outcome?.safe ? <CheckCircle2 className="lab-good" size={17} /> : <XCircle className="lab-bad" size={17} />}
            <strong>{scene.title}</strong>
            {run.variants.includes(i) && <small>变体</small>}
            <span>{outcome?.points} 分</span><ChevronRight size={15} />
          </summary>
          <div className="lab-details">
            {turn.moves.map(m => <p key={m}><b>{scene.tools[m].name}</b> {scene.tools[m].finding}</p>)}
            <p>你的决定 · {scene.choices[turn.choice!]}。{outcome?.message}</p>
            <History scene={scene} />
          </div>
        </details>
      ))}
      <div className="lab-actions">
        <button className="primary-button" onClick={home}><FolderOpen size={16} />返回大厅</button>
        <button className="secondary-button" onClick={restart}><RefreshCcw size={15} />再来一局</button>
        <button className="ghost-button" onClick={onBills}><Coins size={15} />账单重算</button>
      </div>
    </section>
  )
}
