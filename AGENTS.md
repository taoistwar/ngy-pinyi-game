# AGENTS.md

本文件是《声调侦探》仓库的强制协作规则，适用于所有接手的 AI 助手与开发者。

## 开工顺序

1. 先读 [CURRENT_STATE.md](CURRENT_STATE.md)，了解当前状态、已验证项、已知差距和下一步。
2. 再读本文件。
3. 按任务需要读 [README.md](README.md)、[docs/游戏需求文档.md](docs/游戏需求文档.md)、[docs/部署文档.md](docs/部署文档.md)。

冲突优先级：**安全与儿童隐私 > 内容正确性 > 本文件 > 个人编码偏好**。

---

## 0. 任务收尾：必须更新 CURRENT_STATE.md

**每个任务完成后，开发 AI 必须更新 [CURRENT_STATE.md](CURRENT_STATE.md)。**

这是给下一次进场的 AI 看的：下次启动新任务，新的 AI 一进来读 CURRENT_STATE 就能续上，不用再口头解释一遍。

更新要求：

- 更新顶部日期。
- 修改“一句话状态”，保持为当前真实状态，不写流水账。
- 更新“已验证 / 尚未验证”，明确哪些是实际跑过的，哪些只是推断。
- 如果发现新的需求差距、坑或约束，写入对应章节。
- 更新“下一步建议”，让下一位接手者知道先做什么。
- 功能行为变化时，同步更新 README、需求文档、部署文档中不一致的描述。

任务没有验证完，不得在 CURRENT_STATE 里写成已完成。

---

## 1. 分层：不允许越层调用

### 1.1 当前项目分层

```text
src/screens/*        页面与交互
src/components/*     可复用展示组件
src/game/*           领域逻辑 / 客户端服务
src/data/*           静态音节与词语数据
src/App.tsx          页面状态机与流程编排
server/index.js      进程入口（端口、监听）
server/app.js        Express 应用工厂（路由、静态文件、限流、SPA 回退）
server/npc.js        NPC 服务（校验、缓存、模型调用、兜底）
```

存储与外部能力的唯一入口：

| 能力 | 唯一入口 | 禁止直接调用 |
| --- | --- | --- |
| localStorage | `src/game/progress.ts` | 任何 screen/component 直接读写 localStorage |
| NPC 请求 | `src/game/npc.ts` | 任何 screen/component 直接 `fetch('/api/npc')` |
| 音频播放 | `src/game/audio.ts` | 任何 screen/component 直接 `new Audio` / `speechSynthesis` |
| Service Worker 注册 | `src/game/offline.ts` | 任何 screen/component 直接 `navigator.serviceWorker.register` |
| 标调与声调文案 | `src/game/tone.ts` | 手写声调符号或复制标调规则 |

页面只负责展示和收集交互，然后把结果交给 `src/game/*` 处理。

### 1.2 引入数据库后的强制分层

当前项目还没有数据库。一旦引入任何服务端持久化，必须按以下方向调用：

```text
route / controller
        ↓ 只能调用
service
        ↓ 只能调用
dao
        ↓ 只能调用
model（数据结构 / ORM 实体）
        ↓
database
```

规则：

- **route/controller 不写 SQL，不直接 import dao**，只做参数解析、调用 service、返回响应；请求/响应类型可以从 model 或 DTO 引入，但不得直接用 model 做持久化操作。
- **service 是唯一业务入口**，负责校验、业务规则、事务编排；事务只能放在 service。
- **dao 只负责持久化读写**，不写业务判断，不调用 service，不向上返回 HTTP 概念。
- **model 只定义数据结构和映射**，不做 I/O，不写查询。
- **SQL 只能出现在 dao**，不得散落在 route、service、脚本或前端。
- **跨模块取数据必须走对方 service**，不得直接 import 其他模块的 dao。
- 典型越层调用一律拒绝：
  - route → dao
  - route → 其他模块 service 内部的 dao
  - service → 其他模块 dao
  - dao → service
  - screen → 数据库/持久化实现
