# 个人错项练习系统（Mastery & Weak-Spot Practice）
* **Author:** EGM Brainstorm
* **Date:** 2026-11-09

## Overview

目标用户：6–8 岁学拼音声调的孩子 + 查看进度的家长。
核心价值：把每道题"第几次才答对"（首答 / 第 2 次 / 第 3 次 / 全错）记下来，按**题型 × 错因**拆成可追踪的"错项"；孩子能从练习 Tab 主动进一轮"补弱项"专门练还没掌握的题；家长报告能看到 1/2/3/全错 的分布。
与现有 `report.ts` "易错项"（全量统计、大家都易错的）是**两套并存、目的不同**的系统：易错项 = 群体统计口径；错项 = 个人针对性口径。

## Analysis

7 路 Goldfish 压测后，以下是综合发现（去重后按严重度排序）：

### Blocker 级

1. **数据模型缺字段**（7/7 路命中）
   - 当前 `Attempt` 只有 `correctFirstTry: boolean`，无法区分"第 2 次对"和"第 3 次对"和"全错"。
   - 必须在结算时刻写入新字段（如 `attemptsUsed: 1|2|3|4`，4=全错/揭示），否则整套系统无数据可依。
   - 这是 **schema migration**：旧记录缺该字段，`loadProgress` 需兼容（缺失 → 视为"未知，不进错池"）。

2. **"游戏 session" 无定义**（6/7 路命中）
   - "最近 3 次游戏中都答对 → 已学会"里的"游戏 session"在当前数据模型中不存在。
   - `Progress` 只有 `ts`（Unix 时间戳）和 `lastDaily`（日期字符串），没有 session ID、没有 round ID、没有 app 打开/关闭边界。
   - 不定义清楚，自动转"已学会"规则不可实现、不可测试。

3. **"补弱项"与 `adaptive.ts` 30% 新题配额矛盾**（5/7 路命中）
   - `buildRound` 强制 30% 槽位给"从未见过的 base/word"。
   - "补弱项"轮次**只从错池选题**，所有项都是见过的 → 30% 新题配额结构性失效。
   - 两套规则不能同时生效。需要独立的选题路径，不能硬塞进 `buildRound`。

### Major 级

4. **词题 key 粒度不够**（3/7 路命中）
   - `WordRound` 一个词产生 N 条 `Attempt`（每个音节一条），`wordId` 级 key 丢弃了"哪个字的声调是弱点"。
   - 现有 `word_${id}_${i}` 已编码了更细粒度；应直接用它做 key。

5. **拼写题 `errorBlock` 缺 `medial` 值**（3/7 路命中）
   - `spellErrorType` 只返回 `initial | final | tone | whole`，没有 `medial` 分支。
   - `Attempt` 没有 `chosenMedial` 字段。三拼的介母错误无法单独追踪。
   - 需补 `chosenMedial?: string` + 拆 `spellErrorType` 的 medial 判定（TDD 先写失败测试）。

6. **存储配额风险**（3/7 路命中）
   - 5000 条 `Attempt`（~1.5 MB）+ 错项状态（~300–400 KB）+ 音频 manifest + SW cache → 在 iOS Safari 5 MB 限额下可能溢出。
   - `saveProgress` 的 catch 块静默吞掉 `quota exceeded`，数据丢失无感知。
   - 需设软上限（如错项最多 200 条活跃 + 100 条已学会）并加 `console.warn`。

7. **hint-assisted 答题污染错池**（2/7 路命中）
   - 孩子用了 NPC 提示后第 2 次答对 → 当前会被记为"非首答对" → 进错池 → 补弱项反复问已被告知答案的题。
   - 需明确规则：hint-assisted 的 correct 不进错池，或降权。

8. **空池 / 小池 UX 未定义**（3/7 路命中）
   - 新装用户错池为空 → "补弱项"按钮点什么？
   - 错池只有 1–2 条 → 10 题一轮会重复 3–5 遍，体验差。
   - 需设最小池阈值（如 <5 条活跃项 → 隐藏入口或合并进普通练习），空态给鼓励文案。

9. **`report.ts` 与 `mastery` 两套系统数据漂移**（4/7 路命中）
   - 家长报告同时显示 `report.ts` 的"易错项 top-5"（sliding window）和 `mastery` 的"4-bin 分布"，两者口径不同、可能矛盾。
   - 解法：`mastery` 作为 `attempts` 的派生索引；`report.ts` 和补弱项都读同一个索引，不做独立第二套扫描。

