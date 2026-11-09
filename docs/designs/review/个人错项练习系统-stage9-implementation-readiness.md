# Stage 9 报告：Implementation Readiness（Detailed Implementation Plan 段）

> Reviewers：egm-implementation-readiness + egm-codebase-details + egm-style（并行 subagent，作用域 = `## Detailed Implementation Plan` 起至文件尾 + 数据模型/过滤规则 prose）。

## implementation-readiness

- **B1** `spellErrorType` medial 优先级未定（`initial → ? → tone → final` 插入位置影响"多块错取第一块"的 key 结果），且 `npc.ts`/`server/npc.js` 未列入 Files Changed（400 on 'medial'）。
- **B2** 步骤 1 "先写全部失败测试"不可编译：测试 import 的 `mastery.ts` 等模块尚不存在。
- **B3** `hintUsed` 过滤规则是死系统陷阱（同 B1 一级，此处从"可执行性"角度记录：照文档写，实现后跑"补弱项"永远拿空池，开发者会以为是选题 bug 而非过滤 bug）。
- **B4** `attemptsUsed` 公式未按题型定义（涂鸦重复画同声不计错 / 词级 vs part 级 / 多块拼写"第几次对"）。
- **M1** 词题 key 生成聚合粒度缺口（同二审 M3）。
- **M2** 池补足 + key 语法 + 题型混合的歧义（"同 base 相邻声调补足"未定义"相邻"；题型混合"按池内占比"在池不足 10 条时无定义）。
- **M3** mastery 接线缺 `Play.tsx`/`adaptive.ts` 行 + `finish()` 中 `sessions += 1` 与 `appendAttempts` 的先后未定（影响 `lastErrorSession` 取值）。
- **M4** 无具体测试断言规格（步骤只写"转绿"，无输入/输出/断言）。
- **M5** `Question` union 的 import 路径与"三个新模块都不 import adaptive"的架构声明冲突（`mastery-round.ts` 返回 `Question[]`，该类型定义在 `adaptive.ts`）。

## codebase-details

- **F1（Blocker）** "session = 10 题"与代码矛盾：`Home.tsx` 局数 10/8/5/3 混合，`App.tsx finish()` 统一 +1 无分支。
- **F2（Major）** `CONFUSABLE_INITIALS` 位置写错（在 `adaptive.ts:171` 私有未导出，不在 data/spell.ts）。
- **F3（Major）** medial 契约缺 `npc.ts` + `server/npc.js` 两文件（`ERROR_TYPES` 白名单 4 值、`localHint` 无 medial 分支）。
- **F4（Major）** `chosenTone === 0` 过滤与声调关语义冲突：`TONE_BUTTON_ORDER` 含轻声 0 真实可选项，把"孩子听成轻声"的合法错因误杀。
- **F5（Nit）** Files Changed 表未显式写"`report.ts`：不改"（易误读为要加字段）；`buildToneQuestion` 未导出却被当作可复用引用；SpellRound 重复行。
- **已核实通过**（不构成 finding）：`correctFirstTry` 现状、`baseStats` base 级聚合、`freshQuota=ceil(count*0.3)`、`slice(-20)` 窗口、`MAX_ATTEMPTS=5000`、词题 `syllableId` 与 `hintUsed` 公式、`SpellSelection.medial` 存在但 Attempt 未记录、`mastered` base 级。

## style（DIP 段）

- **Major**：`CONFUSABLE_INITIALS`"import 自 data/spell.ts"条件式 DROP；改具体方案（抽叶子 + Files Changed 补 adaptive.ts 行）；medial 影响面补 `npc.ts`/`server/npc.js` 两行 + `server/npc.test.js` 回归；步骤 7-10 的"假数据"段与 AGENTS §5 冲突 → DROP 或改"7-10 依赖 3-6，UI 走真实函数"。
- **Nit**：ToneRound 行"词级试错次数"是 WordRound 概念复制残留；SpellRound 重复行删；`spellErrorType` 插入位置需定优先级 + 多块同错用例；"重复 < 20 行"/"预计 0 行或 <10 行"规划数字 → 标"估算"；"对 baseStats 影响可接受" → 删"可接受"，改机制陈述 + 回归断言；"确定性、可测试" → DROP；"天然"（四声选项含当初选错的那个）→ 需补"遍历 402 base 断言选项池覆盖"测试；"应全绿"×9 → 合并为通用指令"每步结束跑 npm test，全绿方可下一步"。