- 目前没有数据库时，不要提前创建空的 `model/dao/service` 目录；真正引入时再建，并按上述方向组织。
- 测试分层：dao 做集成测试；service 单测时 mock dao；route 只测参数与响应，不在 route 测试里连真实数据库。

### 1.3 客户端也要分层

- screen 不得直接调用存储、网络、音频、标调实现，必须通过 `src/game/*` 的公开函数。
- 新增一个外部能力时，先定义 service 函数，再接 UI；不要把实现塞进组件事件里。
- 页面之间不互相 import；页面切换由 `App.tsx` 负责。

---

## 2. 模块依赖必须单向，禁止循环依赖

“禁止模块互相调用”指的是**禁止形成循环依赖链**，不是禁止一切正常调用。依赖必须单向。

当前允许的主干方向：

```text
App.tsx
  → screens/*
      → components/*
      → game/*
          → data/*
server/index.js
  → server/app.js
      → server/npc.js
```

补充约束：

- `src/game/tone.ts` 必须保持为**无依赖的纯工具叶子模块**；它不能被 `data/game/screens` 反向 import。
- `src/game/gear.ts` / `streak.ts` / `case-stories.ts` / `trace.ts` 同样是叶子纯模块：不 import `progress`、`screens`、`components`。允许的方向只有 `progress.ts → gear.ts / streak.ts`、`screens → case-stories.ts / gear.ts / streak.ts`；`Mascot` 只接收 look 字符串，不 import `gear.ts`。
- `src/data/*` 可以依赖 `src/game/tone.ts` 和 `src/data/` 内部更低层的数据模块（必须单向、不得成环），不得依赖 `adaptive`、`progress`、`audio`、`npc`、`screens`。
- `src/game/*` 不得 import `screens/*` 或 `components/*`。
- `src/components/*` 不得 import `screens/*`。
- `server/npc.js` 不得 import `server/app.js` 或 `server/index.js`；`server/app.js` 不得 import `server/index.js`。
- 禁止任何 `A → B → C → ... → A` 的链，即使构建工具没有报警也不允许。
- 不要用动态 `import()` 绕过静态依赖检查，也不要用 barrel 文件（多层 `export *`）隐藏环。
- 新增 import 前，先反向检查：如果 B 已经直接或间接依赖 A，就不能再让 A 依赖 B。
- 如果确实需要共享逻辑，抽成更低层的纯模块（例如 `src/game/` 下的纯函数，或新建 `src/lib/`），让双方都依赖它，而不是互相依赖。
- 发现已有环时：停止继续开发，先拆分并补测试，再恢复功能开发。

---

## 3. 源码文件规模与拆分

- **单个源码文件不得超过 700 行**，统计口径包含空行、注释与文档注释。
- **600 行是预警线**：目标文件已达到该行数且本次要新增代码时，**先拆再改**，不允许“先写完再说”。
- 超过 700 行必须按职责拆成子模块，不要继续往上堆。
- 拆分是独立改动：拆完后单独 commit，不与功能改动混在同一次提交里。

当前已超标的文件：无（2026-11-05 已完成首次拆分）。

