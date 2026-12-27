import { describe, expect, it } from 'vitest'
import { compareBills, PRICES, SCOPES, TRIALS } from './bills'
import { CASES, VARIANTS } from './cases'
import { deal, inspect, loadLab, play, record, startShift, type Shift } from './engine'
import { ROUNDS } from './rounds'

const applyCard = (run: Shift, index: number) => play(run, { type: 'use', index })
const decide = (run: Shift, index: number) => play(run, { type: 'decide', index })
const next = (run: Shift) => play(run, { type: 'next' })

function solve(run: Shift) {
  const { scene } = inspect(run)
  for (const i of scene.evidence) run = applyCard(run, i)
  if (scene.required !== undefined) run = applyCard(run, scene.required)
  return decide(run, scene.correct)
}

describe('值班现场', () => {
  it('S-H02 的回读不会代替业务检查，检查也不会自动完成修补', () => {
    const run = startShift('shift')
    expect(applyCard(run, 2)).toBe(run)
    expect(inspect(decide(applyCard(run, 3), 0)).outcome?.safe).toBe(false)
    expect(inspect(decide(applyCard(run, 1), 0)).outcome?.safe).toBe(false)
    const repaired = applyCard(applyCard(run, 1), 2)
    expect(inspect(decide(repaired, 0)).score).toBe(80)
    expect(inspect(decide(applyCard(repaired, 0), 0))).toMatchObject({ score: 100, minutes: 16, fuel: 42 })
  })

  it('未决定不能跳关，拒绝重复、无效动作和重复结算', () => {
    const run = applyCard(startShift('shift'), 0)
    expect(next(run)).toBe(run)
    expect(applyCard(run, 0)).toBe(run)
    for (const bad of [-1, 0.2, 8, Infinity]) {
      expect(applyCard(run, bad)).toBe(run)
      expect(decide(run, bad)).toBe(run)
    }
    const failed = decide(run, 1)
    expect(decide(failed, 0)).toBe(failed)
    expect(applyCard(failed, 1)).toBe(failed)
    expect(inspect(next(failed)).pos).toBe(1)
  })

  it('标准值班可以取得满分，每步回放相同，结束后禁止追加关卡', () => {
    let run = startShift('shift')
    for (let i = 0; i < 6; i++) {
      if (i) run = next(run)
      run = solve(run)
      const profile = record(loadLab(null), run)
      expect(loadLab(JSON.parse(JSON.stringify(profile)))).toEqual(profile)
    }
    expect(inspect(run)).toMatchObject({ passed: 6, score: 600, minutes: 4, fuel: 10, finished: true })
    expect(next(run)).toBe(run)
    expect(record(loadLab(null), run).high).toBe(600)
  })

  it('三关变体的全部 20 种组合均能满分且读档不改变手牌', () => {
    const patterns = new Set<string>()
    for (let seed = 0; seed < 500 && patterns.size < 20; seed++) {
      let run = startShift('remix', 0, seed)
      expect(run).toEqual(startShift('remix', 0, seed))
      const key = [...run.variants].sort().join()
      if (patterns.has(key)) continue
      patterns.add(key)
      expect(new Set(run.variants).size).toBe(3)
      for (let i = 0; i < 6; i++) {
        if (i) run = next(run)
        expect(deal(run).sort()).toEqual([0, 1, 2, 3])
        expect(deal(loadLab({ active: run }).active!)).toEqual(deal(run))
        expect(inspect(run).scene).toBe((run.variants.includes(i) ? VARIANTS : CASES)[i])
        run = solve(run)
      }
      expect(inspect(run)).toMatchObject({ score: 600, finished: true })
    }
    expect(patterns.size).toBe(20)
  })

  it('资源不能超支，空手也能提交并完成复盘', () => {
    let run = startShift('shift')
    let blocked = 0
    for (let i = 0; i < 6; i++) {
      if (i) run = next(run)
      for (let card = 0; card < 4; card++) {
        const updated = applyCard(run, card)
        if (updated === run) blocked++
        run = updated
      }
      run = decide(run, 0)
    }
    const state = inspect(run)
    expect(blocked).toBeGreaterThan(0)
    expect(state.minutes).toBeGreaterThanOrEqual(0)
    expect(state.fuel).toBeGreaterThanOrEqual(0)
    expect(state.finished).toBe(true)
  })

  it('演练保存最高成绩且不改变当前值班', () => {
    const live = applyCard(startShift('shift'), 1)
    const profile = record(loadLab(null), live)
    const practice = startShift('practice', 3)
    const updated = record(profile, solve(practice))
    expect(record(updated, decide(practice, 0))).toEqual(updated)
    expect(updated).toEqual({ active: live, best: [0, 0, 0, 100, 0, 0], high: 0 })
    expect(profile.best[3]).toBe(0)
  })

  it('跳过损坏的历史，保留其他合法成绩', () => {
    for (const turns of [null, [], [false], [{ moves: '0' }], [{ moves: [2] }], [{ moves: [0, 0] }],
      [{ moves: [], choice: 99 }], [{ moves: [] }, { moves: [] }], [{ moves: ['0'] }]]) {
      const raw = { active: { ...startShift('shift'), turns }, high: 601, best: [120, 80, -1] }
      expect(loadLab(raw)).toEqual({ best: [0, 80, 0, 0, 0, 0], active: null, high: 0 })
    }
    expect(loadLab({ active: { ...startShift('remix'), variants: [0, 1, 1] } }).active).toBeNull()
    expect(loadLab({ active: startShift('practice', 1) }).active).toBeNull()
  })
})

