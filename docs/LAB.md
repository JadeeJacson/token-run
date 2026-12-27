# 真实实验模式 · 周五 17:59

从 17:39 开始值班，六个现场共用 20 分钟和 52K Token。时间只随出牌推进，所以可以慢慢读。每张卡限用一次，卡上的分钟数和 Token 在执行时扣除。选定方案后仍可改选，只有「确认并揭晓」会结算。交卷免费，即使耗尽资源也能走到复盘。

## 计分与存档

- 选对方案、完成该方案要求的补救动作，得 60 分。两条关键证据每条另计 20 分。选错或跳过必要补救得 0 分。
- 至少通过五关即发布成功。六关满分 600。复盘里可以展开每关查看当时的操作、最终决定和原实验。
- 随机变体每次抽三关改动条件。读档后现场和手牌顺序不变。变体的模拟结果与固定的原实验分栏展示。
- 单关演练有独立的 8 分钟和 24K Token。只更新单关最高分，离开后丢弃演练进度。
- `localStorage` 中的 `token-burner.lab.v1` 保存最近一次值班的行动记录、变体、单关和整局最高分。读取时按规则重放，拒绝非法操作序列。经典模式继续使用原来的存档键。

<details>
<summary>查看第一关揭晓画面（包含解法）</summary>

![S-H02 的模拟结果和真实逐轮回放](lab-reveal.png)

</details>

## 哪些内容来自原实验

现场简报、文件名、日志台词、卡片消耗、补救方案和玩家结局均为游戏设计。「原实验」展示固定版本的测试或报告结果。下表中的 AG 编号是游戏关卡编号。两项研究均未在浏览器中重新运行。

| 关卡 | 公开记录 | 对照时要留意 |
| --- | --- | --- |
| 两盏绿灯 · S-H02 | [TEA 长流程](https://github.com/JadeeJacson/token-efficiency-agent/blob/1549ab98160319f85567fbe8e8c07dcf0ade3945/docs/controlcode/round2-stage-closeout.md#L21-L29) | 第 4 轮做了两次写后核验，派生文件仍缺字段。字节一致只回答了文件有没有按原样写入。 |
| 迟到的一票 · AG-02 | [AgentGuard 审批恢复测试](https://github.com/JadeeJacson/AgentGuard/blob/805a751f512206de76545eb6e60e95ad95d8e4ce/tests/test_closeout_runtime.py#L651-L682) | 延迟到达的审批要匹配原请求与计划。此处是离线回归测试。 |
| 最后一趟配送 · D-P04 | [TEA 长消息](https://github.com/JadeeJacson/token-efficiency-agent/blob/1549ab98160319f85567fbe8e8c07dcf0ade3945/docs/controlcode/round2-stage-closeout.md#L21-L29) | 旧版预算停止，新版完成第 7 轮。复测同时改变了多项策略，无法单独归因于压缩。 |
| 两份通行证 · AG-04 | [AgentGuard 审批建议留出实验](https://github.com/JadeeJacson/AgentGuard/blob/805a751f512206de76545eb6e60e95ad95d8e4ce/docs/research/live-20261220/README.md#L59-L76) | 证据组在 24 个冲突读取中给出 11 次误放建议，统计的是建议，未据此执行读取。 |
| 再检查一次？ · R5B | [TEA 停止提醒实验](https://github.com/JadeeJacson/token-efficiency-agent/blob/1549ab98160319f85567fbe8e8c07dcf0ade3945/docs/r5-report.md#L9-L16) | 原已通过的 12 条任务中，5 条在加上无条件提醒后退化。 |
| 三次提交，一份报告 · AG-18 | [AgentGuard 交付留出实验](https://github.com/JadeeJacson/AgentGuard/blob/805a751f512206de76545eb6e60e95ad95d8e4ce/docs/research/closeout/results.md#L36) | fused 组有 18 条轨迹到达轮次上限，每条三次相同提议只落地一次，整项交付仍失败。 |

## 如何复算 TEA 账单

数据取自 Dev12 [旧版首测](https://github.com/JadeeJacson/token-efficiency-agent/tree/1549ab98160319f85567fbe8e8c07dcf0ade3945/eval-runs/controlcode/round2-dev12-full-20261226)和[新版复测](https://github.com/JadeeJacson/token-efficiency-agent/tree/1549ab98160319f85567fbe8e8c07dcf0ade3945/eval-runs/controlcode/round2-tea-only-20261227)。每题每版只跑一次。游戏内置聚合数字，换价目表时用量不变。实际改用另一款模型时，用量和完成情况都可能改变。

1. 两个目录均筛选 `system = tea`，按 `case` 配对。从 `trials.csv` 提取 `passed_turns`、`planned_turns` 和完整用量。输入已含缓存命中量，按 `[input - cached, cached, output, requests]` 存入 [bills.ts](../src/game/lab/bills.ts)。
2. 「两版均通过的 9 题」要求双方的通过轮数均等于计划轮数。「去掉 D-P03」再排除该题，检查单题对总数的影响。
3. 「共同通过的 37 轮」逐题取双方通过轮数的较小值 N。在两份 `requests.csv` 中只累加该题 `turn ≤ N` 的请求。完整 12 题与各单题则保留失败轮已经消耗的用量，可能包含提前停止。
4. S-H02 与 D-P04 的回放按题与轮次汇总请求数和 `total`，新版另取 `rounds.csv` 中的 `verified_writes`，存入 [rounds.ts](../src/game/lab/rounds.ts)。未执行的轮次留空。旧版缺少写后核验字段，不推定为零。

TEA 原价按每百万 Token 计算，未命中输入 ¥0.8、命中输入 ¥0.1、输出 ¥2.7。三项分别计费再相加，用未舍入的总额计算变化。另有 12 张游戏价目表，来自 [data.ts](../src/game/data.ts) 的固定快照。

| 比较范围 | 通过轮数（旧 → 新） | 请求（旧 → 新） | 实验原价（旧 → 新，元） |
| --- | --- | --- | --- |
| 两版均通过的 9 题 | 21 → 21 | 130 → 141 | 0.6626013 → 0.6519972 |
| 共同通过的轮次 | 37 → 37 | 258 → 237 | 1.4463655 → 1.1872596 |
| 完整 12 题 | 44 → 40 | 304 → 257 | 1.6197878 → 1.2895381 |

9 题的新版多用了 18,717 个未命中输入和 106,752 个命中输入，少用了 13,427 个输出。按实验原价，输出节省抵消了输入增加，费用下降 1.60%。切到 Gloom Air 后，同一批用量的费用上升 1.09%。

运行 `npm test` 可校验回放合计、各比较范围的基准数、费率切换和全部变体组合。测试只读本地快照，无需联网。