10. **`resetProgress()` 需同步清错项**（2/7 路命中）
    - 若错项状态存在 `tone-detective-v1` 同一 key 里，家长"重置"会一并擦除。
    - 若拆到独立 key，`resetProgress` 必须同时删两个 key。需加测试。

### Nit 级

11. **模块拆分**：`mastery.ts` 承担 6 项职责（schema / pool / session / learned / round / distribution），600 行预警线会立即触发。按 AGENTS.md §3，先拆再写：`mastery.ts`（pool + learned）、`mastery-round.ts`（选题）、`mastery-distribution.ts`（家长报告统计）。

12. **父报告分布无时间轴**：只有快照，无趋势。v1 可接受，但需在 UI 标注"截至当前"。

13. **多设备隔离不可见**：iPad 和手机各一套 localStorage，"已学会"状态不互通。v1 不建同步，但家长报告可加一行"数据仅限本设备"。

14. **超时 `chosenTone: 0`**：`ToneRound` 超时记 `light tone (0)`，不是 4 个真实声调之一。错池 key 不能出现 `base_0`。需过滤或映射。

## Goals vs. Non-Goals

* **In-Scope Goals:**
  - `Attempt` 新增 `attemptsUsed: 1|2|3|4` 字段（schema migration，旧数据兼容）
  - 新增 `chosenMedial?: string` 字段
  - 新建 `src/game/mastery.ts`（错项池 + 已学会判定 + 选题）
  - 练习 Tab 新增"补弱项"入口（主动、只从错池选题、跳过 30% 新题配额）
  - 家长报告新增 4-bin 分布（首答 / 2 次 / 3 次 / 全错）
  - 错项按题型 × 错因拆 key：
    - 声调题：`base + wrongTone`（wrongTone ∈ 1–4，过滤 0）
    - 词题：`wordId + partIndex`（复用现有 `word_${id}_${i}`）
    - 拼写题：`base + errorBlock`（errorBlock ∈ initial / final / medial / tone / whole）
  - "已学会"自动移出活跃池，历史保留可查
  - 全部本地 localStorage，不上报

* **Out-of-Scope Non-Goals:**
  - 跨设备同步
  - 服务端持久化 / 数据库
  - 群体统计（`report.ts` 现有"易错项"不动，只做消费端共享）
  - 数字人 / 语音识别
  - 免费练习之外的付费 / 积分 / 奖励系统

## Alternatives Weighed

| 方案 | 否决理由 |
|---|---|
| 在 `Attempt` 里加 `questionRoundId` + 独立 `RoundSummary` 数组 | 改动面太大，`RoundSummary` 本身是临时对象（App.tsx `finish()` 里生成即弃），持久化它等于引入第二个"事实源"，与 `attempts` 数组漂移。 |
| 用独立 localStorage key `tone-detective-mastery-v1` 存错项状态 | 回滚安全（删 key 即可），但与 `attempts` 脱钩后无法从历史回填、`resetProgress` 需双删。v1 先用同 key + 新 `Progress.mastery` 字段；若后续拆 key 只需移动字段，不影响 schema。 |
| 把"已学会"判定放在 `adaptive.ts` 的 `mastered` 逻辑里 | `mastered` 是 base 级（所有声调），错项是 `base+tone` 级，粒度不同。强行合并会让 `adaptive.ts` 承担超出其职责的逻辑。 |
| 让 `report.ts` 也消费 `mastery` 的错项数据 | `report.ts` 是只读汇总，`mastery` 是可写状态机。让 report 读 mastery 可以，但反向（mastery 读 report）会引入循环依赖。保持单向：`mastery` → `attempts`；`report` → `attempts`；两者不互相 import。 |
| 补弱项复用 `buildRound` 加 `restrictedPool` 参数 | 改动 `RoundConfig` 类型 → 所有现有调用者 + 213 行 `adaptive.test.ts` 都要审计。独立 `buildMasteryRound` 函数更干净，不碰现有 API。 |

## Key Decisions & Staging

### D1: 数据模型（Blocker 1 + 2 的解法）

- **`Attempt` 新增字段：**
  - `attemptsUsed: 1 | 2 | 3 | 4`（4 = 全错/揭示）
  - `chosenMedial?: string`（仅三拼拼写题有值）