describe('TEA 账本', () => {
  it('重算两次完整批次，缓存不重复计费', () => {
    const { rows: [a, b] } = compareBills('all', 'original')
    expect([a.tokens, b.tokens]).toEqual([8265571, 6567391])
    expect([a.requests, b.requests]).toEqual([304, 257])
    expect([a.passed, b.passed]).toEqual([44, 40])
    expect(a.bill).toBeCloseTo(1.6197878, 7)
    expect(b.bill).toBeCloseTo(1.2895381, 7)
  })

  it('只对齐双方都通过的连续前缀', () => {
    const { rows: [a, b] } = compareBills('prefix', 'original')
    expect([a.passed, b.passed]).toEqual([37, 37])
    expect([a.requests, b.requests]).toEqual([258, 237])
    expect([a.tokens, b.tokens]).toEqual([7245744, 5868503])
    expect(a.bill).toBeCloseTo(1.4463655, 7)
    expect(b.bill).toBeCloseTo(1.1872596, 7)
  })

  it('价目表可逆转同题成本差，且不改变模型用量', () => {
    expect(compareBills('both', 'original').change).toBeCloseTo(-1.6, 2)
    expect(compareBills('both', 'glm-air').change).toBeCloseTo(1.09, 2)
    expect(compareBills('without', 'original').change).toBeCloseTo(-13.27, 2)
    expect(PRICES.filter(p => compareBills('both', p.id).change > 0)).toHaveLength(2)
    for (const [scope] of SCOPES) {
      const baseline = compareBills(scope, 'original').rows.map(r => r.usage)
      for (const p of PRICES) {
        const { rows, change } = compareBills(scope, p.id)
        expect(Number.isFinite(change)).toBe(true)
        expect(rows.map(r => r.usage)).toEqual(baseline)
      }
    }
  })

  it('逐轮回放能还原整题用量与共同轮次，停止后不填零', () => {
    for (const id of ['S-H02', 'D-P04']) {
      const trial = TRIALS.find(t => t.id === id)!
      ROUNDS[id]!.forEach((trace, i) => {
        expect(trace).toHaveLength(Math.min(trial.planned, trial.passed[i] + 1))
        for (const [scope, data] of [[trace, trial.full[i]], [trace.slice(0, Math.min(...trial.passed)), trial.prefix![i]]] as const) {
          expect(scope.reduce((n, r) => n + r[0], 0)).toBe(data[3])
          expect(scope.reduce((n, r) => n + r[1], 0)).toBe(data[0]+data[1]+data[2])
        }
      })
    }
    expect(ROUNDS['S-H02']![1][3]).toEqual([10, 148275, 2])
  })
})
