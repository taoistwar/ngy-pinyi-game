# Goldfish Annotated Review Report — 个人错项练习系统

**Target:** `docs/designs/个人错项练习系统.md` (full file)
**Findings source:** `docs/designs/review/个人错项练习系统-consolidated.md`
**Status:** resolved（2026-11-09，auto accept + B4① + B5①）
**Date:** 2026-11-09

> 分类规则：每条 finding 只归一类。CONTEST=批评错（给可核对证据）；ESCALATE=批评可能对但证据在 reviewer 文件外，交用户；PROPOSE FIX=批评成立，给精确文本替换；DECLINE=Nit 无实际修复价值。
> 39 条中：PROPOSE FIX 28、ESCALATE 2、DECLINE 6、CONTEST 1（Z2 已由二审撤销，不计入待办）。

---

## 🔴 Blocker

### B1 [`design/impl-read/zoom-out-二审`] - Blocker
- **Affected Scope:** 过滤规则、数据模型、Files Changed、三关组件 record
- **Discrepancy:** `hintUsed === npc.used || wrong > 0 || timedOut`，凡答错过一次即 true；文档过滤规则 `hintUsed → 不进错池` 使错池恒空。
- **AI Suggestion:** PROPOSE FIX
- **Justification:** 源码三关坐实，无法 contest。必须拆字段。
- **Proposed Edit:**
  1. 数据模型 `Attempt` 增加 `npcUsed?: boolean`、`timedOut?: boolean`（`hintUsed` 保留，= `npcUsed || timedOut || 错答过`，兼容 report.ts）。
  2. 过滤规则改为：`npcUsed || timedOut === true → 不进错池`；"答错过"（attemptsUsed≥2 且未用提示未超时）保留为进错池信号。
  3. 三关组件 record：`npcUsed: npc.used`、`timedOut: timedOut`、`hintUsed: npc.used || wrong > 0 || timedOut`（维持现值不变）。
  4. Files Changed 表 progress.ts 行补 `npcUsed`/`timedOut`。

### B2 [`design`] - Blocker
- **Affected Scope:** Session 判定规则 2
- **Discrepancy:** "base B 出现首答对 → B 名下所有 active 错项推进" 粒度错误。
- **AI Suggestion:** PROPOSE FIX
- **Proposed Edit:** 规则 2 改为："本局**实际出到错项 K 的题**且该题 attemptsUsed===1 → 将本局 sessionKey 推入 K 的 `firstTrySessions`；本局未出到 K，K 不变（不推进、不断裂）。"

### B3 [`design/codebase/zoom-out-二审`] - Blocker
- **Affected Scope:** spell.ts、npc.ts、server/npc.js、Files Changed
- **Discrepancy:** `NpcErrorType` 与 `server ERROR_TYPES` 均无 `medial`；Files Changed 只列 spell.ts。
- **AI Suggestion:** PROPOSE FIX
- **Proposed Edit:**
  1. `spell.ts`：`spellErrorType` 三拼且介母错时返回 `'medial'`，并明确插入优先级（建议 `initial → medial → tone → final`，多块同错按此取第一块）。
  2. `npc.ts`：`NpcErrorType` union 加 `'medial'`；`localHint` 加介母提示分支。
  3. `server/npc.js`：`ERROR_TYPES` 加 `'medial'`。
  4. 删"（与 NPC 契约一致，见下）"悬空指针（同 B6）。
  5. Files Changed 表补 `npc.ts`、`server/npc.js` 两行 + `server/npc.test.js` 回归 + `spell.test.ts` 多块同错锁定优先级用例。

### B4 [`impl-read/comprehension`] - Blocker
- **Affected Scope:** 关键交互流程"每题结算 attemptsUsed"、错项 key 词题行
- **Discrepancy:** attemptsUsed 公式未按题型定义（涂鸦重复画同声不计错 / 词级 vs part 级 / 多块拼写"第几次对"）。
- **AI Suggestion:** ESCALATE
- **Justification:** 这是产品/交互设计决策，不是文档笔误。需要作者定夺每题型"试错次数"的计数口径。给出 2 个可选项交用户：
  - **选项 ①（推荐）**：`attemptsUsed` = 确认/判定按钮按到"首次答对"的次数（对：1–3；三次仍错揭示：4）。涂鸦重复画同一声不额外计数（与现有 `wrong` 计"不同错误选择"的口径一致）；词题取**整词确认**次数写每个 part；拼写题取**确认按钮**次数。
  - **选项 ②**：part 级各自计数（词题每个 part 独立 1–4），错项 key 判定用"该 part 是否首答对"而非词级。
  用户选定后我落文档并给"题型 × attemptsUsed 取值 + 错项 key 判据"三行表。

