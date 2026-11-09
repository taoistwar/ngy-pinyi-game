# Stage 7 报告：Critic Review — design + structural + style（行 1–195）

> Reviewer：egm-design / egm-structural / egm-style（并行 subagent）。Blocker 级发现已由主 agent 对照源码核实（核实结论附后）。

## egm-design（Hostile Design Critic）

### D1. Blocker【已核实坐实】— `hintUsed` 过滤规则让错池恒空
三关组件统一 `hintUsed: npc.used || wrong > 0 || timedOut`（ToneRound.tsx:78 / WordRound.tsx:80 / SpellRound.tsx:95，已核实）。凡答错过一次（attemptsUsed≥2）的 attempt `hintUsed` 恒为 true → 文档过滤规则 `hintUsed === true → 不进错池` 会把**所有**应入池记录过滤掉。
**修法**：Attempt 拆 `npcUsed` / `timedOut` 两个独立字段；过滤改为 `npcUsed || timedOut` → 不进错池；`hintUsed` 保留（兼容现有 report.ts 统计）。

### D2. Blocker —「已学会」判定规则 2 粒度错误
"base B 出现首答对 → B 名下**所有** active 错项都推进 session credit"——本局只问到 `B_1` 且首答对，不应给 `B_3` 记 credit。
**修法**：改为"本局**实际出到错项 K** 且该题 attemptsUsed===1 → 推 K 的 firstTrySessions；没出到 K 不变（不推进不断裂）"。

### D3. Major — `medial` 契约链缺 3 个文件改动（部分已核实）
`NpcErrorType`（npc.ts:13）= `'tone'|'initial'|'final'|'whole'`，`localHint` 无 medial 分支；`server/npc.js` 入参校验基于同一 union。加 `'medial'` 需同时改 `spell.ts` + `npc.ts` + `server/npc.js`，文档 Files Changed 只列了 `spell.ts`。

### D4. Major — `CONFUSABLE_INITIALS` 来源矛盾（同 Z1 / I1 / C4）
"import 自 data/spell.ts"与事实（在 adaptive.ts）不符。

### D5. Major — "声调题超时 chosenTone===0"与代码不符
ToneRound 的 chosenTone 来自涂鸦判定恒 1–4；`chosenTone===0` 只可能来自 WordRound 手动选轻声 / SpellRound `first.tone ?? 0` 超时未选。
**修法**：改为"`chosenTone===0`（选了轻声或超时未选）→ 不出错项 key"。

### D6. Major — `loadProgress` 归一化缺失
新字段 `sessions` / `mastery` 无对应读取路径。需仿 `readCount` 新增 `readSessions`（仿 readCount）与 `readMastery`（校验 state 枚举、firstTrySessions 升序数组、number 字段；损坏 entry 丢弃不崩）。

### D7. Major — 同 key 同 session 多出的执行顺序未定义
补足场景下同一 key 一轮出两次（先错后对）时，规则 1（错→重置）与规则 2（首答对→推进）谁先谁后未定。
**修法**：按 key 汇总——"本局该 key 任一出题答错 → 重置 firstTrySessions；全部首答对 → 推进"。

### D8–D10. Nit
- 池 <5 隐藏入口的阈值 5 无依据（或与"全量+补足"策略冗余，可改 3–4 条走补足）。
- 严重度（最近一次 attemptsUsed 档位）是运行时从 attempts 派生、不是存在 MasteryEntry 里——文档应写明，避免实现者误存。
- `unknown` 档 UI 文案需说明"升级前历史记录无答题次数数据"，避免家长误读为"全错 500 题"。

## egm-structural（Layout Validator）

### S1. Major — 杜撰的 "Goldfish Finding N/N(b)" 编号
L113 引用 "Goldfish UX Finding 4 的 4(b)"、L146 提 "Finding 8"——concepts_brief.md 里并不存在全局 "Finding 1..N" 或 (b) 子编号；且 "Finding 4" 指向 session 逻辑，而 brief Major #4 是"词题 key 粒度"，指向错位。
**修法**：改用真实定位符（如 `concepts_brief.md §Analysis/Major#8`）并加相对链接 `../../concepts_brief.md`。

### S2. Major — 进程状态写进 H3 标题
`### 错项 key（对 brief 的一处修订，需要你确认）`——"需要你确认"是流程遗留，不属于稳定标题。
**修法**：标题改中性（如"错项 key（目标声调维度）"），确认说明移到正文首行。

### S3. Major — 规范性引用无链接
AGENTS.md §1.2/§2、brief D1 均为裸文字。`docs/designs/` 相对路径应为 `../../AGENTS.md`、`../../concepts_brief.md`。

### S4. Nit — 术语与 schema 不一致
"streak 清零"（L117）是 brief 的 `consecutiveFirstTry` 旧术语；schema 已定为 `firstTrySessions`，应写"`firstTrySessions` 清零"。（同 style N6）

### S5. Nit — Open Questions 闭合不对称
OQ1/OQ2 正文显式回答，OQ3（多设备标注）只在 Non-Goals + 家长报告处隐含覆盖，缺一行显式闭合。

**合规项**：H1→H2→H3 无跳级；必备章节齐备；metadata 规范；错项 key 表格合法；5 个 text 代码块全闭合；7 个 Alternatives 均含 option/mechanism/Rejected/Trade-off 四要素。

## egm-style（Copy Editor）

### M1. Major【CALIBRATE】— "对 baseStats 20 题窗口的影响可接受"
未论证断言（同 C5）。改法：陈述机制事实 + 指认决定者："补弱局 attempts 进主池后 baseStats 窗口会混入补弱数据；若判定干扰 adaptive，改用 source 标签过滤；本稿按进入主池处理，实现时验证"。

### M2. Major【CALIBRATE】— "确定性、可测试"无证据
"可测试"当既成事实（mastery 测试尚不存在）。改法：加边界说明（sessionKey 在 finish 才 +1，开局异常退出不漂移）；"可测试"改为"判定为纯函数，计划补单测（AGENTS.md §4）"。

### M3. Major【RELOCATE】— Overview 的"错得多、错得近"口语引号冒充算法名
改法：Overview 处改"按严重度 × 近期度加权（定义见『补弱项轮次』）"。

### N1–N6. Nit（批量清理）
- N1 Option B "体验差且低效" → 删主观叠词，留"低效"或"重复已掌握音节"。
- N2 Option C "毫无加权意义" → "对加权无贡献"。
- N3 "天然"×3 → 换可陈述事实（"localStorage 按设备隔离"、"同 key 可被 resetProgress 一次清掉"）。
- N4 "低性能"词性错位 → "额外两次 JSON.parse（KB 级，代价可忽略）"。
- N5 "v1 可接受" → "v1 锁定一局 = 10 题；改局长须同步修订 3-session 判定"。
- N6 "streak 清零" → "`firstTrySessions` 清零"（同 S4）。

**KEEP（无需改）**：Option G 的 mastered 对比、Option A 的"无法反推"论证、错项 key 表、The Problem 的"第 2 次对与 3 次全错数据等价"定义。

## 主 agent 源码核实摘要

| 评审断言 | 核实 |
|---|---|
| D1 hintUsed 使错池恒空 | **坐实**（三关组件源码） |
| D3 NpcErrorType 缺 medial | **坐实**（npc.ts:13） |
| D5 chosenTone===0 表述 | 修正坐实（ToneRound 恒 1–4；Word/Spell 可为 0） |
| 其余 | 以文档 + 代码对照成立 |
