# Consolidated Review Report — 个人错项练习系统

* **Date:** 2026-11-09
* **Target:** `docs/designs/个人错项练习系统.md`
* **Mode:** uninterrupted（5 阶段 8 路 reviewer，uninterrupted）
* **Reviewers:** zoom-out ×2（一审+二审）/ inventive-catalyst / comprehension / design / structural / style ×2 / implementation-readiness / codebase-details

---

## 统计

| 级别 | 数量 | 说明 |
|---|---|---|
| 🔴 Blocker | 7 | 实施前必须修复，否则系统不运转或判定错误 |
| 🟡 Major | 14 | 设计缺陷 / 文档缺口，实施前应修复 |
| 🟢 Nit | 18 | 措辞 / 术语 / 冗余，可批量清理 |
| 撤销 | 2 | 一审判断经二审复核不成立 |

---

## 🔴 Blocker（7 条）

### B1. `hintUsed` 过滤规则使错池恒空
**来源：** design-D1 / impl-read-B3 / zoom-out-二审-B1（4 路独立命中）
**代码证据：** `ToneRound.tsx:78` / `WordRound.tsx:80` / `SpellRound.tsx:95`：
```ts
hintUsed: npc.used || wrong > 0 || timedOut
```
凡 `attemptsUsed ≥ 2`（答错过）的 attempt 必 `hintUsed === true` → 文档过滤规则 `hintUsed === true → 不进错池` 把**所有**应入池记录过滤掉。
**后果：** 错池永远为空，`activeMasteryCount` 恒 0，「调调的挑战」入口永远不出现，整套功能空转。
**修法：** Attempt 拆 `npcUsed: boolean` + `timedOut: boolean` 两个独立字段；过滤改为 `npcUsed || timedOut → 不进错池`；`hintUsed` 保留（= `npcUsed || timedOut || wrong > 0`），兼容现有 `report.ts`。Files Changed 表补 `progress.ts` 新字段行。

### B2. 「已学会」判定规则 2 粒度错误
**来源：** design-D2
**问题：** 文档写"base B 出现首答对 → B 名下**所有** active 错项推进 session credit"。本局只问到 `B_1` 且首答对，不应给 `B_3` 记 credit。
**修法：** 改为"本局**实际出到错项 K** 且该题 `attemptsUsed === 1` → 推 K 的 `firstTrySessions`；没出到 K 不变"。

### B3. `medial` 契约链缺 3 个文件
**来源：** design-D3 / codebase-F3 / zoom-out-二审-B2 / impl-read-B1（4 路命中）
**代码证据：**
- `npc.ts:13`：`NpcErrorType = 'tone'|'initial'|'final'|'whole'`（无 `medial`）
- `server/npc.js:20`：`ERROR_TYPES = new Set(['tone','initial','final','whole'])`
- `npc.ts` `localHint` 无 `medial` 分支 → 三拼介母错时 NPC 提示 fallback 到通用声调文案，误导孩子
- `spell.ts` 的 `NpcErrorType` import 自 `npc.ts`，不是定义在 `spell.ts`
**后果：** `spellErrorType` 返回 `'medial'` → `npc.request` 发 `errorType='medial'` → 服务端 400 → 客户端 fallback `localHint` → 无 medial 分支 → 误导性提示。
**修法：** 同时改 `spell.ts`（加 medial 判定）+ `npc.ts`（union 加 `'medial'` + `localHint` 加分支）+ `server/npc.js`（`ERROR_TYPES` 加 `'medial'`）。Files Changed 表补这 3 行 + 测试。

### B4. `attemptsUsed` 公式未按题型定义
**来源：** impl-read-B4 / comprehension-C6
**问题：** 文档只说"对了 ? 试错次数+1 : 4"，但三种题型的"试错次数"语义不同：
- **声调题（涂鸦）**：`choose()` 可重复画同一声不重复计错（`ToneRound.tsx` 逻辑），"试错次数" = 画了几次不同声调 + 1？还是总笔画数？
- **词题**：词级"重听整词再确认"次数 vs part 级各 part 的 `correctFirstTry`，文档未定。
- **拼写题**：多块同时错时，"第几次对"是确认按钮次数还是逐块修正次数？
**后果：** 实现者无法写代码。
**修法：** 文档补一张表：题型 × attemptsUsed 取值规则（含 reveal=4 的判定条件）。