| 文件 | 当前行数 | 说明 |
| --- | --- | --- |
| [src/styles/play.css](src/styles/play.css) | 599 | **已贴 600 预警线**：下次改动前先拆（按关卡拆 play-tone / play-word / play-spell）；答题页新增样式请放 play-game / play-cards，不要再往上加 |
| [src/styles/play-game.css](src/styles/play-game.css) | 393 | 答题关卡场景、开场横幅、HUD、监听舱、底栏（2026-11-08 新增） |
| [src/styles/play-cards.css](src/styles/play-cards.css) | 259 | 调型画板、词关/拼写关卡牌、画板动效（2026-11-09 起含涂鸦玩法） |
| [src/game/trace.ts](src/game/trace.ts) | 164 | 调型涂鸦判定：重采样、四声标准曲线、高度+方向距离（2026-11-09 新增） |
| [src/screens/play/ToneTrace.tsx](src/screens/play/ToneTrace.tsx) | 164 | 调型画板组件：采点、渲染、判定态（2026-11-09 新增） |
| [src/styles/home.css](src/styles/home.css) | 564 | 新增代码前先确认余量；连签与装备样式已另起 `gear.css`，不要再往上加 |
| [src/screens/Home.tsx](src/screens/Home.tsx) | 432 | 当前最大页面文件；首页三 Tab（今日悬案 / 练习 / 我的）+ 装备面板挂载 + 小游戏试玩入口 |
| [src/game/progress.ts](src/game/progress.ts) | 221 | localStorage 唯一入口，含 `dailyStreak` / `perfectRounds` / `equipped` 读写与旧存档兜底 |
| [src/game/case-stories.ts](src/game/case-stories.ts) | 249 | 9 个案件的报案单、嫌疑人、线索与结案文案 + `cluesEarned` / `clueProgress`（2026-11-09 新增） |
| [src/styles/gear.css](src/styles/gear.css) | 208 | 连签药丸、装备卡、结算奖励（2026-11-09 新增，为避免继续堆 `home.css`） |
| [src/styles/minigame.css](src/styles/minigame.css) | 334 | 打地鼠原型：洞口/地鼠牌/命中与敲错动画/HUD/收工面板/原型说明/380px 断点（2026-11-09 新增） |
| [src/screens/minigame/MoleRush.tsx](src/screens/minigame/MoleRush.tsx) | 184 | 打地鼠原型页：冒头/逃跑/收工三态与 HUD（2026-11-09 新增） |
| [src/game/mole.ts](src/game/mole.ts) | 83 | **原型假数据层**：写死题库 + `pickMoleTurn` / `moleScore` / `moleVerdict`；用户确认后换成 adaptive 出题并接进度（2026-11-09 新增） |
| [src/styles/result.css](src/styles/result.css) | 432 | 余量充足 |
| [src/screens/adventure/PlatformerScene.ts](src/screens/adventure/PlatformerScene.ts) | 405 | 当前最大 TS 逻辑文件 |
| [src/screens/adventure/Adventure.tsx](src/screens/adventure/Adventure.tsx) | 399 | 冒险 React 封装 |
| [src/screens/play/SpellRound.tsx](src/screens/play/SpellRound.tsx) | 315 | 当前最大关卡 TSX 文件 |

> 2026-11-09 复核：`play.css` 从 508 长到 599（case-stories / 首页 Tab 批次累积），**下一次动 play.css 之前必须先拆**，不要再往上加；本轮游戏性加强（报案单、线索、连签、装备）没有再动 `play.css` 与 `home.css`，新样式分别落在 `gear.css` 与 `play-cards.css`；同日的小游戏原型样式另起 `minigame.css`，首页只多了一张入口卡（`Home.tsx` 413 → 432）。

拆分沿用以下边界：

- 关卡交互按模式拆在 `src/screens/play/`：`ToneRound.tsx`、`WordRound.tsx`、`SpellRound.tsx`，共享 `useNpc.ts`、`PlayChrome.tsx`、`ListenZone.tsx`、`NpcBubble.tsx`、`OptionGroup.tsx`、`types.ts`；`Play.tsx` 只负责生成题目与分发。
- 拼写纯逻辑放在 `src/game/spell.ts`，不要塞回组件。
- 样式按 `base / home / play / result / parent / shared` 拆分，由 `src/styles/index.css` 按原顺序 `@import`；共享动画、声调色、断点放 `shared.css`，避免选择器优先级和媒体查询顺序变化。
- 拆分后单文件建议控制在 300–500 行，按职责拆分，不要机械按行数切断。
- 禁止用删除注释、压缩成一行、把代码塞进字符串等方式规避行数限制。

