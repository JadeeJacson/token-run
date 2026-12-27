import { useState } from 'react'
import {
  ArrowLeft, ArrowRight, BookOpen, Check, ChevronRight, Coins, FileCheck2, FlaskConical,
  Gamepad2, GitPullRequest, Inbox, Layers3, Play, RotateCcw, Scale, Send, Shuffle, Trophy,
} from 'lucide-react'
import { audioDirector } from '../../game/audio'
import { CASES } from '../../game/lab/cases'
import {
  inspect, loadLab, PASS_COUNT, play, record, SHIFT_FUEL, SHIFT_TIME, startShift,
  type Command, type LabProfile, type Mode, type Shift,
} from '../../game/lab/engine'
import { readStorage, STORAGE_LAB, writeStorage } from '../../game/storage'
import type { Settings } from '../../game/types'
import { BrandMark, Modal, ThemeShellControls } from '../Common'
import { Bills } from './Bills'
import { CaseRoom, Debrief } from './CaseRoom'
import { NightShift } from './NightShift'
import '../../styles/lab.css'

type Props = {
  settings: Settings
  hasClassicSave: boolean
  onClassic: () => void
  onTheme: () => void
  onShell: () => void
  onSound: () => void
  onMotion: () => void
}
type Overlay = 'rules' | 'bills' | 'shift' | 'remix' | null
const icons = [FileCheck2, GitPullRequest, Layers3, Scale, Send, Inbox]