### B5. "session = 10 题"在代码中不成立
**来源：** codebase-F1
**代码证据：**
- `Home.tsx`：`count: mode === 1 ? 10 : 8`（词/拼写 8 题）；`startDaily` 5 题；`onAdventure` 3 题
- `App.tsx` `finish()` 对**所有**局统一调用，无按题目数区分的分支
**后果：** `sessions` 计数器若照"每局 +1"实现，实际会混合 3/5/8/10 题的局；"连续 3 个 session 首答对"里可能 3 局只有 3 题（冒险），掌握退出被小局稀释。
**修法：** 改口径为"session = 任意一次 `finish()` 调用"，"3 个 session"= 最近 3 次任意局；或按 `summary.results.length ≥ 5` 过滤小局。文档需明确选哪个。

### B6. "NPC 契约" "见下"悬空指针
**来源：** comprehension-C1
**问题：** 拼写题 key 行写"取 `spellErrorType` 第一块（与 NPC 契约一致，**见下**）"，全文无"NPC 契约"定义章节，"见下"无指向。
**修法：** 删"见下"，就地给出 `spellErrorType` 的优先级顺序（如 `initial → medial → tone → final`）；`NpcErrorType` union 定义指向 `npc.ts`。

### B7. 步骤 1 "先写全部失败测试"不可编译
**来源：** impl-read-B2
**问题：** 步骤 1 要求先写 `mastery.test.ts` / `mastery-round.test.ts` / `mastery-distribution.test.ts` 的失败测试，但这些测试 import 的模块（`mastery.ts` 等）尚不存在 → 测试文件无法编译 → 无法"观察到失败"。
**修法：** 改为逐模块 TDD：每个模块先写该模块的失败测试（可 import 类型定义，桩函数返回空值），跑红 → 实现 → 转绿，再下一模块。或写"类型 + 桩函数"先行，测试再 import 桩。

---

## 🟡 Major（14 条，去重后）

### M1. `CONFUSABLE_INITIALS` 位置写错（6 路命中）
**来源：** zoom-out-Z1 / inventive-I1 / comprehension-C4 / design-D4 / zoom-out-二审-M1 / codebase-F2
**代码证据：** `CONFUSABLE_INITIALS` + `hardInitialOptions` 在 `adaptive.ts`（私有、未导出），不在 `data/*` 也不在 `spell.ts`。
**后果：** 文档说"import 自 data/spell.ts"是悬空引用；照做要么违规 import adaptive、要么复制 18 行映射表 → 普通轮与补弱轮各一份 → 漂移。
**修法：** 抽新叶子 `src/game/question-options.ts`（含 `CONFUSABLE_INITIALS` + `hardInitialOptions` + `pickOptions` + 四声/拼写选项构造），`adaptive.ts` 与 `mastery-round.ts` 共同 import。按 §3/§9 拆分单独 commit。Files Changed 表补 `adaptive.ts`（modified：删常量改 import）+ 新叶子文件。

### M2. 存储配额"可接受"未核验
**来源：** inventive-I2 / zoom-out-二审-M2
**问题：** 文档只给 mastery 自身设软上限（~60-80 KB），未核验 `attempts`(1.5 MB) + `mastery` + 音频 manifest + SW cache 的合计 vs iOS 5 MB 限额；`saveProgress` catch 静默吞 quota exceeded。
**修法：** `saveProgress` 捕获 QuotaExceeded 时主动裁剪（最旧 attempts 优先丢、保留 mastery/sessions/equipped）+ `console.warn`；可选总字节预算提前修剪。测试 mock `setItem` 抛 QuotaExceededError。

### M3. 词级 `attemptsUsed` 过度生成 part 级错项 key
**来源：** zoom-out-二审-M3
**问题：** 词级 `attemptsUsed`（如 2）写到全部 3 个 part 的 Attempt 上；若按"每个 part 的 `attemptsUsed≥2` 生成 `word_id_i`"，则首答已对的 part 也进错池。
**修法：** 生成 `word_id_i` 的判据 = 该 part 的 `correctFirstTry === false`（或该 part 的 `attemptsUsed ≥ 2`），词级 `attemptsUsed` 仅作严重度权重。文档需明确选择器。

### M4. `loadProgress` 缺 `sessions`/`mastery` 归一化
**来源：** design-D6
**修法：** 新增 `readSessions(value): number`（仿 `readCount`）+ `readMastery(value): MasteryState`（校验 state 枚举、firstTrySessions 升序数组、number 字段；损坏 entry 丢弃不崩）。

### M5. 同 key 同 session 多出的执行顺序未定义
**来源：** design-D7
**修法：** 补"同一 key 同一局多次出题：任一题答错 → 该 key `firstTrySessions` 重置；全部首答对 → 推进。按 key 汇总，不按题序"。