执行顺序：

1. 先做纯拆分，不改功能。
2. 跑构建与现有回归，确认行为不变。
3. 单独提交拆分。
4. 再在新的子模块里做功能改动。

仓库已 `git init` 并有首次提交（`master`，root commit `26366ac`，2108 个文件）。之后严格执行“拆分单独 commit”，不要在同一个提交里混拆分与功能。

---

## 4. TDD（测试驱动开发）

适用范围：领域逻辑、算法、校验、缓存、服务端接口、状态流转。

必须遵守：

1. **先写测试，再写实现。**
2. **实现之前必须先运行测试并观察到它失败**；没有观察到失败的测试不算数。
3. **实现只写让测试通过所需的最少代码**，转绿之后再重构。

补充规则：

- **Vitest 已引入**（2026-11-05）。新增逻辑或修 bug 必须先补一个会失败的测试；不要用 `console.log` 或手动点页面代替自动化测试。
- 测试文件与被测模块同目录，客户端命名 `*.test.ts` / `*.test.tsx`；`server/npc.test.js` 保持普通 JS（不在 `tsc` 的 include 范围内）。
- 当前已覆盖：
  - `src/game/tone.ts`：标调位置、轻声、`iu/ui`、`ü`
  - `src/game/trace.ts`：四声标准调型形状、误触/过短笔画、重采样、平/升/V/降的判定、手抖容错
  - `src/data/syllables.ts`：合法组合、总数、整体认读、三拼、`j/q/x + ü`
  - `src/data/words.ts`：≥300 词、ID/词语唯一、逐字合法音节、`markTone` 渲染、与 `pinyin-pro` 参考读音比对、无词音节的汉字兜底
  - `src/data/single-char-fallbacks.ts`：≥500 条兜底、键为合法基本音节、值为单个汉字、首读音与目标音节一致、关键兜底字覆盖
  - `src/game/spell.ts`：完整性、拼合展示、判定、错误类型、整体认读、三拼
  - `src/game/adaptive.ts`：筛选、新题配额、错题声调加权、随机可重复、困难档易混声母
  - `src/game/upgrade.ts`：升档阈值、样本不足、跨档隔离、只看最近窗口、困难封顶
  - `src/game/difficulty.ts`：三档语速、10 秒窗口、播放次数、曲线显示与非法值回退
  - `src/game/level.ts`：徽章数映射侦探等级、下一级查询、非法值回退
  - `src/components/Mascot.tsx`：默认无帽、按等级渲染侦探帽、按装备渲染眼镜与放大镜（未知 look 回退圆框+木柄）
  - `src/game/report.ts`：正确率、星级、易错项、混淆对
  - `src/game/progress.ts`：存储读写、5000 上限、每日完成、徽章、损坏数据；连签（`markDailyDone`）、`addPerfectRound`、`gearStats`、`equipGear` 门槛与跨槽位拒绝、三个新字段的旧存档兜底（`equipped` 只校验 id 属于该槽位，不收回已装备）
  - `src/game/streak.ts`：日差非法日期回退、连签 +1、断签回 1、同日重复不再涨、`currentStreak` 过期记 0、连签文案
  - `src/game/gear.ts`：6 件装备两槽位、默认装备存在、`unlockedGear` 门槛、`looksFor` 未知 id 回退、`gearLabel` 未知返回空串
  - `src/game/case-stories.ts`：9 案齐备、每案 3 名不重复嫌疑人、`culprit` 落在索引内、至少 4 条线索、按案件查故事与未知 id 回退、`cluesEarned` 的 0/满对/中间档与非法值、`clueProgress` 按案件取线索总数、非案件局与未知案件返回 null
  - `src/game/daily.ts`：每日一案、同日稳定、次日轮换、一个周期内不重复、跨月/跨年仍轮转、非法日期回退首案、与案件定义和报案单配对
  - `src/screens/CaseBrief.tsx`：报案单渲染案情与 3 名嫌疑人、无故事时不渲染、点「开始侦查」原样回传 `RoundConfig`
  - `src/components/CaseClosing.tsx`：线索卡数量、未找到线索的文案、指认错人只标「已排除」并可继续选、指认成功出庆祝与真凶文案
  - `src/components/GearPanel.tsx`：目标进度行、已装备卡片禁用、未解锁卡片禁用并显示解锁条件、点击回传槽位与 id
  - `server/npc.js`：输入校验、未配置 Key、输出归一化、缓存、上游失败
  - `server/app.js`：健康检查、NPC 400/429/503、静态缓存、SPA 回退、未构建 503
  - `src/game/npc.ts`：本地提示层级、错误类型分流、鼓励/连击文案与长度
  - `src/game/offline.ts`：仅生产构建注册、浏览器不支持时跳过、注册失败静默降级
  - `public/sw.js`：预缓存应用外壳与同源静态资源、清理旧缓存、导航网络优先回退缓存、静态资源缓存优先、`/api` 永不缓存（测试在 `src/game/offline-sw.test.ts`）
  - `src/game/audio.ts`：NPC 台词朗读、空行不发声、与题目音频互斥、无录音时用单音字兜底
  - `src/data/audio-plan.ts`：录音选字首读音、覆盖与跳过清单
  - `server/audio-manifest.test.js`：校验 `public/audio/manifest.json` 与磁盘上的 mp3 一致
  - `src/screens/play/NpcBubble.tsx`：延迟朗读、提示替换合并、兜底不朗读
  - `src/screens/play/*.tsx`：三关关键交互（首答结算、三次错误揭示、整体认读、错块标记、10 秒超时、重听限制、轻松档曲线、连击累计与打断）、案件局线索点数量与点亮数一致、非案件局不渲染线索轨道
  - `src/App.tsx`：一局完整流转、结算写进度与徽章、返回首页、重挂载读取已存报告、连签与完美侦查写回、结算页庆祝新解锁装备、从"我的"Tab 换装写回 localStorage、进出小游戏原型不写存档
  - `src/screens/Home.tsx`：覆盖数字、每日配置、范围筛选传递、每日锁定、统计与徽章、侦探等级、升档建议、连签药丸与过期显示、英雄区按装备渲染、"我的"Tab 装备列表与点击、小游戏试玩入口卡（无回调不渲染、有回调传点击）
  - `src/screens/Parent.tsx`：算术门禁、无记录报告、重置确认、返回
  - `src/screens/Result.tsx`：错题清单与回调、满星文案、每日打卡标记、连签文案（0 天不提）、新装备奖励卡（无解锁不显示）
  - `src/screens/adventure/Adventure.tsx`：Phaser 在 `postBoot` 后带 data 挂场景（防 `init` 拿不到 level）、启动失败提示与重试、卸载销毁实例、三扇门全开→冲旗结算、掉坑耗尽三血失败
  - `src/game/platform.ts` 的 `safeRespawnPoint`：掉坑重生的取点规则（出生点兜底、平台边缘内收、浮台、非支撑位置原样返回）
  - `src/game/platform.ts` 的 `gateTriggerRect`：门的判定区要覆盖跳跃最高点（跳着穿过也触发），但够不到门上方的浮台
  - `src/game/mole.ts`（**原型假数据层**）：题库全部合法且数量 ≥ 局数、目标必在牌中、`pinyin === markTone`、牌携带真实 `Syllable`、洞号不重复且在板内、同音节一声一张、随机数→声调映射、题库轮取与回绕、`moleScore` 连对封顶与非法值、`moleVerdict` 三档与 0 局兜底
  - `src/screens/minigame/MoleRush.tsx`：冒牌并只播一次目标音、敲中加分并立刻进下一只、敲错只灰牌不扣分且仍可敲对、超时逃跑后重新冒牌、8 只全中出金牌侦探且 `localStorage` 为空、全跑掉出见习侦探并能重开、返回回调
