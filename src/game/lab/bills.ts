import { MODELS } from '../data'

// Pinned TEA Dev12 snapshots. See docs/LAB.md for the exact filters and links.
// Cached input is already included in input in the CSV. Split it only once.
type Usage = [uncached: number, cached: number, output: number, requests: number]
type Pair = [old: Usage, revised: Usage]
interface Trial {
  id: string
  passed: [number, number]
  planned: number
  full: Pair
  prefix?: Pair
}

export const TRIALS: Trial[] = [
  { id: 'S-N03', passed: [2, 2], planned: 2,
    full: [[16676, 84736, 8925, 19], [14566, 64000, 7623, 17]] },
  { id: 'S-R02', passed: [2, 2], planned: 2,
    full: [[11131, 46848, 10167, 13], [10329, 32000, 9411, 11]] },
  { id: 'D-P03', passed: [7, 7], planned: 7,
    full: [[150949, 2075648, 10874, 24], [178787, 2192640, 9352, 26]] },
  { id: 'D-P04', passed: [6, 7], planned: 7,
    full: [[191678, 3216640, 15463, 37], [125450, 2549504, 9784, 29]],
    prefix: [[189472, 3076352, 15171, 36], [123721, 2132736, 9082, 26]] },
  { id: 'S-N01', passed: [2, 2], planned: 2,
    full: [[13581, 54016, 6892, 15], [12266, 59904, 4912, 16]] },
  { id: 'S-R01', passed: [2, 2], planned: 2,
    full: [[15097, 55552, 22010, 15], [14679, 82176, 17212, 22]] },
  { id: 'B-1a', passed: [1, 1], planned: 1,
    full: [[3602, 6144, 1427, 5], [7402, 22528, 2497, 11]] },
  { id: 'B-1b', passed: [1, 1], planned: 1,
    full: [[3559, 6144, 713, 5], [4091, 8192, 940, 6]] },
  { id: 'S-L01', passed: [2, 2], planned: 2,
    full: [[23062, 182272, 6346, 19], [19487, 171776, 5648, 19]] },
  { id: 'S-L03', passed: [2, 2], planned: 2,
    full: [[15358, 53248, 8101, 15], [10125, 38144, 4433, 13]] },
  { id: 'S-H01', passed: [7, 9], planned: 9,
    full: [[61782, 965888, 35220, 71], [39135, 467200, 18297, 48]],
    prefix: [[54792, 775424, 32990, 64], [32067, 345600, 15551, 41]] },
  { id: 'S-H02', passed: [10, 3], planned: 10,
    full: [[53902, 803840, 28080, 66], [30707, 294656, 27538, 39]],
    prefix: [[24084, 170752, 13629, 28], [21859, 159488, 23279, 29]] },
]

export const SCOPES = [
  ['both', '两版均通过的 9 题'], ['without', '这 9 题去掉 D-P03'],
  ['prefix', '共同通过的 37 轮'], ['all', '完整 12 题（含提前停止）'],
  ...TRIALS.map(t => [t.id, t.id + ' · 单题']),
]

export const PRICES = [
  { id: 'original', parodyName: 'TEA 实验原价', ratesCny: { input: 0.8, cached: 0.1, output: 2.7 } },
  ...MODELS,
]

export function compareBills(scope: string, rateId: string) {
  const selected = TRIALS.filter(t => {
    if (scope === 'both' || scope === 'without') {
      return t.passed.every(n => n === t.planned) && (scope !== 'without' || t.id !== 'D-P03')
    }
    return scope === 'all' || scope === 'prefix' || t.id === scope
  })
  const rate = (PRICES.find(p => p.id === rateId) ?? PRICES[0]).ratesCny
  const rows = [0, 1].map(side => {
    const usage: Usage = [0, 0, 0, 0]
    let passed = 0
    for (const t of selected) {
      const pair = scope === 'prefix' && t.prefix ? t.prefix : t.full
      pair[side].forEach((v, i) => { usage[i] += v })
      passed += scope === 'prefix' ? Math.min(...t.passed) : t.passed[side]
    }
    const [input, cached, output, requests] = usage
    const costs = [input * rate.input, cached * rate.cached, output * rate.output].map(n => n / 1e6)
    return { usage, requests, passed, costs, tokens: input + cached + output, bill: costs.reduce((a, b) => a + b, 0) }
  })
  return { rows, rate, change: (rows[1].bill / rows[0].bill - 1) * 100 }
}