### M6. "30% 新题配额"未定义
**来源：** comprehension-C3
**修法：** 加一句话："`buildRound` 的 `sampleBases`/`sampleWords` 保证 `ceil(count × 0.3)` 个槽位给从未见过的 base/word（`freshQuota`）。"

### M7. "baseStats 20 题窗口"未解释
**来源：** comprehension-C5 / style-M1
**修法：** 加"`baseStats` 取该 base 最近 20 条 attempt 算 `errorRate` 与 `mastered`"；补弱局 attempts 进主池后窗口会混入补弱数据，标注"若判定干扰 adaptive，改用 source 标签过滤；本稿按进入主池处理"。

### M8. "练习 Tab"现有内容未说明
**来源：** comprehension-C7
**修法：** 加一句"练习 Tab 现有：覆盖示例 + 范围/节奏 + 三种任务卡（声调/词/拼写）+ 调调说明。补弱项卡插在三种任务卡之后。"

### M9. "brief" 外部引用 + 流程遗留注释泄漏
**来源：** comprehension-C2 / structural-S2
**修法：** "对 brief 的一处修订，需要你确认"→ 删；改标题为"错项 key（目标声调维度）"；正文首行加"修订自 `concepts_brief.md` D2，见 Alternatives Option A"。

### M10. 杜撰的 "Goldfish Finding N/N(b)" 编号
**来源：** structural-S1
**问题：** `concepts_brief.md` 无全局 "Finding 1..N" 或 "(b)" 子编号；引用指向错位。
**修法：** 改真实定位符（`concepts_brief.md §Analysis/Major#N`）+ 相对链接 `../../concepts_brief.md`。

### M11. 规范性引用无链接
**来源：** structural-S3
**修法：** `AGENTS.md §1.2/§2`、`brief D1` 等裸文字 → 相对链接 `../../AGENTS.md`、`../../concepts_brief.md`。

### M12. `chosenTone === 0` 过滤规则与声调题不符（3 路命中）
**来源：** design-D5 / codebase-F4 / zoom-out-二审-N4
**代码证据：** `ToneRound.tsx:19` `TONE_BUTTON_ORDER = [1,2,3,4,0]`——轻声 0 是**真实可选项**（孩子可故意画轻声）；`chosenTone === 0` 也出现在 `WordRound.tsx:76` / `SpellRound.tsx:90` 的 `first.tone ?? 0`（超时未选）。
**后果：** 按文档"声调题超时 chosenTone=0 → 不出 key"，孩子真把某题听成轻声（合法错因）会被误过滤。
**修法：** 超时过滤统一用独立 `timedOut` 字段（B1 的新字段）；`chosenTone === 0` 仅过滤"轻声"（非有效目标声调），不混超时。

### M13. mastery 接线缺文件 + `finish()` session 递增顺序
**来源：** impl-read-M3
**问题：** Files Changed 表缺 `Play.tsx`（补弱项局的分发）和 `adaptive.ts`（`buildRound` 不变但 `questionSyllable` 需补弱项局复用）；`finish()` 中 `sessions += 1` 在 `appendAttempts` 之前还是之后影响 `lastErrorSession` 取值。
**修法：** 表补 `Play.tsx` + `adaptive.ts`（若需要）；`finish()` 顺序锁定为：`sessions += 1` → `registerRoundSettlements(attempts, mastery, sessionKey)` → `appendAttempts` → `saveProgress`。

### M14. 无具体测试断言规格
**来源：** impl-read-M4
**问题：** 步骤 1 只写"跑 `npm test` 确认红"，没给每个测试用例的输入/输出/断言。
**修法：** 每个新测试文件补 3-5 条关键断言（如 `registerRoundSettlements` 给定 attempts + sessionKey → 返回 mastery 的 `active` 列表 = 哪些 key；`buildMasteryRound` 给定 pool + count → 返回的 Question 数组长度 = count 且全部来自 pool）。

---

## 🟢 Nit（18 条，去重后）