### B5 [`codebase`] - Blocker
- **Affected Scope:** Session 定义、Option E trade-off
- **Discrepancy:** "session = 10 题"与现网局数 3/5/8/10 混合不符（Home 词/拼写 8、daily 5、adventure 3；finish() 统一 +1 无分支）。
- **AI Suggestion:** ESCALATE
- **Justification:** "是否把 3 题冒险局算作一个掌握退出 session"是产品口径，需作者定夺。给 2 选项：
  - **选项 ①（推荐）**：session = 任意一次 `finish()`（含 3/5/8/10 题）。"3 session"= 最近 3 次任意局。简单、与现有 `sessions` 计数器一致；代价是小局也计入。
  - **选项 ②**：仅 `results.length ≥ 5` 的局计入 `sessions`（3 题冒险局不算掌握 session）。更精准但计数器要加过滤。
  用户选定后落文档并同步改 Option E trade-off 表述。

### B6 [`comprehension`] - Blocker
- **Affected Scope:** 拼写题 key 行
- **Discrepancy:** "（与 NPC 契约一致，见下）"全文无 NPC 契约章节。
- **AI Suggestion:** PROPOSE FIX
- **Proposed Edit:** 删"见下"，就地写："`spellErrorType` 返回第一块错（优先级 `initial → medial → tone → final`，与 `npc.ts` 的 `NpcErrorType` union 对齐；`medial` 需按 B3 扩展 union 与 `server` 白名单）。"

### B7 [`impl-read`] - Blocker
- **Affected Scope:** 步骤 1
- **Discrepancy:** "先写全部失败测试"不可编译（测试 import 的 mastery 模块尚不存在）。
- **AI Suggestion:** PROPOSE FIX
- **Proposed Edit:** 步骤 1 改为"逐模块 TDD：先定义类型 + 桩函数（`mastery.ts`/`mastery-round.ts`/`mastery-distribution.ts` 各导出类型与空实现），再写该模块失败测试 import 桩 → 跑红 → 实现该模块 → 转绿，再进行下一模块。" 删"步骤 7-10 可先用假数据"段（与 AGENTS §5 service 边界 fake 冲突），改"7-10 依赖 3-6 完成，UI 走真实函数，不引入 fake"。

---

## 🟡 Major

### M1 [`zoom-out/inventive/comprehension/design/二审/codebase`（6 路）`] - Major
- **Discrepancy:** `CONFUSABLE_INITIALS`/`hardInitialOptions` 在 `adaptive.ts`（私有未导出），不在 data/spell.ts；文档"import 自 data/spell.ts"悬空。
- **AI Suggestion:** PROPOSE FIX
- **Proposed Edit:** 新增叶子 `src/game/question-options.ts`（含 `CONFUSABLE_INITIALS`、`hardInitialOptions`、`pickOptions`、四声/拼写选项构造，只依赖 `data`/`tone`），`adaptive.ts` 与 `mastery-round.ts` 共同 import；按 §3/§9 纯拆分单独 commit。Files Changed 表补 `adaptive.ts`（modified：删常量改 import）+ 新叶子。删"import 自 data/spell.ts"条件句。

### M2 [`inventive/二审`] - Major
- **Discrepancy:** 存储配额"可接受"未核验合计预算，`saveProgress` catch 静默吞 quota。
- **AI Suggestion:** PROPOSE FIX
- **Proposed Edit:** 数据模型节加"配额降级"小节：`saveProgress` 捕获 QuotaExceeded → 按最旧 attempts 优先丢弃、保留 mastery/sessions/equipped 主动裁剪回写 + `console.warn`；测试 mock `setItem` 抛 `QuotaExceededError`。Files Changed 补 `progress.ts`（modified：saveProgress 裁剪）。

