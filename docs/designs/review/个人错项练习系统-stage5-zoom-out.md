# Stage 5 报告：Zoom-Out + Inventive-Catalyst（个人错项练习系统.md）

> 生成：egm-review uninterrupted 模式，2026-11-09。Reviewer：egm-zoom-out + egm-inventive-catalyst（并行 subagent）。
> 范围：全文档（含 Implementation Plan）。

## egm-zoom-out（Skeptical Architect）

### Z1. Major — mastery-round.ts 重写 adaptive.ts 的选项构建逻辑（重复造轮子）
文档声明"三个新模块都不 import `adaptive.ts`"，但 `CONFUSABLE_INITIALS`（17 对易混声母表）、`hardInitialOptions`、`pickOptions`、拼写选项三分支全部在 `adaptive.ts`，`data/*`/`spell.ts` 里不存在。文档"复用 CONFUSABLE_INITIALS 逻辑——若为纯函数则可接受 import 自 data/spell.ts"是悬空引用：它既不让 import adaptive，又没说要挪。
**建议**：把选项构建抽成新叶子 `src/game/question-options.ts`（不 import progress/adaptive/screens），adaptive.ts 与 mastery-round.ts 共同 import；按 AGENTS.md §2 拆分单独 commit。

### Z2. Major — mastery-distribution.ts 为单函数建模块（YAGNI）
整个模块就一个 `speedDistribution(attempts, window)` 聚合函数；`report.ts` 已有同类"attempts → 统计"职责（accuracy/confusions）。应并入 `report.ts` 或 `mastery.ts`，不为 60 行函数引入两个新文件。

### Z3. Major — 近期度三档衰减系数（7d 1.5× / 30d 1.2× / 更早 1.0×）无依据
数字是拍脑袋启发式。`MasteryEntry.lastErrorSession` 已提供"近度"信号，v1 用 `severity(attemptsUsed) × 近度`（lastErrorSession 越小越近）即可；`updatedAt` 字段随之可删。

### Z4. Major/Nit — `npc.ts` 改动未列入 Files Changed；MasteryEntry 状态机比 brief 复杂
(a) `spellErrorType` 加 `'medial'` 但 `npc.ts` 的 `localHint` 无 medial 分支 → 三拼介母错时 NPC 提示 fallback 到默认"先听开头"，误导孩子；Files Changed 表未列 `npc.ts`（与 design critic 的 Blocker 同源）。
(b) brief 的 `consecutiveFirstTry: number` 被改成 `firstTrySessions: number[]`（动态数组 + 每局批量推进），复杂度上升；可简化为 `streak: number`（某局没抽到该 base 自然不增减），代码量减半。

### Z5. Nit — 12 步实现计划过度锁定 TDD 顺序
"先写完所有失败测试再统一实现"违反 TDD 红绿节奏（测试覆盖的实现还不存在，观察不到"失败"）；步骤 4/5 无强依赖却被锁死顺序。设计文档应停在"模块边界 + 接口 + 不变量"。

### Z6. Nit — 7 个 Alternatives 中 D/E 是 brief 已决结论的重复搬运，核心决策被稀释
建议砍到 3–4 个关键 trade-off。

## egm-inventive-catalyst（TRIZ）

### I1. Major — 选项生成双份维护 = 漂移风险（Extraction）
同 Z1，且强调用户可见后果：普通练习与补弱项两套困难档易混声母选项各写一份，日后必然漂移。
**解法**：Extraction——抽 `question-options.ts` 纯叶子，双方 import，不改 adaptive 对外 API。
**次要代价**：新增叶子 + 测试；`adaptive.test.ts` 回归面扩大；按 §3/§9 拆分须单独 commit。

### I2. Major — 存储配额"可接受"是被动接受的假妥协（Inversion + Beforehand Cushioning）
文档对 iOS 5 MB 限额只给 mastery 自身设软上限，未核验 attempts(1.5 MB) + mastery + 音频 manifest + SW cache 的**合计**预算；`saveProgress` 的 catch 静默吞 quota exceeded。
**解法**：把"配额写满"从静默失败反转成受控降级——saveProgress 捕获 QuotaExceeded 时按"最旧 attempts 优先丢弃、保留 mastery/sessions/equipped"主动裁剪回写 + `console.warn`；可选加总字节预算提前修剪。
**次要代价**：字节预算估算有误差；主动修剪真实丢历史；progress.ts/App.test.tsx 回归面扩大；测试需 mock setItem 抛 QuotaExceededError。

### I3. Nit（观察项）— 双"掌握"权威并存
adaptive 的 base 级 `mastered`（降权）与 mastery 的错项级 `learned`（退出）是两套权威，家长可能看到"ba 已掌握"但"补弱项还在出 ba_3"。文档用 UI 文案区分缓解；可选 Intermediary（共享派生熟练度索引）但解耦理由本身成立，不强制。

**已核验无假妥协的决策**：tone-key 改目标声调、词题 part 级 key、session 用计数器、hint/超时过滤方向、attemptsUsed 旧数据标 unknown——均已合理化解。

## 源码核实（主 agent 复验，2026-11-09）

| 断言 | 核实结果 |
|---|---|
| `hintUsed` 定义（三关组件） | **坐实**：`hintUsed: npc.used \|\| wrong > 0 \|\| timedOut`（ToneRound:78 / WordRound:80 / SpellRound:95）。按文档过滤规则 `hintUsed===true → 不进错池`，凡答错过一次都被过滤 → **错池恒空，Blocker**（需拆 `npcUsed` / `timedOut` 字段） |
| `NpcErrorType` 无 medial | **坐实**：`npc.ts:13` = `'tone'\|'initial'\|'final'\|'whole'`；`localHint` 无 medial 分支 |
| `CONFUSABLE_INITIALS` 位置 | **坐实**：在 `adaptive.ts`，不在 data/spell.ts |
| `chosenTone===0` 来源 | 修正：`SpellRound:90` / `WordRound:76` 的 `first.tone ?? 0`（超时未选）；ToneRound 的 chosenTone 来自涂鸦判定恒 1–4，文档"声调题超时 chosenTone=0"表述不准确 |