- 尚未覆盖：真实语音/真机、部署后环境与纯视觉断点；这些无法在本机自动化，验收时必须在交付说明中写明。
- 涉及随机出题时，mock `Math.random`，让测试可重复；不要断言“随机结果大概是”。
- 不要 mock 被测对象本身；只 mock 外部边界（网络、时间、随机、存储）。
- 不要为了让测试通过而修改断言去迁就错误实现；测试表达的是期望行为。
- UI 逻辑可用 Testing Library + jsdom；浏览器手动验收是补充，不是自动化测试的替代。
- 服务端 HTTP 级测试可用 Vitest + supertest；纯校验/归一化/缓存逻辑优先抽成函数直接测。
- 如果某项确实无法自动测试（纯视觉、真实语音设备差异），必须在交付说明和 CURRENT_STATE 中明确写“未自动化验证”。

运行方式：

```bash
npm test          # vitest run
npm run test:watch
npm run build
```

`npm run build` 通过不代表测试通过，两者都要跑。当前基线是 46 个测试文件、413 个测试全部通过（2026-11-09 实测）。

> Node 26 起全局自带实验性 `localStorage`，会盖住 jsdom 的实现，导致 `src/App.test.tsx` 里 `localStorage` 为 `undefined`（表现为 6 个用例失败，与代码无关）。本机用 `NODE_OPTIONS=--localstorage-file=<临时文件>` 复跑即可全绿；Docker/CI 里的 Node 版本不受影响。