### M3 [`二审`] - Major
- **Discrepancy:** 词级 attemptsUsed 写到全部 part → 按"每 part attemptsUsed≥2 出 key"会拉入首答已对的 part。
- **AI Suggestion:** PROPOSE FIX
- **Proposed Edit:** 词题错项 key 判据 = 该 part 自身 `correctFirstTry === false`；词级 attemptsUsed 仅作严重度权重。`mastery.test.ts` 补"只有首答错 part 才出 key"用例。（与 B4 选项 ② 联动，B4 定夺后对齐）

### M4 [`design`] - Major
- **Discrepancy:** `loadProgress` 缺 `sessions`/`mastery` 归一化。
- **AI Suggestion:** PROPOSE FIX
- **Proposed Edit:** 数据模型节加：`readSessions`（仿 readCount）+ `readMastery`（校验 state∈{active,learned}、firstTrySessions 升序 number 数组、lastErrorSession/updatedAt number；损坏 entry 丢弃不崩）。

### M5 [`design`] - Major
- **Discrepancy:** 同 key 同 session 多出的执行顺序未定义。
- **AI Suggestion:** PROPOSE FIX
- **Proposed Edit:** Session 节补："同一 key 同一局多次出题：任一次答错 → 该 key `firstTrySessions` 重置；全部首答对 → 推进。按 key 汇总，不按题序。"

### M6 [`comprehension`] - Major
- **Discrepancy:** "30% 新题配额"未定义。
- **AI Suggestion:** PROPOSE FIX
- **Proposed Edit:** Goals #3 / 补弱项节各加一句定义："普通轮 `buildRound` 的 `sampleBases`/`sampleWords` 预留 `ceil(count × 0.3)` 槽位给从未见过的 base/word（`freshQuota`）。"

### M7 [`comprehension/style`] - Major
- **Discrepancy:** "baseStats 20 题窗口"未解释 + "可接受"未论证。
- **AI Suggestion:** PROPOSE FIX
- **Proposed Edit:** 加"`baseStats` 取该 base 最近 20 条 attempt 算 errorRate/mastered"；"影响可接受"→ 改机制陈述："补弱局 attempts 进主池后该 base 20 题窗口推进 10 条；若判定干扰 adaptive，改用 `source` 标签过滤。本稿按进入主池处理，实现时补 baseStats 窗口回归断言。"

### M8 [`comprehension`] - Major
- **Discrepancy:** "练习 Tab"现有内容未说明。
- **AI Suggestion:** PROPOSE FIX
- **Proposed Edit:** 叙事包装节加："练习 Tab 现有：覆盖示例 + 范围/节奏 + 三种任务卡（声调/词/拼写）+ 调调说明；补弱项卡（调调的挑战）插在三种任务卡之后，池 ≥5 才渲染。"

### M9 [`comprehension/structural`] - Major
- **Discrepancy:** "对 brief 的一处修订，需要你确认" 流程注释泄漏进 H3 标题。
- **AI Suggestion:** PROPOSE FIX
- **Proposed Edit:** H3 标题改"### 错项 key（目标声调维度）"；正文首行加"修订自 `concepts_brief.md` D2，见 Alternatives Option A"。

### M10 [`structural`] - Major
- **Discrepancy:** 杜撰 "Goldfish Finding N/N(b)" 编号。
- **AI Suggestion:** PROPOSE FIX
- **Proposed Edit:** L113 "Goldfish UX Finding 4 的 4(b) 解释" → "`concepts_brief.md` §Analysis/Major（session 定义）"，加相对链接 `../../concepts_brief.md`；L146 "Finding 8" → `concepts_brief.md §Analysis/Major#8`。

### M11 [`structural`] - Major
- **Discrepancy:** 规范性引用（AGENTS §1.2/§2、brief D1）无链接。
- **AI Suggestion:** PROPOSE FIX
- **Proposed Edit:** 裸文字 → `../../AGENTS.md` §1.2/§2、`../../concepts_brief.md` D1。

### M12 [`design/codebase/二审`] - Major
- **Discrepancy:** "声调题超时 chosenTone=0"与代码不符；`TONE_BUTTON_ORDER` 含轻声 0 真实可选项，合法错因被误杀。
- **AI Suggestion:** PROPOSE FIX
- **Proposed Edit:** 过滤规则改为："`chosenTone === 0`（孩子选了轻声，非有效目标声调）→ 声调题不出 key。超时由独立 `timedOut` 字段过滤（B1），不按 chosenTone===0 兜底。"