- **旧数据兼容：** 缺失 `attemptsUsed` → 视为 1（首答对）或 4（全错）取决于 `correctFirstTry`；缺失 `chosenMedial` → 视为 undefined。
- **Session 定义（锁定）：** "游戏 session" = 一次 `buildRound` 调用产出的 10 题（即 App.tsx 里一次从"开始"到"结算"的完整流程）。用 `ts` 时间戳 + 30 分钟间隔推断 session 边界（同一 session 内 ts 差 < 30 min）。不存 session ID，派生计算。
- **"已学会"判定：** 同一错项 key 在最近 **3 个 session**（按 ts 排序）中 `attemptsUsed === 1`（首答对）→ 状态从 `active` 转 `learned`。历史保留。

### D2: 错项存储结构（Blocker 6 的解法）

- 存在 `Progress` 内新增字段 `mastery?: MasteryState`（同 key，不拆 key）。
- `MasteryState = Record<string, MasteryEntry>`，key 格式：
  - 声调题：`${base}_tone_${wrongTone}`
  - 词题：`word_${wordId}_${partIndex}`
  - 拼写题：`${base}_spell_${errorBlock}`
- `MasteryEntry = { state: 'active' | 'learned', consecutiveFirstTry: number, lastSeenTs: number }`
- **软上限：** 活跃项 ≤ 200 条（超出按 `lastSeenTs` 最老的淘汰），已学会项 ≤ 100 条。
- `resetProgress()` 同步清 `mastery` 字段。

### D3: 补弱项选题路径（Blocker 3 的解法）

- 新建 `buildMasteryRound(pool: string[], count: number, progress: Progress): Question[]`，放 `src/game/mastery.ts`。
- **不走 `buildRound`**，跳过 30% 新题配额。
- 选题策略：按 `severity`（全错 > 3 次 > 2 次）× `recency`（最近错优先）加权，每轮 10 题。
- 题型混合：声调 / 词 / 拼写 按错池内各题型的占比分配，不设死配额。
- 池 < 5 条活跃项 → 隐藏"补弱项"入口，练习 Tab 只显示普通练习。
- hint-assisted 的 correct **不进**错池（`hintUsed && attemptsUsed === 1` 直接忽略）。
- 超时 `chosenTone === 0` **不生成**错项 key（过滤）。

### D4: 家长报告（Major 7 + 9 的解法）

- 新增 4-bin 分布（首答 / 2 次 / 3 次 / 全错），基于 `attemptsUsed` 字段统计最近 500 条 `attempts`。
- 标注"截至当前，本设备数据"。
- 现有"易错项 top-5"不动，两块 UI 明确分开：
  - "易错项"（report.ts，群体统计口径）
  - "答题速度分布"（mastery，个人 4-bin）
- 不矛盾：前者是"哪些声调/声母/韵母最容易错"（类别），后者是"我这道题磨了几次"（速度）。

### D5: 模块拆分（Nit 11 的解法）

| 文件 | 职责 | 预估行数 |
|---|---|---|
| `src/game/mastery.ts` | MasteryState schema、pool CRUD、learned 判定、session 派生 | ~200 |
| `src/game/mastery-round.ts` | `buildMasteryRound` 选题逻辑 | ~120 |
| `src/game/mastery-distribution.ts` | 4-bin 分布 + 最近 500 条统计 | ~60 |
| `src/game/mastery.test.ts` | 全部 TDD 测试 | ~250 |

依赖方向：`mastery-round.ts` → `mastery.ts` → `progress.ts`（type only）。不 import `adaptive.ts`。

### D6: 词题 key 锁定（Major 4）

- key = `word_${wordId}_${partIndex}`（与现有 `syllableId` 格式一致）。
- 补弱项重练时**只重练那个 part 的声调题**，不重问整个词。

### D7: 拼写题 key 锁定（Major 5）

- 需先补 `Attempt.chosenMedial` + `spellErrorType` 的 medial 分支（TDD：先写 `spell.test.ts` 新用例）。
- key = `${base}_spell_${errorBlock}`，errorBlock ∈ `initial | final | medial | tone | whole`。
- 一次答题多块错时，取 `spellErrorType` 返回的**第一块**做 key（与 NPC 契约一致）。

## Open Questions（留给 egm-draft 解决）

1. "已学会"后 `adaptive.ts` 的 `baseWeight` 是否应同步降权？（避免 learned 项被普通轮次重新高频抽到 → 又错 → 再进池 → 死循环）
2. 补弱项轮次的 `Attempt` 记录是否也写进 `progress.attempts`？（写了会污染 5000 条 cap + `baseStats` 窗口；不写则"答题速度分布"统计不到补弱项轮次）
3. 多设备：v1 不建同步，但"本设备数据"标注是否够？还是需要更醒目的提示？