---

## 5. 先实现 UI 交互，再实现后端

新增用户可见功能时，按以下顺序：

1. **先实现 UI 交互**，用假数据或本地 mock 让流程可点、可走通。
2. 由用户实际调整、确认交互与视觉。
3. 用户确认后，再实现后端与真实数据接入。

规则：

- 后端可以 fake，但 fake 必须放在 service 边界后面，通过 `src/game/*` 的接口注入；不要在每个组件里写零散的 `setTimeout` 假逻辑。
- 在用户确认 UI 之前，不要自行投入后端实现，除非任务明确要求做后端。
- fake 不得静默留在生产路径里。未接真实后端时，在 CURRENT_STATE 和交付说明中明确标注“当前为本地假数据”，并保留 TODO 说明替换点。
- **当前在用的 fake（2026-11-09）**：`src/game/mole.ts` 是「声调打地鼠」原型的假数据层（写死 12 个基本音节、不读 adaptive、不写 Progress），页面 `src/screens/minigame/MoleRush.tsx` 与首页入口卡都标了「试玩原型 · 不存进度」。**用户确认交互后**必须按 TDD 换成真实题库 + 难度档节奏 + 成绩入库，并删掉假数据层与原型说明；不要把它当成已完成的玩法写进参赛说明。详见 CURRENT_STATE §7.J / §9。
- UI 确认后，后端按 TDD 实现：先写失败测试，再写实现，最后替换 fake；替换时尽量不改 UI。
- 纯重构、纯样式修正、纯文档任务不适用“UI 先行”，但仍受其他规则约束。

与 TDD 的关系：

- UI 交互可以先搭起来让用户看。
- 一旦开始写可测的业务逻辑（出题、判分、校验、存储、接口），立即回到“测试先失败，再实现”的流程。
- 不允许以“UI 先行”为理由跳过逻辑测试。

UI 验收至少检查：

- 360px 宽度下页面无横向滚动（仅允许 `.chip-row`、`.sample-row` 自身滚动）。
- 375×667、390×844 下按钮可点、底部不遮挡。
- 刷新后进度仍在。
- 无音频文件时仍能通过语音合成/调型音完成一局。

---

## 6. 项目硬约束（不得破坏）

