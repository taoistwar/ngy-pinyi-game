# Stage 8 报告：Intermediate Zoom-Out（二审，带首份报告对照）

> Reviewer：egm-zoom-out（二审 subagent，输入含 stage5 报告）。逐条复核一审结论，标注 CONFIRMED / REJECTED / NEW。

## 复核结论

- **一审 Blocker（hintUsed 清空错池）→ CONFIRMED**，代码三关组件坐实，仍是落地前必须解的关。
- **NPC medial 契约缺口 → CONFIRMED**（`npc.ts:13` union 无 medial；`server/npc.js:20` 白名单无 medial；`localHint` 无 medial 分支 → 服务端 400 → 误导性声调兜底文案）。
- **一审 Z2（mastery-distribution.ts 单函数模块 = YAGNI）→ REJECTED**：Non-Goals 明确不改 `report.ts` 口径，速度分布并入 report.ts 反而违反该边界；60 行只读统计独立成模块是合理职责切分。
- **一审 Z5（12 步锁定 TDD 顺序）→ REJECTED**：批处理 TDD（先全红再逐模块转绿）合法；但"测试 import 尚不存在的模块不可编译"是独立问题（见 stage9 B7）。

## NEW 发现

- **M3（词级 attemptsUsed 过度生成 part key）**：词级次数写到全部 part 的 Attempt 上，按"每个 part attemptsUsed≥2 出 key"会把首答已对的 part 也拉进错池。判据应为该 part 自身 `correctFirstTry === false`。
- **N4（超时 chosenTone===0 误归声调题）**：`ToneRound` 的 `TONE_BUTTON_ORDER = [1,2,3,4,0]`，轻声 0 是真实可选项；"孩子把非轻声听成轻声"是合法错因，会被 `chosenTone===0` 过滤误杀。超时过滤统一改用独立 `timedOut` 字段。
- **N5（Option A 混淆对成本被高估）**：`report.confusions` 已可从 attempts 回溯混淆对（Attempt 同时存 `tone` 与 `chosenTone`），trade-off 表述应改。
- **一致性项**：文档 Open Q1 称"adaptive 与 mastery 各管各的"，但补弱局 attempts 进主池会喂 `baseStats`/`baseWeight`，两套系统实际经共享数组单向耦合。表述应改为"经 attempts 单向反馈、刻意不做反向降权"。

## CONFIRMED（一审维持）

- Z1/I1 CONFUSABLE_INITIALS 悬空引用（Major）
- Z3 近期度三档衰减无依据（降级 Nit，用 lastErrorSession 近度替代）
- Z4(b) firstTrySessions 可简化为 streak（Nit）
- Z6 Alternatives D/E 重复搬运（Nit）
- I2 存储配额静默失败（Major）
