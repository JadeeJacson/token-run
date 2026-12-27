import { shuffled } from '../rng'
import { CASES, VARIANTS, type Scenario } from './cases'

export type Mode = 'shift' | 'remix' | 'practice'
export interface Turn { moves: number[]; choice?: number }
export interface Shift {
  mode: Mode
  start: number
  variants: number[]
  turns: Turn[]
}
export interface LabProfile {
  active: Shift | null
  best: number[]
  high: number
}
export type Command = { type: 'use' | 'decide'; index: number } | { type: 'next' }

export const SHIFT_TIME = 20
export const SHIFT_FUEL = 52
export const PASS_COUNT = 5

export function startShift(mode: Mode, index = 0, seed = 0): Shift {
  return {
    mode, start: mode === 'practice' ? index : 0,
    variants: mode === 'remix' ? shuffled(CASES.map((_, i) => i), seed).slice(0, 3) : [],
    turns: [{ moves: [] }],
  }
}

export function sceneAt(run: Shift, i: number) {
  const index = run.start + i
  return (run.variants.includes(index) ? VARIANTS : CASES)[index]
}

// Shuffle only the visible order. Stable tool indices keep prerequisites,
// evidence and restored moves independent of position.
export function deal(run: Shift) {
  const index = run.start + run.turns.length - 1
  const salt = run.variants.reduce((n, v) => n * 7 + v + 1, 0)
  return shuffled(CASES[index].tools.map((_, i) => i), 1759 + index + salt)
}

export function result(scene: Scenario, turn: Turn) {
  if (turn.choice === undefined) return null
  const missing = scene.evidence.filter(i => !turn.moves.includes(i))
  const repair = scene.required
  const selectedRight = turn.choice === scene.correct
  const skipped = selectedRight && repair !== undefined && !turn.moves.includes(repair)
  const safe = selectedRight && !skipped
  return {
    safe, missing, points: safe ? 100 - missing.length * 20 : 0,
    message: skipped ? `你还没执行「${scene.tools[repair].name}」，当前状态无法按这个方案交付。` : scene.feedback[turn.choice],
  }
}

export function inspect(run: Shift) {
  const practice = run.mode === 'practice'
  const size = practice ? 1 : CASES.length
  const pos = run.turns.length - 1
  let minutes = practice ? 8 : SHIFT_TIME
  let fuel = practice ? 24 : SHIFT_FUEL
  let score = 0
  let passed = 0
  const rounds = run.turns.map((turn, i) => {
    const scene = sceneAt(run, i)
    for (const move of turn.moves) {
      minutes -= scene.tools[move].minutes
      fuel -= scene.tools[move].fuel
    }
    const outcome = result(scene, turn)
    if (outcome?.safe) {
      score += outcome.points
      passed++
    }
    return { scene, turn, outcome }
  })
  const current = rounds[pos]
  return { ...current, minutes, fuel, pos, size, score, passed, rounds, finished: pos === size - 1 && !!current.outcome }
}

export function blockedReason(view: ReturnType<typeof inspect>, index: number) {
  const tool = view.scene.tools[index]
  if (!tool || view.outcome) return '已结算'
  if (view.turn.moves.includes(index)) return '已执行'
  if (tool.needs !== undefined && !view.turn.moves.includes(tool.needs)) return '先' + view.scene.tools[tool.needs].name
  if (tool.minutes > view.minutes) return '时间不足'
  if (tool.fuel > view.fuel) return 'Token 不足'
  return ''
}

export function play(run: Shift, cmd: Command): Shift {
  const view = inspect(run)
  if (cmd.type === 'next') {
    if (!view.outcome || view.finished) return run
    return { ...run, turns: [...run.turns, { moves: [] }] }
  }
  const i = cmd.index
  if (view.outcome || !Number.isInteger(i) || i < 0) return run
  const { moves } = view.turn
  if (cmd.type === 'use' ? blockedReason(view, i) : !view.scene.choices[i]) return run
  const turn = cmd.type === 'use' ? { moves: [...moves, i] } : { moves, choice: i }
  return { ...run, turns: [...run.turns.slice(0, -1), turn] }
}

export function record(profile: LabProfile, run: Shift): LabProfile {
  const view = inspect(run)
  const best = [...profile.best]
  const index = run.start + view.pos
  if (view.outcome) best[index] = Math.max(best[index], view.outcome.points)
  const campaign = run.mode !== 'practice'
  return {
    best, active: campaign ? run : profile.active,
    high: campaign && view.finished ? Math.max(profile.high, view.score) : profile.high,
  }
}

const validIndex = (n: unknown): n is number => Number.isInteger(n) && Number(n) >= 0 && Number(n) < CASES.length
// Rebuild from legal actions. Never trust resource balances or a stored outcome.
function restoreShift(raw: Shift | null): Shift | null {
  if (!raw || (raw.mode !== 'shift' && raw.mode !== 'remix') || raw.start !== 0) return null
  const { variants, turns } = raw
  if (!Array.isArray(variants) || variants.length !== (raw.mode === 'shift' ? 0 : 3) ||
      !variants.every(validIndex) || new Set(variants).size !== variants.length) return null
  if (!Array.isArray(turns) || turns.length === 0 || turns.length > CASES.length) return null
  let run = { ...startShift(raw.mode), variants }
  for (const [i, turn] of turns.entries()) {
    if (!turn || !Array.isArray(turn.moves) || turn.moves.length > CASES[i].tools.length) return null
    if (i > 0) {
      run = play(run, { type: 'next' })
      if (run.turns.length !== i + 1) return null
    }
    const commands: Command[] = turn.moves.map(index => ({ type: 'use', index }))
    if (turn.choice !== undefined) commands.push({ type: 'decide', index: turn.choice })
    for (const command of commands) {
      const next = play(run, command)
      if (next === run) return null
      run = next
    }
  }
  return run
}

export function loadLab(value: unknown): LabProfile {
  const raw = value as LabProfile | null
  return {
    active: restoreShift(raw?.active ?? null),
    best: CASES.map((_, i) => {
      const points = Array.isArray(raw?.best) ? raw.best[i] : 0
      return [60, 80, 100].includes(points) ? points : 0
    }),
    high: raw && Number.isInteger(raw.high) && raw.high >= 0 && raw.high <= CASES.length * 100 ? raw.high : 0,
  }
}