export function LabScreen({ settings, hasClassicSave, onClassic, ...controls }: Props) {
  const [profile, setProfile] = useState(() => loadLab(readStorage(STORAGE_LAB, null)))
  const [view, setView] = useState<'lobby' | 'play' | 'summary'>('lobby')
  const [practice, setPractice] = useState<Shift | null>(null)
  const [overlay, setOverlay] = useState<Overlay>(null)
  const [unsaved, setUnsaved] = useState(false)
  const run = practice ?? profile.active

  function save(next: Shift) {
    if (next.mode === 'practice') setPractice(next)
    const updated = record(profile, next)
    setProfile(updated)
    setUnsaved(!writeStorage(STORAGE_LAB, updated))
  }

  function navigate(target: typeof view) {
    setOverlay(null)
    setView(target)
    if (target === 'lobby') setPractice(null)
    window.scrollTo(0, 0)
  }

  function start(mode: Mode, index = 0) {
    save(startShift(mode, index, Date.now()))
    navigate('play')
    audioDirector.play('start')
  }

  function dispatch(cmd: Command) {
    if (!run) return
    const next = play(run, cmd)
    if (next === run) return
    save(next)
    const outcome = inspect(next).outcome
    audioDirector.play(outcome ? outcome.safe ? 'success' : 'warning' : 'action')
    if (cmd.type !== 'use') window.scrollTo(0, 0)
  }

  const lobby = view === 'lobby'
  const home = () => navigate('lobby')
  const bills = () => setOverlay('bills')
  const status = profile.active && inspect(profile.active)

  return (
    <div className="app-root lab">
      <header className="lab-nav">
        <div className="lab-wrap">
          <button className="lab-brand" onClick={home} aria-label="真实实验大厅"><BrandMark /></button>
          <nav aria-label="模式切换">
            {lobby ? <>
              <button className="lab-tab current" aria-current="page" onClick={home}><FlaskConical />真实实验</button>
              <button className="lab-tab" onClick={onClassic}><Gamepad2 />经典模式{hasClassicSave && <small>有存档</small>}</button>
            </> : <button className="lab-tab" onClick={home}><ArrowLeft />返回大厅</button>}
          </nav>
          <div className="lab-settings">
            <button className="lab-help" onClick={() => setOverlay('rules')} aria-label="怎么玩"><BookOpen size={16} /><span>怎么玩</span></button>
            <ThemeShellControls compact {...settings} {...controls} />
          </div>
        </div>
      </header>
      <main className="lab-wrap lab-main">
        {unsaved && <p role="alert" className="lab-bad">本地存储不可用。离开实验模式或刷新前，进度只在本页保留。</p>}
        {lobby ? <>
          <section className="lab-hero">
            <NightShift still={settings.reducedMotion} />
            <div className="lab-intro">
              <div className="lab-kicker"><i /> TOKEN RUN <span>/</span> 真实实验模式 <b>V3.0</b></div>
              <h1>周五 <em>17:59</em></h1>
              <p>离上线还有 {SHIFT_TIME} 分钟。接手 Agent 留下的六个现场，<br />查证、补救，决定谁能按下发布键。</p>
              <div className="lab-actions">
                <button className="primary-button" onClick={() => status && !status.finished ? navigate('play') : start('shift')}>
                  <Play size={16} fill="currentColor" />{status && !status.finished ? `继续值班 · ${status.pos+1}/${status.size}` : '开始值班'}<ArrowRight size={16} />
                </button>
                <button className="secondary-button" onClick={bills}><Coins size={16} />账单重算</button>
              </div>
              <div className="shift-options">
                <button onClick={() => status && !status.finished ? setOverlay('remix') : start('remix')}><Shuffle size={14} />随机变体</button>
                {status && (status.finished
                  ? <button onClick={() => navigate('summary')}><Trophy size={14} />上次复盘</button>
                  : <button onClick={() => setOverlay('shift')}><RotateCcw size={14} />重新值班</button>)}
              </div>
            </div>
          </section>
          <Archive profile={profile} practice={i => start('practice', i)} />
          <footer className="lab-footer"><span>基于 TEA 和 AgentGuard 公开记录改编 · 单关独立演练，不覆盖值班进度</span><span>离线模拟 · 不调用模型 API</span></footer>
        </> : run && (view === 'summary'
          ? <Debrief run={run} home={home} onBills={bills} restart={() => start(run.mode)} />
          : <CaseRoom run={run} dispatch={dispatch} onBills={bills} summary={() => navigate('summary')}
              home={home} retry={() => start('practice', run.start)} />)}
      </main>
      {overlay === 'rules' && <Rules close={() => setOverlay(null)} />}
      {overlay === 'bills' && <Bills
        initialScope={view === 'play' && run ? inspect(run).scene.id : undefined}
        onClose={() => setOverlay(null)}
      />}
      {(overlay === 'shift' || overlay === 'remix') && (
        <Modal title="替换本次值班？" onClose={() => setOverlay(null)}>
          <p>新一轮会覆盖当前值班，保留单关最高分和经典模式存档。</p>
          <div className="lab-actions">
            <button className="secondary-button" onClick={() => setOverlay(null)}>取消</button>
            <button className="primary-button" onClick={() => start(overlay)}>开启{overlay === 'shift' ? '标准值班' : '随机变体'}</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function Archive({ profile, practice }: { profile: LabProfile; practice: (index: number) => void }) {
  return (
    <section className="lab-library">
      <div className="lab-heading">
        <h2>单关演练</h2>
        <span>已通过 {profile.best.filter(Boolean).length} / {CASES.length}</span>
        <div><Trophy size={15} /> 值班最高分 <strong>{profile.high}</strong></div>
      </div>
      <div className="lab-shelf">
        {CASES.map((scene, i) => {
          const Icon = icons[i]
          return (
            <button key={scene.id} onClick={() => practice(i)} className={'lab-file file-' + i}>
              <span className="lab-file-art"><Icon strokeWidth={1.65} /></span>
              <span className="lab-file-info">
                <small>{scene.lab} <i>/</i> {scene.id}</small>
                <strong>{scene.title}</strong>
                <span>{scene.subject}{profile.best[i] > 0 && <b><Check size={13} />{profile.best[i]} 分</b>}</span>
              </span>
              <ChevronRight size={16} />
            </button>
          )
        })}
      </div>
    </section>
  )
}

function Rules({ close }: { close: () => void }) {
  return (
    <Modal title="值班手册" eyebrow="TOKEN RUN / 03" onClose={close}>
      <div className="lab-rules">
        <h3>01 看任务，决定要花多少</h3>
        <p>六关共用 {SHIFT_TIME} 分钟、{SHIFT_FUEL}K Token。时间只在操作时推进。每张卡只能打一次，部分补救要先做调查。最后的决定免费，所以资源用尽仍能交卷。</p>
        <h3>02 选定处理方式，揭晓实验</h3>
        <p>点选一个方案，再确认。处理正确得 60 分，两条关键证据各加 20 分。部分方案必须实际完成补救才能通过。至少通过 {PASS_COUNT} 关算值班成功，六关满分 600。</p>
        <h3>03 练习或重开</h3>
        <p>标准值班按原案例改编。随机变体会暗中改动三关条件。单关演练含 8 分钟、24K Token，只记录最好成绩，不会中断整局。</p>
        <p>操作卡、时间、扣费和你的结局都由游戏模拟。「原实验」引用固定版本的公开结果。账单重算可用真实用量比较不同价格。</p>
        <button className="primary-button" onClick={close}>知道了<Check size={16} /></button>
      </div>
    </Modal>
  )
}
