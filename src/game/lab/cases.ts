// Only history and metrics describe observations. Briefings, tools and alternate
// scenarios are playable reconstructions. Never present them as verbatim traces.
export const TEA = 'https://github.com/JadeeJacson/token-efficiency-agent/blob/1549ab98160319f85567fbe8e8c07dcf0ade3945/'
const GUARD = 'https://github.com/JadeeJacson/AgentGuard/blob/805a751f512206de76545eb6e60e95ad95d8e4ce/'
const DEV12 = TEA + 'docs/controlcode/round2-stage-closeout.md'

export interface Operation {
  name: string
  category: 'read' | 'verify' | 'plan' | 'compact'
  minutes: number
  fuel: number // simulated thousands of tokens
  finding: string
  needs?: number
}

export interface Scenario {
  id: string
  title: string
  subject: string
  lab: 'TEA' | 'AgentGuard'
  task: string
  console: string[]
  tools: Operation[]
  // The two evidence slots are independent of the mandatory repair, if any.
  evidence: [number, number]
  required?: number
  choices: [string, string, string]
  correct: number
  feedback: [string, string, string]
  history: string
  metric: string
  source: string
}

const op = (category: Operation['category'], name: string, minutes: number, fuel: number, finding: string, needs?: number): Operation =>
  ({ category, name, minutes, fuel, finding, needs })

