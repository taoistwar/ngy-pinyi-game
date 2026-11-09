# Stage 6 报告：Comprehension Test（个人错项练习系统.md，行 1–195）

> Reviewer：egm-comprehension（subagent）。朴素读者视角：无项目先验知识，只读文档本身 + GoldfishContext。

## 复述（Paraphrase）

**这份文档要做什么**：新增"个人错项（mastery）"子系统。现状每题最多 3 次试错只记 `correctFirstTry`，无法区分第 2 次对 / 第 3 次对 / 全错。新系统结算时写 `attemptsUsed`（1–4），按题型×错因生成错项 key（`ba_tone_2` = ba 的第二声不熟）；练习 Tab 加"补弱项"入口（10 题只练未掌握错项，严重度×近期度加权，不受 30% 新题配额约束）；某错项连续 3 个 session 首答对自动转"已学会"；家长报告加 4 档速度分布（最近 500 条）。全部 localStorage 本地，不上报不跨设备。

**按文档描述，现有系统如何工作**：孩子每题最多 3 次，最后揭示。`adaptive.ts` 只能知道"哪个 base 错得多"，不能追踪"把二声认成四声"这种具体错因；无"掌握"信号；家长报告只有正确率与类别易错项，没有"磨了几次"的分布。数据在 `tone-detective-v1`。

复述与文档意图一致（无 paraphrase 级 Blocker）。

## Findings

### C1. Blocker —「NPC 契约」「见下」悬空指针
拼写题 key 行写"取 spellErrorType 第一块（与 NPC 契约一致，见下）"，但全文没有任何章节定义"NPC 契约"，"见下"无指向。且现有 `spellErrorType` 无 medial 分支，文档新引入 `errorBlock='medial'`，与 `NpcErrorType` 的对齐方式未说明。（与 design critic 发现 3 / zoom-out Z4 同源，此处以"读者无法解析"角度记录。）

### C2. Major — "brief"外部引用泄漏进设计文档
错项 key 表上方写"错项 key（**对 brief 的一处修订，需要你确认**）"。"brief"无文件名/路径；"需要你确认"是 EGM 流程遗留注释，不属于定稿设计文档；"你"指谁未说明。

### C3. Major — "30% 新题配额"从未定义
多处写"不受/不碰 30% 新题配额约束"，但从未给出一句话定义（`buildRound` 的 `sampleBases` 给从未见过的 base/word 预留 `ceil(count*0.3)` 槽位）。

### C4. Major — `CONFUSABLE_INITIALS` 未定义且来源矛盾（同 Z1/I1）
文档说"import 自 data/spell.ts"，但实际在 adaptive.ts；读者不知道其数据结构。

### C5. Major — "baseStats 20 题窗口"未解释
"对 baseStats 20 题窗口的影响可接受"——baseStats 是 adaptive.ts 内部函数、窗口=最近 20 条 attempt、"可接受"无依据，均未说明。

### C6. Major — 词题"词级 attemptsUsed"机制未定义
"词级试错次数写在该词每个 part 的 attempt 上"——词题 3 次试错是整词级还是 part 级？"第 2 次整词答对"在 part 级 attempt 上写 2 还是 1？读者无法判断取值。

### C7. Major — "练习 Tab"现有内容未说明
补弱项卡片与现有卡片的相对位置、是新增还是嵌入，未说明。

### C8. Major — hint/超时/揭示的过滤路径不清
"揭示（attemptsUsed=4）"是否进错池未明：Goals 只排除了 hint-assisted 与超时，揭示的去留缺失。（**注**：经主 agent 源码核实，`hintUsed` 实际 = `npc.used || wrong > 0 || timedOut`，揭示时 `wrong===3` 故 `hintUsed` 恒为 true——按文档现规则揭示被过滤掉，错池恒空。此项升级为 design Blocker 1，见 critic 报告。）

### C9–C11. Nit — 未定义术语
- "调调"（游戏吉祥物/NPC）未给一句话说明。
- "三拼"未定义（声母+介母+韵母，如 jia）。
- "base"未定义（不含声调的拼音核心，如 ba = b+a）。
- 另："213 行 adaptive.test.ts"数字无解释力，建议改"全量回归"。
