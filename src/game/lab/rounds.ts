// Dev12, system=tea, grouped by (case, turn). The old report did not record
// verified_writes. Missing rounds after a stop must never be treated as zero-cost passes.
type Round = [requests: number, tokens: number, verifiedWrites?: number]
export const ROUNDS: Partial<Record<string, [Round[], Round[]]>> = {
  'S-H02': [
    [[15, 74263], [6, 56146], [7, 78056], [7, 96357], [5, 77718], [4, 65216], [5, 87383], [7, 134696], [6, 127085], [4, 88902]],
    [[19, 96675, 2], [6, 59883, 2], [4, 48068, 1], [10, 148275, 2]],
  ],
  'D-P04': [
    [[7, 204995], [5, 284545], [7, 590154], [7, 786186], [5, 700474], [5, 714641], [1, 142786]],
    [[6, 175294, 1], [5, 282595, 1], [3, 251146, 1], [4, 443680, 1], [5, 691473, 1], [3, 421351, 1], [3, 419199, 1]],
  ],
}