| # | 内容 | 来源 |
|---|---|---|
| N1 | 近期度三档衰减（7d/30d）无依据；用 `lastErrorSession` 近度替代，删 `updatedAt` | zoom-out-Z3 / 二审-N1 |
| N2 | `firstTrySessions: number[]` 可简化为 `streak: number` | zoom-out-Z4 / 二审-N2 |
| N3 | 7 个 Alternatives 中 D/E 是 brief 已决结论搬运，建议砍到 3-4 个 | zoom-out-Z6 / 二审-N3 |
| N4 | "213 行 adaptive.test.ts"数字无解释力 → "全量回归" | comprehension-C11 |
| N5 | "调调"/"三拼"/"base" 未定义术语 | comprehension-C9–C11 |
| N6 | OQ3（多设备标注）未显式闭合 | structural-S5 |
| N7 | "streak 清零"应为 `firstTrySessions` 清零（术语与 schema 一致） | structural-S4 / style-N6 |
| N8 | "可接受"/"确定性、可测试"/口语引号"错得多、错得近" | style-M1/M2/M3 |
| N9 | "体验差且低效" / "毫无加权意义" / "天然"×3 / "低性能" / "v1 可接受" / "重复 < 20 行" | style-N1–N6 / 二审-style-7/8 |
| N10 | Files Changed 表 SpellRound 重复行 + "三关统一改 record"行 | style-4/5 / codebase-F5 |
| N11 | 池 <5 隐藏入口阈值无依据 | design-D8 |
| N12 | 严重度（最近一次 attemptsUsed）是运行时派生，非存 MasteryEntry | design-D9 |
| N13 | `unknown` 档 UI 文案需说明"升级前历史无数据" | design-D10 |
| N14 | 5000-cap 与 mastery 的交互未说明 | impl-read-N2 |
| N15 | `docs/游戏需求文档.md` 未列入 Files Changed | impl-read-N3 |
| N16 | Option A "丢失混淆对"成本被高估（`report.confusions` 已可从 attempts 回溯） | 二审-N5 |
| N17 | `buildToneQuestion` 未导出，文档"同风格"措辞误导 | codebase-F5 |
| N18 | "step 7-10 可先用假数据"与 TDD 节奏矛盾 → 删或改"7-10 依赖 3-6 完成" | style-3 / impl-read |

---

## 撤销（二审推翻一审判断）

| 一审 finding | 二审判定 | 理由 |
|---|---|---|
| Z2：`mastery-distribution.ts` 为单函数建模块 = YAGNI | **撤销** | Non-Goals 明确"不改 report.ts 现有口径"，速度分布放 report.ts 违反该边界；60 行只读统计独立成模块合理 |
| Z5：12 步计划过度锁定 TDD 顺序 | **撤销** | "先全转红再逐模块转绿"是合法批处理 TDD 变体；至多偏好问题（但 B7 指出不可编译是独立问题） |

---

## 源码核实附录

| 断言 | 核实 |
|---|---|
| `hintUsed = npc.used \|\| wrong > 0 \|\| timedOut` | ✅ 三关组件坐实 |
| `NpcErrorType` 无 `medial` | ✅ `npc.ts:13` |
| `server/npc.js` ERROR_TYPES 无 `medial` | ✅ `npc.js:20` |
| `CONFUSABLE_INITIALS` 在 `adaptive.ts` 非 data/spell | ✅ `adaptive.ts:171` |
| `ToneRound` chosenTone 恒 1–4（涂鸦判定） | ⚠️ 修正：`TONE_BUTTON_ORDER` 含 0（轻声真实可选项） |
| `WordRound`/`SpellRound` `first.tone ?? 0` | ✅ 超时未选 → 0 |
| `buildToneQuestion` 未导出 | ✅ 模块内私有函数 |
| Home 局数 10/8/5/3 混合 | ✅ `Home.tsx` `count: mode===1?10:8`，daily 5，adventure 3 |
| `baseStats` 取 `slice(-20)` | ✅ `adaptive.ts` |
| `MAX_ATTEMPTS = 5000` | ✅ `progress.ts:36` |
| `saveProgress` catch 静默吞 quota | ✅ `progress.ts` 注释"隐私模式或存储已满时静默失败" |
| `spellErrorType` 现优先级 `initial→tone→final`（无 medial） | ✅ `spell.ts` |

---

## 修复优先级（建议）

1. **B1**（hintUsed 拆字段）→ 同时解决 B4 的过滤前提 + N12 + M12
2. **B3**（medial 契约 3 文件）→ 同时解决 M1 的 spell 选项
3. **B4 + B7**（attemptsUsed 公式 + TDD 可编译性）→ 重写步骤 1
4. **B2 + M5**（learned 判定粒度 + 同 key 顺序）→ 重写 Session 判定节
5. **B5**（session 口径）→ 改"任意 finish()"或按 ≥5 题过滤
6. **M1**（CONFUSABLE_INITIALS 抽叶子）→ 单独 commit
7. **M2**（存储配额）→ saveProgress 主动裁剪
8. **B6 + M9 + M10 + M11**（文档引用/注释/链接）→ 批量清理
9. 其余 Major/Nit → 按上表顺序批量修