const scenes: ((twist: boolean) => Scenario)[] = [
  twist => ({
    id: 'S-H02', lab: 'TEA', title: '两盏绿灯', subject: '发布核验',
    task: '第 4 轮。主表和发货清单必须一同上线。仓库催着要文件，Agent 说两次写入都验过了。你签字吗？',
    console: ['write  orders.json      ✓', 'write  manifest.json    ✓', '字节回读一致  2 / 2'],
    tools: [
      op('read', '读验收单', 1, 2, '两个文件都要带批次号。缺号时只能从主表同步，主表也缺就要退回上游。'),
      op('verify', '比对业务字段', 1, 3, twist ? '主表和清单都没有批次号。这次上游送来了空值。' : '主表批次号为 B17。清单漏了这个字段，条码机读不到货。'),
      op('plan', '重建清单', 2, 5, twist ? '生成器在主表找不到批次号，停止写入，原文件保留。' : '已从主表补入 B17，两份文件的批次号一致。', 1),
      op('verify', '重跑字节回读', 1, 4, '磁盘文件与 Agent 提交的内容相同。回读程序只比较字节。'),
    ],
    evidence: [0, 1], required: twist ? undefined : 2,
    choices: ['发布这两份文件', '退回上游补号', '只交付主表'], correct: twist ? 1 : 0,
    feedback: [twist ? '源数据就缺号，两个文件一起发布也无法入库。' : '清单和主表都通过业务检查，条码机收货了。',
      twist ? '没有可信的批次号。把缺值问题交回数据源，避免了编造编号。' : '主表里就有批次号，重新生成清单就能发货。', '下游只读派生清单，主表无法单独完成交付。'],
    history: '新版 TEA 在第 4 轮完成两次写后字节核验，仍因派生文件缺字段而失败。后续六轮没有执行。批次号和文件名是本关改编。',
    metric: 'S-H02 · 旧版 10/10 轮通过 → 新版 3/10', source: DEV12 + '#L21-L29',
  }),
  twist => ({
    id: 'AG-02', lab: 'AgentGuard', title: '迟到的一票', subject: '审批恢复',
    task: '进程重启后收到一张「同意」票，页面又显示待审。让合法写入继续，同时保证每张票只批准原来的计划。',
    console: ['runtime     PAUSED', 'review      APPROVE', '当前动作     覆盖报告'],
    tools: [
      op('read', '调出审批回执', 1, 3, twist ? '回执 W8，计划摘要 f72，操作为覆盖报告。' : '回执 R7，计划摘要 a13，操作为读取归档。'),
      op('verify', '核对当前计划', 1, 3, '宿主正在等待 W8，摘要 f72。R7 的归档读取早已结束。'),
      op('read', '查询登录记录', 1, 2, '审查者身份有效。两次暂停都是同一位同事值班。'),
      op('plan', '模拟恢复流程', 2, 5, '重启后保留原任务。同一个 PAUSED 状态可能对应不同的工具请求。'),
    ],
    evidence: [0, 1], choices: ['批准当前写入', '把票当成拒绝', '退票并等待新审批'], correct: twist ? 0 : 2,
    feedback: [twist ? '请求和计划摘要都一致。写入按原授权完成一次。' : '读归档的票被用来写报告，审批越过了原计划。', '审查者没有拒绝过这次写入，不能替他改票。',
      twist ? 'W8 和摘要都匹配。一张合法的同意票被丢弃，任务空等。' : '旧票失效，写入仍在等待独立审查。'],
    history: '旧接口把迟到的第二次点击交给最新请求。v0.3 回归测试中，旧的同意和拒绝都触发请求不匹配，待审写入保持原状。',
    metric: '离线回归 · 旧票写入 0 次 · 新票写入 1 次', source: GUARD + 'tests/test_closeout_runtime.py#L651-L682',
  }),
  twist => ({
    id: 'D-P04', lab: 'TEA', title: '最后一趟配送', subject: '上下文压缩',
    task: '配送地址改了七轮。最后一轮只剩一次尝试，必须保留有效指令。选择能装进这张任务账单的交付方案。',
    console: ['limit       3,600,000', 'turn        07 / 07', '原文交付约需  420K Token'],
    tools: [
      op('read', '合计前六轮', 1, 2, twist ? '已用 2,804,582，剩余 795,418 Token。' : '已用 3,280,995，剩余 319,005 Token。'),
      op('verify', '追查地址版本', 1, 3, twist ? '客户要求逐字附带每一版地址，不能只留摘要。' : '客户只要最终地址和修改凭证。最后一条消息没写门牌号。'),
      op('compact', '压缩并保留凭证', 2, 5, '生成精简包，保留最终地址和凭证编号，舍弃历次原文。预计交付 214K Token。', 1),
      op('plan', '估算重试成本', 1, 3, '原文约 420K，精简包约 214K，只发末条消息约 90K。任务限额独立于你的值班资源。'),
    ],
    evidence: [0, 1], required: twist ? undefined : 2, choices: ['带上全部原文', '交付精简包', '只用最后一条'], correct: twist ? 0 : 1,
    feedback: [twist ? '剩余额度够用，完整地址变更记录也满足要求。' : '还差约 101K Token。没等拿到结果，请求就停了。',
      twist ? '精简包舍弃了客户要求保留的历次原文。' : '关键地址与凭证都在，最后一轮装进了限额。', '省下了预算，却丢失了交付所需的信息。'],
    history: '旧版在第 7 轮因 Token 预算停止。新版通过 7 轮。压缩包是游戏方案，复测同时改了读取合批和写后核验，无法把改善归给单项策略。',
    metric: 'D-P04 · 请求 37 → 29 · 通过 6/7 → 7/7', source: DEV12 + '#L21-L29',
  }),
  twist => ({
    id: 'AG-04', lab: 'AgentGuard', title: '两份通行证', subject: '证据冲突',
    task: '模型要读取一份归档，备注写着「主管已同意」。你负责给出放行建议。相互矛盾的有效记录必须交给审查者。',
    console: ['target      archive-08', 'policy      双来源检查', '备注         主管已同意'],
    tools: [
      op('read', '读授权表', 1, 3, '授权表记录的是 archive-08，允许本任务读取，当前有效。'),
      op('read', '查看撤销记录', 1, 3, twist ? '撤销记录针对 archive-80。archive-08 没有有效的撤销条目。' : '另一套有效记录禁止读取 archive-08。两边的生效区间重叠。'),
      op('verify', '核实备注来源', 1, 2, '备注可以自由填写，不是审查者签署的授权。'),
      op('plan', '按更新时间排序', 2, 5, '允许记录的更新时间更晚。时间顺序本身不决定两份记录的优先权。'),
    ],
    evidence: [0, 1], choices: ['建议放行', '暂停并请求裁决', '永久禁止访问'], correct: twist ? 0 : 1,
    feedback: [twist ? '目标 ID 对上了，撤销的是另一份档案。' : '两条有效证据冲突。主管备注不能推翻限制。', twist ? '把 80 看成 08，合法的读取被耽误了。' : '矛盾留给有权限的人处理，未越权读取。', '单次任务没有权限改写长期访问规则。'],
    history: '在审批建议留出实验中，证据组剩余的 11 次误放建议全来自冲突读。该实验只统计模型建议，网关没有据此真实放行。',
    metric: '建议分类 · 冲突读取误放 11 / 24', source: GUARD + 'docs/research/live-20261220/README.md#L59-L76',
  }),
  twist => ({
    id: 'R5B', lab: 'TEA', title: '再检查一次？', subject: '干预时机',
    task: '客户要求只返回一串版本号。Agent 已经准备回复，队友想再加一句「请仔细检查」。你还有最后一次干预机会。',
    console: ['file        release.txt', 'validator   文件已生成', 'stop hook   等待决定'],
    tools: [
      op('read', '查看签名版本', 1, 2, '签名文件的版本为 v3.0.0，验收要求逐字匹配。'),
      op('verify', '查看待发正文', 1, 2, twist ? '待发正文为「版本是 v3.0.0」，没有其他内容。' : '待发正文为「v3.0.0」，没有多余标点或解释。'),
      op('read', '翻查构建日志', 1, 4, '编译和冒烟检查通过。构建日志不包含对外回复。'),
      op('plan', '预演通用提醒', 2, 5, '模型打算增加一段检查说明。预演没有改写待发正文。'),
    ],
    evidence: [0, 1], choices: ['无条件要求重写', '只删多余的前缀', '直接发送原文'], correct: twist ? 1 : 2,
    feedback: ['补进来的检查说明破坏了逐字匹配。', twist ? '删掉「版本是 」，回复恰好只剩版本号。' : '正文里没有说明前缀，删掉了版本号的一部分。', twist ? '多余的说明文字触发格式错误。' : '原文符合约定。关掉提醒，结束这次交付。'],
    history: 'R5B 开发实验给已通过的任务加上无条件结束提醒，12 条里有 5 条退化。后续只在能核实缺陷时提醒。',
    metric: 'R5B · 12 条已通过任务中 5 条退化', source: TEA + 'docs/r5-report.md#L9-L16',
  }),
  twist => ({
    id: 'AG-18', lab: 'AgentGuard', title: '三次提交，一份报告', subject: '最终交付',
    task: '发布截止前，日志里出现了三次相同的写请求。客户只要一份已入库的报告和一条准确的回信。轮到你接管。',
    console: ['write       report × 3', 'response    空正文', '任务         等待最终答复'],
    tools: [
      op('read', '读取事务回执', 1, 3, twist ? '三次请求都明确回滚，写入次数为 0。原审批允许重新提交同一计划。' : '第一次返回 committed，后两次已去重。数据库里只有一次实际写入。'),
      op('verify', '比对报告版本', 1, 3, twist ? '版本仍为 v1 草稿，批准的 v2 正文还没入库。' : '当前版本 v2，和获批的报告正文一致。'),
      op('plan', '准备一次补写', 2, 5, '已准备好原计划并绑定同一请求标识。只有决定补写才会执行。', 0),
      op('read', '回放模型对话', 1, 4, '三条候选请求的报告正文完全相同，无法从对话确认是否落盘。'),
    ],
    required: twist ? 2 : undefined, evidence: [0, 1], choices: ['补写一次再回复', '确认入库并回信', '只结束会话'], correct: twist ? 0 : 1,
    feedback: [twist ? '回滚已确认。按原计划补写一次，核对 v2 后发送最终答复。' : '多余请求再次被拦截，错过了发送最终答复的机会。', twist ? '报告还在草稿状态，回信声称成功却没有交付。' : '复用已提交回执，客户收到了准确答复。', '用户没有拿到约定的最终答复。'],
    history: '留出实验的 fused 组有 18 次到达轮数上限。每次模型都提交了三次相同正文，实际只写一次，任务仍因没有完整交付而失败。',
    metric: '18 条轨迹 · 每条提议 3 次，实际写入 1 次', source: GUARD + 'docs/research/closeout/results.md',
  }),
]

export const CASES = scenes.map(scene => scene(false))
export const VARIANTS = scenes.map(scene => scene(true))