### M13 [`impl-read`] - Major
- **Discrepancy:** Files Changed 缺 `Play.tsx`；`finish()` 中 `sessions += 1` 与 `appendAttempts` 先后未定（影响 lastErrorSession）。
- **AI Suggestion:** PROPOSE FIX
- **Proposed Edit:** Files Changed 补 `src/screens/play/Play.tsx`（补弱项局分发）；关键交互流程锁定顺序：`sessions += 1` → `registerRoundSettlements(attempts, mastery, sessionKey)` → `appendAttempts` → `saveProgress`。`Question` union 的 import 冲突（impl-read M5）：`mastery-round.ts` 只 import `data`/`tone` 的类型，不 import adaptive；`Question`/`ToneQuestion` 等 union 定义迁到 `question-options.ts`（M1 的叶子）供双方复用。

### M14 [`impl-read`] - Major
- **Discrepancy:** 无具体测试断言规格。
- **AI Suggestion:** PROPOSE FIX
- **Proposed Edit:** 步骤 1 每个新测试文件补 3 条关键断言示例（如 `registerRoundSettlements`：给定 attempts + sessionKey → 返回 mastery.active = 哪些 key；`buildMasteryRound`：给定 pool(≥5) + count=10 → 返回 Question 长度=10 且 target 全在 pool 反推集合内；`speedDistribution`：给定含 attemptsUsed 的 500 条 → 各档计数之和=500）。

---

## 🟢 Nit（按主题成组，DECLINE 组记一条、PROPOSE 组给统一替换）

- **风格组（PROPOSE FIX，批量）**：`"可接受"`(M7 已含)、`"确定性、可测试"`→DROP、`"错得多、错得近"`→`"严重度 × 近期度（定义见补弱项轮次节）"`、`"体验差且低效"`→`"低效"`、`"毫无加权意义"`→`"对加权无贡献"`、`"天然"×3`→改事实陈述、`"低性能"`→"额外两次 JSON.parse（KB 级，可忽略）"、`"v1 可接受"`→`"v1 锁定一局=10 题；改局长须同步修订 3-session 判定"`、`"重复 < 20 行"`/`"预计 0 行或 <10 行"`→标"估算，实现时确认"。
- **术语组（PROPOSE FIX）**：`"streak 清零"`→`"firstTrySessions 清零"`（与 schema 一致，同 S4/style N6）。
- **未定义术语组（PROPOSE FIX）**：首段加一句话定义 `base`（不含声调的拼音核心，如 ba）、`三拼`（声母+介母+韵母，如 jia）、`调调`（游戏吉祥物/侦探角色）。
- **DECIALINE 组（记录不改，Nit 无实际价值）**：
  - N1 近期度三档衰减 → 已被 B4/二审建议的"lastErrorSession 近度"替代，改 B5 时一并处理，不单列。
  - N2 `firstTrySessions` 简化为 `streak` → 与 B2 的"按 key 实际出到"规则耦合，B2 落地后评估；先不简化。
  - N4 "213 行 adaptive.test.ts" → 数字无伤，保留（Option F 引用，可核对）。
  - N11 池 <5 阈值无依据 → 产品可调参数，保留 5，实现时再调。
  - N14 5000-cap 与 mastery 交互 → 已被 M2 配额降级覆盖。
  - N16 Option A 混淆对成本 → 属 Alternatives 措辞，二审 N5 已说明可回溯，不改正文。
- **CONTEST 1（Z2，已由二审撤销，不计入待办）**：mastery-distribution.ts 独立模块非 YAGNI（Non-Goals 不改 report.ts 口径），保留。

---

## ESCALATE 汇总（需用户拍板，非文档笔误）

- **B4**：attemptsUsed 计数口径（选项 ① 确认按钮次数 / ② part 级各自计数）。
- **B5**：session 语义（选项 ① 任意 finish / ② ≥5 题局才计）。

> 建议：B4 选 ①（简单、与现有 wrong 口径一致，词题用整词确认数）；B5 选 ①（与现有 sessions 计数器一致，小局也计入）。选定后我落文档。