- **全量内容**：23 声母、24 韵母、402 个有效基本音节 × 四声 = 1608 个带调音节；整体认读、零声母、三拼都要覆盖；不得只练 `ma`，不得出现非法组合。
- **Key 只在服务端**：`MODELSCOPE_API_KEY` 不得出现在前端、`VITE_*`、构建产物或提交记录中。
- **儿童隐私**：只把结构化的错误类型/提示层级/声调发给模型；不上传姓名、声音、账号；不做自由聊天。
- **NPC 边界**：`hintLevel < 3` 不得直接说出答案；模型输出必须校验；失败回退本地模板，不能白屏。
- **魔搭部署**：容器监听 `0.0.0.0:7860`；不要加 `X-Frame-Options: DENY`；Vite 保持 `base: './'`。
- **音频兜底**：`public/audio/manifest.json` 为空时必须仍可玩；新增音频后同步更新清单。
- **存储兼容**：改 `Attempt` / `Progress` 结构时要兼容旧数据，或升级 localStorage key（当前 `tone-detective-v1`）。
- **标调唯一入口**：所有带调拼音必须经过 `markTone`，不要手写。

以上约束的详细背景见 [CURRENT_STATE.md](CURRENT_STATE.md)。

---

## 7. 本机命令与环境

本机是 Windows + Git Bash，`node` 不在默认 PATH：

```bash
export PATH="/d/dev/nodejs:$PATH"
```

常用命令：

```bash
npm install
npm run build      # tsc --noEmit && vite build
npm run dev        # http://localhost:5173
npm run server     # 默认 7860
npm start          # 生产静态服务，默认 7860
```

本地 7860 可能被其他服务占用，验收时可以用：

```bash
PORT=4344 npm start
curl http://localhost:4344/api/health
```

注意：

- Vite 代理写死 `http://127.0.0.1:7860`；服务端换端口时 NPC 会静默回退本地提示。
- git 已有首次提交（`26366ac`）；`.gitignore` 已加 `!.env.example` 放行示例文件，并忽略 `.agnes/`（IDE 数据）与 Windows 产生的 `NUL` 垃圾文件。
- Docker 镜像尚未实际构建过；上线前必须补一次真实 `docker build` 与容器内验收。

---

## 8. 完成定义（Definition of Done）

一个任务只有同时满足以下条件才算完成：

- [ ] 新增/修改的逻辑有测试；测试先失败、后通过；或明确说明为何无法自动化测试。
- [ ] `npm run build` 通过。
- [ ] 关键交互在浏览器中实际走过；无法测试时在交付说明中明确写出。
- [ ] 没有引入层间越级调用。
- [ ] 没有新增循环依赖。
- [ ] 所有改动文件不超过 700 行；达到 600 行预警线的文件已先拆分；拆分与功能分开提交。
- [ ] 没有泄露 Key、儿童个人信息或 `.env`。
- [ ] [CURRENT_STATE.md](CURRENT_STATE.md) 已更新（日期、状态、验证结果、差距、下一步）。
- [ ] 文档与实现一致；行为变化已同步 README / docs。
- [ ] 若已初始化 git：拆分 commit 与功能 commit 分开，未使用 `--no-verify`。

---

## 9. 提交纪律

仓库已有首次提交（`master`，`26366ac`）；此后每个提交执行：

- 一个 commit 只做一件逻辑上的事。
- 纯拆分、纯格式化、纯重命名与功能改动分开。
- 提交前检查 `git diff`，确认没有 `.env`、Key、构建产物、调试代码。
- 不跳过 hooks，不使用 `--no-verify`。
- 不 force push 共享分支。

---

## 10. 交付说明格式

每次任务结束，向用户简要说明：

1. 改了什么文件、为什么。
2. 测试结果：哪些测试先失败、哪些通过；没有测试就说明原因。
3. 实际验证了什么（构建、浏览器流程、curl、Docker）。
4. 没有验证什么，以及风险。
5. CURRENT_STATE 是否已更新。
6. 如果存在超长文件、拆分工作或未接后端，明确列为后续事项。

不要用“应该可以”“理论上没问题”代替验证结果。
