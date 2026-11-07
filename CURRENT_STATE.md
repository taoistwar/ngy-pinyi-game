# CURRENT_STATE — 声调侦探

> 项目：`tone-detective` / 《声调侦探》
> 更新：2026-11-07
> 用途：下一次接手的 AI 先读本文件，按这里的现状继续，不要重新问一遍背景。
> 工程规则见 [AGENTS.md](AGENTS.md)；本文件只记录当前状态。

---

## 0. 一句话状态

三关可玩的核心玩法版本已实现并通过生产构建，案件地图（主线 1–6 + 专项 A/B/C）已接入首页与顺序解锁，服务端、Docker 镜像与部署文档齐备；2026-11-06 已用包含 1970 条录音的当前源码重新 `docker build`（镜像 `57128b6e9259`，172 MB）并完成容器内验收——含录音播放、Service Worker 接管、停服离线重载与答题，尚未上传魔搭创空间。

**2026-11-06 新增「声调冒险」横版闯关（走 Phaser 轻量方案，非 Cocos 引擎）**：`npm i phaser`（装到 4.2.1，纯 ESM、自带 TS 类型、不动 Vite/测试工具链），`src/game/adventure.ts` 纯逻辑层（检查点状态机 + 血量 + 结算，TDD 10 用例全绿），`src/screens/adventure/` 下 `Adventure.tsx`（React 封装，动态 `import('phaser')` 懒加载，Phaser 被拆成独立 chunk 约 381 kB gzip，主 index JS 仍 251 kB）+ `AdventureScene.ts`（走廊 + 3 扇音叉门 + 角色跑动 + 门闪烁 + 血量显示）。首页新增第 4 张模式卡「声调冒险」（入口），答题交互走 DOM 声调卡（复用现有 `.tone-card`），结算复用现有 `Result` 与 `Progress` 写入链路；旧三关与全部原有测试未动。**同日由 A 版（跑图 + 门）升级为 B 版（物理平台）**：新增 `src/game/platform.ts`（关卡数据 `TONE_LEVEL` + `PlatformRun` 状态机 + 金币/踩怪/扣血/门开关/旗帜通关纯函数 + `gateToneQuestion`，16 用例全绿，碰撞用现成 `rectsOverlap`）；`src/screens/adventure/` 下删旧 `AdventureScene.ts`、新增 `PlatformerScene.ts`（Phaser **纯渲染**，玩家走**手动 AABB 物理**——重力 + 平台碰撞 + 掉坑重生，金币/巡逻小怪/音叉门/终点旗用 `rectsOverlap` 检测），`Adventure.tsx` 改接键盘 ←→/AD + 空格跳、移动端虚拟按键、进门弹答题叠层（答对开门/答错扣血）；首页入口卡文案改「跳跃踩怪、收集金币、听音开门、冲过旗帜」。当前基线 **38 个测试文件、307 个测试全通过**；平台物理运行时与真实画面**已部分验收**（2026-11-07 headless 实跑：渲染、移动、跳跃、门答题、开门、掉坑重生；完整通关仍靠人工）。

**2026-11-07 修复「声调冒险」画面卡在「加载闯关画布…」**：根因是 `Adventure.tsx` 在 `new Phaser.Game()` 之后立刻 `instance.scene.start('platformer', data)`，而 Phaser 4 的场景队列要到 boot 结束（`postBoot`）才真正建实例，`_data` 里的 data 没能传进 `PlatformerScene.init`，`data.level` 为 `undefined` 直接抛 `TypeError: Cannot read properties of undefined (reading 'spawn')`，异常被吞掉、`ready` 永远是 false。改为在 config 的 `callbacks.postBoot` 里 `scene.add('platformer', Scene, true, { level, cb })`；同时补了启动失败的可视提示 + 「重新加载」按钮（带错误态样式 `.adventure-error`），并把游戏画布改成 400×520、容器用 `aspect-ratio: 400 / 520`，不再出现上下大片黑边。已在生产构建上用 headless 浏览器实跑：画布渲染、左右移动、跳跃、走进音叉门弹出答题叠层、答对开门全部正常，360px 宽度无横向滚动。**同批还修了三处**：答对后门的残骸（内层矩形 + 「听音开门」文字）没隐藏；掉坑重生点正好是平台边缘导致连掉血尽（新增 `safeRespawnPoint`，边缘内收 24px 并清零方向）；血尽后场景侧又调了一次重生把 `frozen` 解开、死亡画面没冻住。新增 10 个测试（`platform.test.ts` 8 个 + `Adventure.test.tsx` 2 个），基线 38 文件 / 310 测试全绿。**另修「跳着过门不触发」**：门原本只在贴地 44px 内判定，跳跃最高点离地约 92px，跳着穿门完全不触发；改为 `gateTriggerRect` 把判定区向上延伸 100px（`GATE_TRIGGER_LIFT`），走路、跳跃穿过都算进门，但够不到门上方的浮台。修完用 headless 脚本从出生点一路跳到终点旗，**通关链路首次在浏览器里跑通**（100% / 3 星 / 40 分 / 3 条 attempt 与徽章已写入 `tone-detective-v1`）。

**2026-11-07 收尾全量校验**：`tsc` 通过；`vitest` 38 文件 / 310 测试全绿；HTTP 层 `/`、`/parent`、`/api/health`、新 chunk、`/audio/manifest.json`、`/sw.js` 全部 200；浏览器实测（重建后的 `dist`）控制台 0 错误、360px 无横滚、完整通关到结算页；`dist` 产物里没有 `MODELSCOPE_API_KEY`、没有 `VITE_` 变量、没有 `.env`。同时按规定修正了文档与实际不符的地方：AGENTS 的文件行数表（`play.css` 已到 599，贴 600 预警线）、git 状态、`.gitignore` 放行 `.env.example`。同日完成首次提交 `26366ac`（2108 文件 / 25227 行），提交前自检：无 `.env`、无 `node_modules`/`dist`、无 `.agnes`、无真实 Key（`ms-`/`sk-` 长串命中 0）。本机唯一环境坑见 §10.51（`npm run build` 被安全删除守卫拦下且会清空 `dist/assets`）。

离线缓存已接入：[public/sw.js](public/sw.js) 在安装时预缓存应用外壳、JS、CSS 与音频清单，导航走网络优先并回退缓存，静态资源缓存优先，`/api` 永不缓存；[src/game/offline.ts](src/game/offline.ts) 只在生产构建注册，失败静默降级。2026-11-05 已在生产构建中实际停服验证：断网重载可进入首页、开始案件、答题并进入下一题，`/parent` 深链也能打开。

首页已接入案件地图：主线案件 1–6 按教材顺序覆盖单韵母、三组声母、复韵母与鼻韵母，专项 A/B/C 覆盖声调易混、整体认读、零声母与三拼。每个案件使用独立出题池；案件 1 默认解锁，前一案拿到至少 1 星后解锁下一案，专项分别依赖案件 2/4/6。案件成绩按最佳星级存入 localStorage，首页卡片显示 ★/☆ 与锁定态；自由练习的三种模式与范围筛选仍然保留。

每个案件通关（≥1 星）会发放一枚专属徽章，旧存档按已有 `caseStars` 自动回填；未解锁案件卡片显示侦探剪影。徽章总数变为 14 枚（5 枚成就 + 9 枚案件），侦探等级阈值同步为 1 / 7 / 14 枚。

已按 AGENTS.md 完成 `Play.tsx` / `styles.css` 的纯拆分，当前所有源码文件均低于 600 行预警线（最大为 `src/data/word-seeds-expansion.ts` 429 行）；拆分未改行为；接入积分与真实录音后构建为 66 个模块，JS 235.53 kB（gzip 82.48 kB），CSS 21.48 kB（gzip 4.88 kB），产物为 `index-CbxqTpxE.js` / `index-CQJbbACH.css`；`public/audio/` 现有 1970 条 mp3，合计约 24 MB。

词语库已扩到 770 个常用词，402 个基本音节中有 396 个各关联至少 2 个不同词语，并用参考拼音库校验全部非轻声音节；`o / ei / eng / chua / nou / shei` 因凑不出两个常用词作为例外记录。扩容后已完成静态核查：全部为双音节、ID/词语唯一、无参考读音冲突；早期发现的 16 个多音字单音节点已在录音选字里换成同音单音字，语音合成兜底也共用同一份选字。

单音节语音兜底已从词库汉字扩展到 512 条显式兜底表：1608 个带调音节中 1204 个有可读汉字，其中 1200 个已生成录音，剩余 404 个多为不存在的声调组合，仍退回带调拼音。

三关已接入答题节奏档位：轻松（0.9x、显示调型曲线、不限时）、普通（1.0x、10 秒作答、重听 2 次）、困难（1.1x、10 秒作答、重听 2 次）；计时从第一次播放开始，超时后仍可继续答题，但该题不计首答正确。当前档位最近表现达到阈值时，首页会出现"最近表现不错，试试普通/困难？"按钮，一键升档；困难档拼写题的声母选项会强制包含易混声母（如 n/l、zh/ch、g/k）。

三关已接入连击反馈：首答连对 2 题起顶部显示"连对 N 题"，每连对 3 题 NPC 调调说一句欢呼；答错或超时立即清零。

每题积分已接入：首答正确 10 分，经过提示、重试或超时后答对 5 分，公布答案 0 分；结算页显示本局得分，首页"我的侦查记录"新增累计积分并随 localStorage 持久化。星级仍按首答正确率计算，积分不改变案件解锁难度。

侦探等级按已获得徽章数升级（见习→正式→资深→金牌），首页显示当前等级、升级还差几枚徽章，调调会戴上对应帽子；全部为本地进度，不涉及付费。

NPC 气泡出现后会用 `speechSynthesis` 朗读调调的台词，与题目音频互斥：开始播放题目时会取消 NPC 语音，NPC 说话时也会停掉题目音频；本地兜底气泡不朗读。

2026-11-05 已补齐断点可视化验收：用同源临时页面把生产构建嵌进固定 350 / 375 / 390 宽的 iframe，实拍首页（含案件地图与徽章墙）、三关、结算页与家长报告共 12 张，存于 [docs/screenshots/2026-11-05/](docs/screenshots/2026-11-05/)；三档宽度下均无横向溢出，底部主按钮完整落在 667 高视口内。截图来自 iframe 尺寸模拟（DPR 1.25），不是真机。

Vitest 已接入，31 个测试文件、239 个测试覆盖标调、音节数据、词语数据与逐音节覆盖、单字兜底表与录音选字、录音清单、拼写、案件定义/出题池/解锁、案件徽章与旧存档回填、自适应、难度规则、掌握升级、侦探等级、报告、存储（含案件星级与积分）、积分规则、三关交互（含 10 秒窗口、重听限制、连击与每题积分）、App 流转（含案件徽章发放/不达标不发放）、首页（含徽章分组与剪影）、家长门禁、结算页、NPC 服务与服务端 HTTP 边界、NPC 语音调度、录音播放、合成兜底用字与清单缺失降级、离线注册与 Service Worker 缓存策略，全部通过；期间修复了词语关答错后错字块不显示的问题。

真实录音已生成并接管题目播放：`scripts/generate_audio.py` 用 edge-tts（`zh-CN-XiaoxiaoNeural`）产出 1970 条 mp3（770 个词 + 1200 个可读单音节），`manifest.json` 与磁盘一致；2026-11-05 在生产构建（4371 端口）逐个 `fetch` 全部 1970 条，均为 `200 audio/mpeg`，`/audio/manifest.json` 返回 `Cache-Control: no-cache`，三关实播 mp3，语音合成只剩 NPC 台词与 408 个没有录音的带调组合。两轮 F0 质检把 30 个被合成器读错调的多音字换成单音字重录，并把 4 个无字可用的声调退回语音合成；剩余 59 个可疑轮廓文件已确认无法靠换字修复，需人工复听。2026-11-06 已把复听做成可操作的清单页 [docs/audio-review.html](docs/audio-review.html)（逐组连听四声、显示脚本实测值与可疑原因、可标保留/重录并导出清单），**当天已由用户完成 59 条判定：32 条需重录、27 条保留、0 条待判定**，需重录清单入库在 [scripts/audio-retake.txt](scripts/audio-retake.txt)；导出的"需重录"清单可直接喂给 `python scripts/generate_audio.py --only scripts/audio-retake.txt` 定向重录（2026-11-06 补）。但 2026-11-06 复听后又实测了一轮：同一批文件用 `-20%` / `+20%` 语速重合成，一声的下降斜率没有变好（如 `w_o_1` −5.09 → −5.31 / −5.75），换音色和换同音字此前已确认无效，所以**定向重录只能修"读错调"，修不了这 32 条的轮廓**；真人发音替换那 32 个 mp3 才是有效路径，见第 10 节第 49 条。2026-11-06 用户仍按流程把 32 条按重录清单删除，并跑 `npm run audio:plan && npm run audio:gen`：32 条已用 edge-tts 重新合成，`public/audio` 回到 1970 条、`manifest.json` 与磁盘一致（`server/audio-manifest.test.js` 通过），但按 §10.49 轮廓与听感不变，等价的真人替换（§9 P0 选项①）尚未发生。当前**没有**用真实 Key 联调模型、**没有**实际部署上线；小红书参赛帖发布与官网提交是用户侧待办。

---

## 1. 不可破坏的约束

1. **内容必须全量覆盖**
   - 23 声母、24 韵母、402 个有效基本音节 × 四声 = 1608 个带调音节。
   - 16 个整体认读音节、零声母、三拼音节都要能出题。
   - 不得只练 `ma`，不得出现非法组合（如 `b + ü`）。
   - 用户曾明确纠正过"只覆盖一个音节"的做法，这是硬要求。

2. **API Key 只在服务端**
   - `MODELSCOPE_API_KEY` 只能来自运行环境或平台密文配置。
   - 禁止 `VITE_*` 前缀，禁止写进前端代码、构建产物、README 示例。
   - 前端只请求同源 `/api/npc`。

3. **儿童隐私**
   - 练习记录只存 localStorage，不上传姓名、声音、账号。
   - 发给模型的只有结构化上下文：题目标识、错误类型、提示层级、声调。
   - NPC 不做自由聊天，不接收儿童自由输入。

4. **NPC 提示边界**
   - `hintLevel < 3` 时绝不能直接说出答案或目标声调。
   - 模型输出必须经过枚举、长度、层级校验；失败回退本地模板。
   - 不允许白屏或卡死。

5. **服务端保护**
   - `/api/npc` 每 IP 每分钟 30 次；相同提示缓存 10 分钟。
   - 服务端模型超时 6 秒；前端等待 2.5 秒后先回退本地提示。

6. **魔搭部署约束**
   - 容器监听 `0.0.0.0:7860`，端口不可改。
   - 页面要能在 iframe 内打开：服务端**不要**加 `X-Frame-Options: DENY`。
   - Vite `base: './'`，避免 iframe 内资源 404。

7. **移动端**
   - 页面 `max-width: 520px`，竖屏优先。
   - 360px 宽度下正文不能横向滚动；只允许 `.chip-row`、`.sample-row` 自身滚动。

---

## 2. 运行方式

### 2.1 本机环境注意

- 系统是 Windows + Git Bash。
- 本机 `node` 不在默认 bash PATH，先执行：
  ```bash
  export PATH="/d/dev/nodejs:$PATH"
  ```
- 本机 Node `v24.18.0`；Docker 镜像用 `node:20-alpine`。
- **当前目录不是 git 仓库**（没有 `.git`），不要假设能 `git log` / `git status`。

### 2.2 开发

```bash
# 终端 A：API + 生产静态文件（默认 7860）
npm run server

# 终端 B：Vite 开发服务器（5173）
npm run dev
```

- 开发地址 `http://localhost:5173`。
- Vite 把 `/api` 代理到 `http://127.0.0.1:7860`，见 [vite.config.ts:11](vite.config.ts#L11)。
- 如果服务端改用其他端口，需要同步改 Vite 代理，否则 NPC 会一直走本地兜底。

自动化测试：

```bash
npm test           # vitest run，当前 31 个文件 239 个测试
npm run test:watch
```

- 客户端测试与被测模块同目录，`src/**/*.test.ts`，会被 `tsc --noEmit` 一并检查。
- `server/npc.test.js` 是普通 JS，不在 `tsconfig` 的 include 内；它通过动态 import + mock `fetch` 测试处理器。

### 2.3 生产 / 本地验收

```bash
npm run build
npm start
curl http://localhost:7860/api/health
```

- 默认 `PORT=7860`，`HOST=0.0.0.0`，见 [server/index.js:3](server/index.js#L3)。
- 本机 7860 可能被其他服务占用；本地检查建议：
  ```bash
  PORT=4344 npm start
  curl http://localhost:4344/api/health
  ```
- 健康返回：
  - 未配置 Key：`{"ok":true,"npc":"fallback"}`
  - 已配置 Key：`{"ok":true,"npc":"configured"}`
- `/sw.js` 由静态服务直接返回，响应头为 `Cache-Control: no-cache`，确保部署新版本后浏览器重新校验 Service Worker。

### 2.4 Docker

```bash
docker build -t tone-detective:local .
docker run --rm -p 7860:7860 \
  -e MODELSCOPE_API_KEY=你的Key \
  -e LLM_MODEL=Qwen/Qwen2.5-7B-Instruct \
  tone-detective:local
```

- 多阶段构建、非 root 用户、`EXPOSE 7860`，见 [Dockerfile](Dockerfile)。
- 2026-11-06 已用当前源码（含 1970 条录音）重新构建：镜像 `localhost/tone-detective:local`，ID `57128b6e9259`，**172 MB**（录音前为 149 MB），构建耗时约 62 秒；容器内 `npm run build` 产物哈希与本地 `dist` 完全一致（`index-CbxqTpxE.js` / `index-CQJbbACH.css`），容器内 `dist` 23.5 MB、`/home/user/app` 33.6 MB、mp3 计数 1970。验收见第 7 节。
- 本机验证用 `docker run -p 7861:7860`（7860 被其他服务占用），容器名 `tone-verify`，以 uid 1000 的 `node` 用户运行，Node v20.20.2。
- 再次构建前先 `podman machine start`（WSL 型机器，12 CPU / 2 GiB）；`node:20-alpine` 已本地打好 tag，无需重新拉取。
- 本机 Docker Hub 拉取 `node:20-alpine` 会卡在 blob 下载；已改用镜像 `docker.m.daocloud.io/library/node:20-alpine` 拉取后 `docker tag` 成 `node:20-alpine` 再构建，Dockerfile 未改。部署平台若能直连 Docker Hub 则不需要此步骤。

### 2.5 环境变量

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `MODELSCOPE_API_KEY` | 空 | 只在服务端读取；为空时 NPC 走本地模板 |
| `LLM_MODEL` | `Qwen/Qwen2.5-7B-Instruct` | 模型 ID |
| `LLM_BASE_URL` | `https://api-inference.modelscope.cn/v1` | OpenAI 兼容接口 |
| `AI_TIMEOUT_MS` | `6000` | 服务端超时，代码内限制 1–15 秒 |
| `PORT` | `7860` | 魔搭固定 7860，本地可临时覆盖 |
| `HOST` | `0.0.0.0` | 一般不要改 |

### 2.6 录音复检与人工复听

```bash
npm run audio:check         # 只在终端看 F0 筛查结果，不写文件
npm run audio:review        # 全库复检：写 scripts/audio-review.json 并生成 docs/audio-review.html
npm run audio:review:quick  # 只复检上一版报告标出的底音节（实测 8.5 秒；全量 audio:review 实测 66 秒）
python -m http.server 4399  # 在项目根目录起临时服务
# 打开 http://127.0.0.1:4399/docs/audio-review.html（也可以直接双击该 HTML）
python scripts/generate_audio.py --only scripts/audio-retake.txt   # 只重录判定为重录的那几条（见下方警告）
```

- 复听页把 59 个可疑文件按底音节分成 51 组，每组列出四声的汉字、带调拼音、脚本实测 span/mean 与可疑原因，可单条播放、连听四声、只连听可疑条（默认截掉 0.8 秒之后的尾部静音；实测这批文件语音都在 0.51 秒内结束）。
- 每条可标"保留 / 重录"，页面上的判定只存在浏览器 localStorage（`tone-detective-audio-review-v1`）；用"导出判定清单"复制成文本交回后，由 AI 写进仓库。2026-11-06 那一轮的结果已入库：32 条需重录 → [scripts/audio-retake.txt](scripts/audio-retake.txt)，27 条保留 → §7。
- `generate_audio.py --only` 接受文本文件路径或逗号/空格分隔的文件名，强制覆盖这几条并刷新清单，不需要先手工删 mp3；换音色小批试听同样用 `--only --voice`。**但它修不了声调轮廓**：换字、换音色、改语速都实测过，轨迹不变（第 10 节第 43、49 条），所以 `audio-retake.txt` 这 32 条要靠真人发音替换，重跑合成只会拿回同样听感的问题文件；`--only` 真正的用途是"合成器把某个多音字读错了调"那一类。
- 替换真人录音时保持文件名不变，然后跑 `npm test`（校验清单与磁盘一致）和 `npm run audio:review` 复测。
- 这几个 Python 脚本是本地 QA 工具，不在 `vitest` / `tsc` 覆盖范围内，改动只能靠手动跑一遍验证。

---

## 3. 代码地图

| 路径 | 作用 |
| --- | --- |
| [AGENTS.md](AGENTS.md) | 强制工程规则：分层、禁止循环依赖、700 行上限、TDD、UI 先行 |
| [src/data/syllables.ts](src/data/syllables.ts) | 全量音节表；`VALID_SYLLABLES` 是唯一事实来源；生成 `SYLLABLES`、`BY_BASE`、`COVERAGE` |
| [src/data/words.ts](src/data/words.ts) | 合并核心与补充词表，共 770 个常用词；拼音与音频 ID 自动生成；`characterFor` 提供 TTS 汉字映射 |
| [src/data/single-char-fallbacks.ts](src/data/single-char-fallbacks.ts) | 词库未覆盖音节的 TTS 兜底汉字表，按基本音节记录 1–4 声，共 512 条 |
| [src/data/audio-plan.ts](src/data/audio-plan.ts) | 录音选字：多音字改用单音字（如 `zang4 → 葬`），`AUDIO_SKIP` 记录无单音字、仍走语音合成的音节（`dei:3`） |
| [src/data/word-seeds-expansion.ts](src/data/word-seeds-expansion.ts) | 为逐音节覆盖补充的词表；与核心词表合并后由 `words.ts` 构建 |
| [src/game/tone.ts](src/game/tone.ts) | 标调规则、声调名称/描述、SVG 调型路径 |
| [src/game/cases.ts](src/game/cases.ts) | 案件定义（主线 1–6 + 专项 A/B/C）、出题池、顺序解锁 |
| [src/game/difficulty.ts](src/game/difficulty.ts) | 三档答题节奏：语速、10 秒窗口、播放次数、是否显示调型曲线 |
| [src/game/score.ts](src/game/score.ts) | 每题积分：首答 10 分、提示/重试/超时后答对 5 分、公布答案 0 分；`sumPoints` 汇总本局得分 |
| [src/game/upgrade.ts](src/game/upgrade.ts) | 按当前档位近期首答正确率给出升档建议（只升不降） |
| [src/game/level.ts](src/game/level.ts) | 侦探等级：按徽章数映射等级、帽子样式与下一级 |
| [src/game/adaptive.ts](src/game/adaptive.ts) | 过滤、加权抽样、生成三类题目、30% 新题配额；`caseId` 存在时改用案件出题池 |
| [src/game/progress.ts](src/game/progress.ts) | `Attempt` / `Progress` 类型、localStorage 读写、成就徽章与 9 枚案件徽章、徽章回填、每日完成、案件最佳星级、累计积分；`Attempt.difficulty` 为可选字段 |
| [src/game/report.ts](src/game/report.ts) | 家长报告统计、星级阈值 |
| [src/game/audio.ts](src/game/audio.ts) | 音频清单优先、`speechSynthesis` 兜底、Web Audio 音效/调型提示音；`speakNpc` 朗读 NPC 台词并与题目音频互斥 |
| [src/game/offline.ts](src/game/offline.ts) | 生产构建注册 `sw.js`；非生产、不支持或注册失败时静默跳过 |
| [public/sw.js](public/sw.js) | Service Worker：安装时预缓存外壳与静态资源、清理旧缓存、导航网络优先并回退缓存、离线提示页、`/api` 不拦截 |
| [src/main.tsx](src/main.tsx) | 应用入口：渲染 `App` 并调用 `registerOffline()` |
| [src/game/npc.ts](src/game/npc.ts) | 本地提示模板、`askNpc` 请求与超时回退 |
| [src/game/round.ts](src/game/round.ts) | `RoundSummary` / `QuestionResult` 类型 |
| [src/game/spell.ts](src/game/spell.ts) | 拼写题纯逻辑：空选择、正确答案、完整性、拼合、判定、错误类型 |
| [src/screens/Home.tsx](src/screens/Home.tsx) | 首页、案件地图、覆盖展示、范围筛选、三种模式、每日、记录、徽章 |
| [src/components/CaseMap.tsx](src/components/CaseMap.tsx) | 案件地图卡片：锁定态、已得星级、题量、开始案件 |
| [src/screens/Play.tsx](src/screens/Play.tsx) | 本局编排：生成题目、按模式分发到三个子关卡 |
| [src/screens/play/ToneRound.tsx](src/screens/play/ToneRound.tsx) | 模式 1 单音节辨调的全部交互 |
| [src/screens/play/WordRound.tsx](src/screens/play/WordRound.tsx) | 模式 2 词语辨调的全部交互 |
| [src/screens/play/SpellRound.tsx](src/screens/play/SpellRound.tsx) | 模式 3 听音拼写的全部交互 |
| [src/screens/play/PlayChrome.tsx](src/screens/play/PlayChrome.tsx) | 关卡页头、进度条、主体/底栏骨架 |
| [src/screens/play/NpcBubble.tsx](src/screens/play/NpcBubble.tsx) | NPC 头像与气泡；台词出现 350ms 后触发语音朗读 |
| [src/screens/play/ListenZone.tsx](src/screens/play/ListenZone.tsx) | 播放/慢速按钮、禁用态与倒计时提示行 |
| [src/screens/play/useListenSession.ts](src/screens/play/useListenSession.ts) | 首次播放启动 10 秒窗口、重听计数、超时状态，三关共用 |
| [src/screens/play/OptionGroup.tsx](src/screens/play/OptionGroup.tsx) | 拼写关卡的可选项分组 |
| [src/screens/play/useNpc.ts](src/screens/play/useNpc.ts) | NPC 本地提示先回显、远程结果后替换 |
| [src/screens/play/useCombo.ts](src/screens/play/useCombo.ts) | 首答连击计数、每 3 连触发欢呼、答错清零 |
| [src/components/Mascot.tsx](src/components/Mascot.tsx) | 调调 SVG 表情与侦探帽（无/鸭舌帽/猎鹿帽/皇冠） |
| [src/screens/play/types.ts](src/screens/play/types.ts) | `RoundProps` / `Status` 共享类型 |
| [src/screens/Result.tsx](src/screens/Result.tsx) | 结算页、星级、错题复盘 |
| [src/screens/Parent.tsx](src/screens/Parent.tsx) | 算术门禁、家长报告、重置进度 |
| [src/App.tsx](src/App.tsx) | 页面状态机、进度写入、徽章结算 |
| [src/styles/index.css](src/styles/index.css) | 样式入口，按原层叠顺序导入下列模块 |
| [src/styles/base.css](src/styles/base.css) | 变量、重置、`app-shell`、按钮基础 |
| [src/styles/home.css](src/styles/home.css) | 首页与范围筛选 |
| [src/styles/cases.css](src/styles/cases.css) | 案件地图卡片与 3 列网格 |
| [src/styles/play.css](src/styles/play.css) | 三关交互与答题卡 |
| [src/styles/result.css](src/styles/result.css) | 结算页 |
| [src/styles/parent.css](src/styles/parent.css) | 家长门禁与报告 |
| [src/styles/shared.css](src/styles/shared.css) | 声调颜色、动画、减少动态偏好、断点 |
| [server/index.js](server/index.js) | 进程入口：读取 PORT/HOST 并监听 |
| [server/app.js](server/app.js) | `createApp()`：静态服务、健康检查、限流、NPC 路由、SPA 回退 |
| [server/npc.js](server/npc.js) | 模型代理、输入校验、输出归一化、缓存、503 兜底 |
| `src/**/*.test.ts` | 纯逻辑与存储测试，与被测模块同目录 |
| `src/screens/play/*.test.tsx` | 三关交互测试，jsdom + Testing Library，mock 音频与 NPC |
| [src/App.test.tsx](src/App.test.tsx) | 页面流转测试：mock `buildRound` 与存储边界，覆盖结算、徽章、重挂载 |
| `src/screens/*.test.tsx` | 首页配置与每日、家长门禁与重置确认、结算页错题与满星 |
| [server/npc.test.js](server/npc.test.js) | NPC 处理器测试：mock `fetch`，不连真实模型 |
| [server/app.test.js](server/app.test.js) | HTTP 测试：supertest，覆盖健康检查、400/429/503、静态与回退 |
| [public/audio/manifest.json](public/audio/manifest.json) | 音频清单，当前列出 1970 条 mp3；由生成脚本刷新，测试校验清单与磁盘文件一致 |
| [scripts/generate_audio.py](scripts/generate_audio.py) | edge-tts 批量合成 `public/audio/*.mp3`，完成后按磁盘非空文件重写 `manifest.json`；支持 `--voice` / `--rate` / `--force` / `--limit` / `--only`（吃文件名列表或复听导出文本；命中 0 条时退出码 1，部分命中则打印跳过名单后继续生成）。轮廓类问题不要用重录修，见第 10 节第 49 条 |
| [scripts/audio-retake.txt](scripts/audio-retake.txt) | 2026-11-06 人工复听判定出的 32 条需重录文件名，可直接作为 `--only` 的输入；27 条判定保留的名单记在 §7 |
| [scripts/audio-plan.json](scripts/audio-plan.json) | 录音生成计划：单词与可读单音节的文本、文件名，1970 条；改词库或选字后需重新生成 |
| [scripts/check_tone_contours.py](scripts/check_tone_contours.py) | F0 轮廓质检；`--report` 写可疑清单（含每组四声实测 span/mean 与每条的原因），`--only-flagged-from` 只复检上一版标出的组 |
| [scripts/audio-review.json](scripts/audio-review.json) | 最近一次质检报告：`summary`（范围/项数/类型统计/中位数）、`files`、`byBase`、`groups`（逐组四声与原因） |
| [scripts/build_audio_review.py](scripts/build_audio_review.py) | 由质检报告生成复听清单页 `docs/audio-review.html`（播放、连听、保留/重录判定与导出） |
| [docs/audio-review.html](docs/audio-review.html) | 59 条可疑录音的人工复听页；录音走相对路径 `../public/audio/`，不要单独拷走；判定存浏览器 localStorage |
| [docs/游戏需求文档.md](docs/游戏需求文档.md) | 完整需求与验收标准 |
| [docs/部署文档.md](docs/部署文档.md) | 魔搭创空间部署与比赛要求 |

---

## 4. 数据与判定口径

### 4.1 音节

- `VALID_SYLLABLES`（[syllables.ts:44](src/data/syllables.ts#L44)）按声母列出全部有效基本音节，共 **402** 个。
- 每个基本音节固定生成 4 个声调，共 **1608** 个带调音节（[syllables.ts:140](src/data/syllables.ts#L140)）。
- `COVERAGE`（[syllables.ts:172](src/data/syllables.ts#L172)）自动计算 23 / 24 / 402 / 1608，首页直接使用，不要在 UI 里另写死数字。
- 注意：1608 表示"音调组合齐全"，不代表每个组合都有常用汉字；TTS 找不到汉字时会直接读带调拼音。

### 4.2 标调

- 规则实现在 [tone.ts:32](src/game/tone.ts#L32)：`a > o > e > iu→u > ui→i > ü > i > u`。
- `Tone` 类型是 `0 | 1 | 2 | 3 | 4`，`0` 只用于词语关的轻声。
- 词语拼音用空格分隔（`mā ma`），只有 [audio.ts](src/game/audio.ts)、[ToneRound.tsx](src/screens/play/ToneRound.tsx)、[SpellRound.tsx](src/screens/play/SpellRound.tsx) 使用 `.pinyin`。

### 4.3 ü 与整体认读

- `j/q/x` 后的 `u / ue / uan / un` 在数据层还原为 `ü / üe / üan / ün`，并标记 `umlaut: true`。
- 显示时保留 `ü`；拼合后的展示由 `spellText` 处理。
- 16 个整体认读音节单独标记 `whole: true`，拼写题使用整卡 + 声调选择。

### 4.4 词语

- 词库在 [words.ts:19](src/data/words.ts#L19)，当前 **770** 个常用词（全部为双音节），覆盖家庭、食物、动物、自然、身体、学校、衣物、家居、玩具、时间、颜色、场所、形容词与动作。
- 逐音节覆盖：402 个基本音节中 396 个各关联至少 2 个不同词语；`o / ei / eng / chua / nou / shei` 在现代汉语里凑不出两个常用词，作为例外记录在 [words.test.ts](src/data/words.test.ts) 的 `RARE_BASES` 中。
- 添加词语：核心词加在 `words.ts` 的 `SEEDS`，为覆盖补充的词加在 [word-seeds-expansion.ts](src/data/word-seeds-expansion.ts)，拼音、音频 ID 自动生成。
- 词语内容由 [words.test.ts](src/data/words.test.ts) 校验：数量 ≥300、ID 与词语唯一、每个字对应合法基本音节、拼音由 `markTone` 生成，并用开发依赖 `pinyin-pro` 比对全部非轻声音节。
- 轻声音节不进入 `CHAR_BY_SYLLABLE`，因为单独朗读会被读回本调（[words.ts:412](src/data/words.ts#L412)）。
- 词语关的 `Attempt.syllableId` 是 `word_${word.id}_${i}`，不是音节 ID。

### 4.5 音频

- 清单优先：`public/audio/{syllableId}.mp3`、`public/audio/word_{id}.mp3`，清单在 [manifest.json](public/audio/manifest.json)。
- 清单中没有该文件、或 `audio.play()` 失败时：
  1. 有 `speechSynthesis` → 读汉字或带调拼音；
  2. 没有语音合成但有声调 → Web Audio 播放调型曲线。
- 当前清单列出 **1970** 条录音：770 个词全覆盖 + 1200 个可读单音节；由 [scripts/generate_audio.py](scripts/generate_audio.py) 用 edge-tts `zh-CN-XiaoxiaoNeural` 生成，总大小约 24 MB，每条 11232 字节 / 1.87 秒。
- 选字规则在 [audio-plan.ts](src/data/audio-plan.ts)：多音字改用首读音正确的单音字（30 条覆盖，如 `zang4 → 葬`、`zuan1 → 躜`、`zhang3 → 掌`、`gan1 → 柑`）；`AUDIO_SKIP` 里的 4 个声调（`dei:3`、`jue:3`、`li:1`、`ning:3`）找不到可用单音字，不生成录音，仍走语音合成，正式版需人工补录。`audio-plan.test.ts` 用 `pinyin-pro` 逐条校验选字首读音与目标音节一致，当前 1200 条选字全部是单音字（多音字 0 条）。
- 语音合成兜底用字与录音用字同源：`playSyllable` 先取 `audioTextFor`，取不到才退回 `characterFor`，最后读带调拼音，避免兜底时又读成多音字的常用调。
- 单音节汉字兜底是 1200 / 1608 有录音；其余 408 个带调组合没有录音（404 个大多是不存在的声调组合，如 `bán`、`fǒ`，加 4 个 `AUDIO_SKIP`），仍退回读汉字或带调拼音。
- 兜底表在 [single-char-fallbacks.ts](src/data/single-char-fallbacks.ts)，按基本音节记录 1–4 声的汉字；优先常用字与单音字，缺少时使用 GB2312 次常用字。`ti4` 按用户要求指定为"替"。
- 播放不等待 `ended`，不阻塞答题；单听语速偏慢时靠 `playbackRate` 加速。
- 质检：`npm run audio:check`（[scripts/check_tone_contours.py](scripts/check_tone_contours.py)）用 ffmpeg + 自相关 F0 提取每条录音的音高轨迹，按"一声平、二声升、三声最低、四声降"与同底音节两两比对。最后一轮覆盖 365 个底音，标出 58 项可疑、涉及 59 个文件，主要是个别一声收尾下降（`āi`、`wā`、`wāi`）和二声/三声起伏太浅（`lán/lǎn`、`yáng/yǎng`、`láng/lǎng`、`záo/zǎo`）。
- 人工复听：`npm run audio:review` 会把上述结果写成带原因的 [scripts/audio-review.json](scripts/audio-review.json)，并由 [scripts/build_audio_review.py](scripts/build_audio_review.py) 生成 [docs/audio-review.html](docs/audio-review.html)；页面按底音节分组，支持单条播放、四声连听、只连听可疑条、标记保留/重录与导出判定清单。用法见 §2.6；标记本身只存浏览器 localStorage，但 2026-11-06 的最终判定已交回仓库：32 条需重录写入 [scripts/audio-retake.txt](scripts/audio-retake.txt)，27 条保留记在 §7。
- 已实测：同一音节同一声调换不同同音字，合成音高轨迹完全一致，换字修不了轮廓；`zh-CN-XiaoyiNeural` 的一/二/三声更标准但四声下降明显变弱，混合音色会影响一致性，故不换；2026-11-06 再测 `-20%` / `+20%` 语速，8 条下降型一声的 span 没有一条改善（`w_o_1` −5.09 → −5.31 / −5.75）。轮廓类问题只能靠真人发音重录。
- 调型提示音、成功/错误音效均为 Web Audio 合成，不依赖外部资源。
- 离线缓存：Service Worker 会预缓存 `audio/manifest.json`；录音文件本身只有联网播放过一次后才进入缓存，未播放过的录音离线时仍走语音合成兜底。全量 24 MB 录音不适合整体预缓存。
- Service Worker 相关测试：[offline.test.ts](src/game/offline.test.ts) 覆盖注册时机与失败降级；[offline-sw.test.ts](src/game/offline-sw.test.ts) 在测试沙箱里执行 `public/sw.js`，覆盖 install/activate/fetch 策略。

---

## 5. 玩法与 AI 现状

### 5.1 三种模式

| 模式 | 题量 | 记录 `level` | 说明 |
| --- | --- | --- | --- |
| 单音节辨调 | 10 | 1 | 同音节四声选项，答错重试，3 次错误公布答案 |
| 词语辨调 | 8 组 | 2 | 每个音节一个声调按钮，含"轻"；全部选完统一判定 |
| 听音拼写 | 8 | 3 | 声母/介母/韵母/声调；零声母有"无声母"卡；整体认读用整卡 |

- 每日侦查：模式 1，5 题，`daily: true`；完成后当天禁用，重玩不重复计每日。
- 范围筛选：`all / simple / compound / nasal / triple / whole`，位于首页；词语关不受筛选影响。
- 答题节奏（[difficulty.ts](src/game/difficulty.ts)）：
  - 轻松：0.9x、显示调型曲线、不限时、不限重听。
  - 普通：1.0x、隐藏调型曲线、10 秒窗口、总共可播放 3 次（首播 + 重听 2 次）。
  - 困难：1.1x，其余同普通。
  - 计时从第一次点播放开始；每道题重置，答题后停止。超时后仍可继续选，但该题不计首答正确，结果页显示"超时后作答"。
- 答错可以无限重试，没有失败结算；错误选项会被禁用/标记，具体见 [screens/play/](src/screens/play/)。
- 每题积分（[score.ts](src/game/score.ts)）：首答正确 10 分；点过"提示"、答错过、或超过 10 秒后答对 5 分；三次错误公布答案记 0 分。重听本身不扣分。
- 本局得分写入 `RoundSummary.score`，结算页显示"本局得分 N 分"和"累计积分 M"；累计积分存于 `Progress.score`，首页统计区展示。
- 星级只按"题目是否首答全对"计算：≥90% 三星，≥70% 二星，≥50% 一星（[report.ts:105](src/game/report.ts#L105)）。积分不参与评星，也不影响案件解锁。
  - 词语题必须所有音节首答正确才算该题首答正确。

### 5.2 自适应

- 基本音节权重：`clamp(1 + 3 * errorRate - 0.7 * mastered, 0.3, 5)`（[adaptive.ts:101](src/game/adaptive.ts#L101)）。
- `errorRate` 取该音节最近 20 次记录；`mastered` 指最近 3 次都首答正确。
- 每轮约 30% 新音节配额（[adaptive.ts:106](src/game/adaptive.ts#L106)）。
- 具体声调权重：该音节最近 10 次中 `1 + 3 * errorRate`。
- 词语权重类似，按 `wordId` 最近 20 次计算。
- 易混对清单在需求文档里，但**没有单独权重加成**，目前只靠错误率自然加权。

### 5.3 NPC 提示

- 本地模板 [npc.ts:53](src/game/npc.ts#L53)：
  - `hintLevel 1/2`：复听、听开头/结尾、听调型走向，不公布声调。
  - `hintLevel 3`：公布"答案是 X 声"及调型描述。
- 请求 [npc.ts:129](src/game/npc.ts#L129)：2.5 秒超时；失败、非 2xx、输出非法都回退本地模板。
- 服务端 [npc.js:44](server/npc.js#L44) 校验：
  - `questionId` 1–80 字符；
  - `errorType ∈ {tone, initial, final, whole}`；
  - `hintLevel` 0–3 整数；
  - `tone` 0–4 整数。
- 服务端输出校验：`line` 2–60 字符，`emotion` / `highlight` 必须在枚举内。
- 缓存 key 是 `errorType:tone:hintLevel`，**不含 questionId**（有意为之，同一提示可复用）。
- 发给模型的用户提示只含错误类型、提示层级、声调名称与调型描述。
- **注意**：前端 2.5 秒就放弃，服务端却会等到 6 秒；用户已看到本地提示时，服务端可能仍在请求并写入缓存。不是 bug，但排查延迟时要知道。

### 5.4 进度与徽章

- localStorage key：`tone-detective-v1`（[progress.ts:26](src/game/progress.ts#L26)）。
- `Progress`：`attempts`、`badges`、`dailyCount`、`lastDaily`、`caseStars`、`score`。
- `score` 为累计积分，旧存档读取时默认 0，不需要升级 storage key；`addScore` 只接受正整数，非法值原样返回。
- `Attempt` 关键字段见 [progress.ts:3](src/game/progress.ts#L3)：`level`、`syllableId`、`base`、`initial`、`final`、`tone`、`chosenTone`、`chosenInitial?`、`chosenFinal?`、`wordId?`、`correctFirstTry`、`hintUsed`。
- 最多保留 5000 条记录。
- 徽章共 14 枚（[progress.ts:33](src/game/progress.ts#L33)）：
  - 成就徽章 5 枚：首次完成、单局三星、累计首答正确 10 题、每日完成 3 次、拼写首答正确 10 题。
  - 案件徽章 9 枚：每个案件一枚，id 为 `${caseId}_clear`，通关（至少 1 星）即发放；`loadProgress` 会按已有 `caseStars ≥ 1` 自动回填旧存档，不需要升级 storage key。
- 数据损坏或隐私模式写入失败时静默降级，不阻塞游戏。

### 5.5 家长中心

- 入口在首页右上角"家长"。
- 算术门禁：`6–9 × 6–9`，软性权限，不是账号安全。
- 报告内容：总正确率、各声调掌握度、易错声母/韵母 Top 5、声调混淆对、建议。
- 混淆对只统计模式 1（`level === 1`）的错选。
- 重置进度会直接清空 localStorage，**没有二次确认后端**，但 UI 有确认流程。

### 5.6 案件地图

- 定义在 [cases.ts](src/game/cases.ts)：主线 `case1–case6` 加专项 `special_a/b/c`，顺序固定，共 9 个案件。
- 出题池按 `Syllable.final` 与 `initial` 过滤：
  - 案件 1：单韵母 `a / o / e / i / u / ü`（排除整体认读）。
  - 案件 2–4：三组声母，限定单韵母。
  - 案件 5：复韵母与前鼻/后鼻以外的三拼复韵母（`ia / ua / uo / iao / uai` 等）。
  - 案件 6：鼻韵母及其三拼形式（`ian / iang / üan / uan / uang / iong` 等）。
  - 案件 1、5、6 的并集覆盖全部非整体认读音节；整体认读由专项 B 覆盖。
- 解锁：案件 1 默认开放；`caseN` 需要 `caseN-1` 至少 1 星。专项 A 依赖案件 4，专项 B 依赖案件 2，专项 C 依赖案件 6。
- 题量：主线与专项 A/B 各 10 题、模式 1；专项 C 为 8 题、模式 3（拼写），对应"三拼在案件 6 后启用"。
- 星级：与自由练习共用 `starsFor(rate)`；`Progress.caseStars` 记录历史最佳星级，0 星不写记录、不解锁下一案，也不发案件徽章。
- 首页卡片为 3 列网格，锁定案件禁用并显示"未解锁"与侦探剪影（`.case-silhouette`），已解锁显示 ★/☆ 与题量；360px 下不产生横向滚动。
- 首页徽章墙分为"侦查成就"5 枚与"案件徽章"9 枚两组，案件徽章以案件标题作为名称。
- 自由练习的三种模式与范围筛选仍然保留，不受案件解锁限制；词语关不参与案件地图。

### 5.7 离线缓存

- 注册入口：[src/game/offline.ts](src/game/offline.ts)，由 [src/main.tsx](src/main.tsx) 调用；只在 `import.meta.env.PROD` 为真时注册，URL 按 `document.baseURI` 相对解析（`./sw.js`），兼容子路径部署。
- `sw.js` 缓存名 `tone-detective-shell-v2`，前缀 `tone-detective-` 用于识别本项目的缓存。
- `audio/manifest.json` 单独处理：以 `{ cache: 'reload' }` 回源，成功则更新缓存，失败回退缓存副本，网络与缓存都没有时返回 `{"files":[]}`，保证清单变更后不会被旧缓存锁死。
- 安装（install）：拉取应用外壳 `./` 并缓存，再解析 HTML 中的同源 `src`/`href` 资源逐个缓存，同时尝试缓存 `audio/manifest.json`；单个资源失败不阻塞安装，完成后 `skipWaiting()`。
- 激活（activate）：删除同前缀的旧缓存（保留当前版本与其他站点缓存），然后 `clients.claim()`。
- 导航请求：网络优先，成功时刷新缓存的 `./`；失败时回退到缓存外壳，再回退到 `./index.html`，都没有则返回内置的中文离线提示页（503）。
- 静态资源：缓存优先，未命中再请求网络并把 200 响应写入缓存；失败返回 504。跨域、非 GET、`/api` 请求一律不拦截、不缓存。
- 离线时 NPC 请求自然失败，沿用既有 `npc.ts` 的本地提示兜底；练习记录仍写 localStorage。
- 局限：首次必须联网打开一次；录音文件只有联网播放过才进缓存（2026-11-06 容器实测：SW 接管后播放过的 `sh_a_1.mp3` / `h_a_2.mp3` 确实进入缓存，停服后仍可取到 `audio/mpeg`；未缓存的录音离线取回 504，回退语音合成）；修改缓存策略要手动提升 `CACHE_NAME`；已废弃的哈希资源会留在缓存里，依赖浏览器配额回收。
- 离线深链（`/parent` 这类）的回退只对 navigation 请求生效，用 `fetch()` 探会得到 504，见第 10 节第 46 条。

---

## 6. 服务端 API

### `POST /api/npc`

请求：
```json
{
  "questionId": "ma_1",
  "errorType": "tone",
  "hintLevel": 1,
  "tone": 2
}
```

成功响应：
```json
{
  "emotion": "think",
  "line": "先听开头，再判断声音是平、上扬、先降后升，还是一路下降。",
  "hintLevel": 1,
  "highlight": "replay_button"
}
```

状态码：
- `400 {"error":"invalid_context"}`：字段缺失或非法。
- `429 {"error":"rate_limited"}`：单 IP 超过 30 次/分钟。
- `503 {"error":"npc_not_configured"}`：没有 `MODELSCOPE_API_KEY`。
- `503 {"error":"npc_unavailable"}`：上游失败、超时或输出不合法。

### 其他

- `GET /api/health` → `{ ok: true, npc: 'configured' | 'fallback' }`。
- 静态文件来自 `dist/`；非 `/api` 路径回退 `dist/index.html`。
- 未构建时访问会返回 503 文本："前端尚未构建：请先运行 npm run build。"
- 限流是内存实现，多实例部署时每个实例独立计数。

---

## 7. 已验证

### 7.A 镜像重建与容器验收（2026-11-06，`tone-verify` 容器，7860→7861）

- `docker build` 成功（62 秒，镜像 `57128b6e9259`，172 MB），构建阶段实际重新执行了 `npm run build`：66 模块、`index-CbxqTpxE.js` 235.53 kB、`index-CQJbbACH.css` 21.48 kB，与本地 `npm run build` 的产物同名同哈希。
- 镜像内容核查：容器内 `dist/audio/*.mp3` 计数 1970；`/home/user/app` 下**没有** `.env`、`.env.example`、`docs`、`*.md`；`dist` 产物中 `grep MODELSCOPE_API_KEY` 无命中、`VITE_` 出现 0 次；运行用户 `node`（uid 1000）。
- HTTP 边界：`/api/health` → `200 {"ok":true,"npc":"fallback"}`；`/` 与 `/parent` → `200 text/html`；`/api/nope` → 404；合法 NPC 请求（无 Key）→ `503 npc_not_configured`，非法 context → `400 invalid_context`；连发 35 次 → 28 次 503 + 7 次 429（限流生效）。
- 缓存与安全头：`/sw.js` 与 `/audio/manifest.json` → `Cache-Control: no-cache`；`/assets/*.js` → `public, max-age=3600`；真实录音 `/audio/m_a_1.mp3` → `200 audio/mpeg` 11232 字节 + `public, max-age=3600`；响应头有 `nosniff`，**没有** `X-Frame-Options`（iframe 可嵌）。
- 容器构建的浏览器实测（同源，页面已被 SW 接管）：`navigator.serviceWorker.controller.state === 'activated'`，`tone-detective-shell-v2` 缓存外壳 + JS + CSS + 音频清单；首页 9 张案件卡（仅案件 1 开放）；案件 1 十题走通并结算。前 5 题里有 3 题实际请求 mp3（`sh_a_1` / `h_a_2` / `n_i_2`），`pǎ`、`sǔ` 因清单内确无该文件（`p_a_3.mp3` / `s_u_3.mp3` 均为 false）而回退语音合成——属 §4.5 记录的正常路径，不是缺陷。结算页 20% / 本局 50 分 / 累计 50 分，`attempts` 10 条，只发 `first_case`，`caseStars` 保持空且案件 2 未解锁（0 星不解锁的负路径在容器中成立）。
- 旧存档回填在容器中成立：写入 `{case1:3}` 重载后，案件 1 显示 ★★★、案件 2 变开放、7 张锁定卡各有剪影，等级"正式侦探 · 再获得 5 枚徽章升级"（即合并后 2 枚 = `first_case` + 回填的 `case1_clear`）。
- 录音确实会进入 SW 缓存：SW 接管后 `fetch('/audio/sh_a_1.mp3')` 播放一次，缓存里出现该 URL（`audio/mpeg` 11232 字节），离线再取仍成功——§4.5"播放过一次才进缓存"的说法在容器构建上实测吻合。
- 停服离线验收（`docker stop tone-verify`，curl 确认端口拒连）：重载 `/` 与深链 `/parent` 均由 SW 提供缓存外壳，应用正常渲染、进度仍在；离线答一题时未缓存的 `f_a_4.mp3` 取回 504 → 回退语音合成读"珐"，答错后 NPC 用本地模板并朗读；`fetch('/api/npc')` 抛 `TypeError` → 走 `npc.ts` 本地兜底，无白屏。
- 验收结束后已清理：容器已 `docker start` 恢复健康；浏览器里写入的测试存档 `tone-detective-v1` 已删除，缓存中新增的 mp3 已删除，仅保留外壳四项。
- **本节未验证**：真机与 airplane-mode 断网（这里是停服务端）、iOS Safari / 微信内置浏览器的 SW 与自动播放、真实指针点击与截图观感（交互由脚本驱动，窗口不可见）、录音听感。
- 新发现两个坑，记入第 10 节第 45、46 条：SPA 回退会把缺失的 `/audio/*.mp3` 变成 200 HTML 并被 SW 当录音缓存；`fetch()` 发的不是 navigation 请求，不能用它验离线深链。
- 注：上一轮（11-05）的两次重建都在录音生成之前，基线 27 文件 / 210 测试；本节这次是当前源码（31 文件 / 239 测试 + 1970 条录音）的重建，上线前不必再为"录音没进镜像"重建。

### 7.B1 32 条重录清单删文件 + 重新生成（2026-11-06，本次任务）

- 用户按流程交回 59 条判定导出（32 重录 / 27 保留），并明确要「按重录清单删文件走 audio:plan && audio:gen」。已执行：
  1. 按 [scripts/audio-retake.txt](scripts/audio-retake.txt) 删除 `public/audio/` 下 32 个 mp3（1970 → 1938，逐一核对无缺失）。
  2. `npm run audio:plan`：重导出 `scripts/audio-plan.json`（1970 条 = 770 词 + 1200 单音节，与删文件前一致，词库/选字未变）。
  3. `npm run audio:gen`：`generated 32 / cached 1938 / failed 0 / manifest 1970`，32 条已补回，`public/audio` 回到 1970 条，`manifest.json` 与磁盘一致。
  4. 逐个核对 32 条均在磁盘、各 11232 字节（≥500 通过），`server/audio-manifest.test.js` 5 个测试通过。
- **重要提醒（§10.49）**：这 32 条是 edge-tts 重新合成的，**声调轮廓与听感不变**（换字/换音色/换语速都实测修不了轮廓）；等价的真人替换（§9 P0 选项①）尚未发生。删除 + `audio:plan && audio:gen` 只恢复文件完整性，不是把轮廓修好。
- **既有红灯（与本次音频任务无关，未改动，属 case-stories 功能遗留 WIP）**：
  - `npm run build` 失败：`src/game/case-stories.test.ts` 有 2 个 TS 错误——第 31 行 `TS2531 Object is possibly 'null'`、第 68 行 `TS2345 'nope' 不能赋给 CaseId|null|undefined`（`clueProgress('nope',…)` 传了字符串字面量）。
  - `npm test` 1 个失败：`src/screens/Result.test.tsx`「closes the case with every clue card when the round is a case」找不到「结案 · 案件 1」。根因：[Result.tsx](src/screens/Result.tsx) import 了 `CaseClosing / CASE_BY_ID / storyFor / cluesEarned`，但 JSX 里**从未渲染 `<CaseClosing>`**，案件结案区块还没接完（`CaseClosing.test.tsx`、`CaseBrief.test.tsx` 本身是绿的）。
  - 以上两项在进场前已存在，本次仅删/重生 32 个 mp3 + 刷新 plan/manifest，未触碰 `case-stories.ts` / `Result.tsx`。是否修需用户拍板，不并进音频任务。

### 7.B 人工复听判定（2026-11-06，用户听完交回导出清单）

- 59 条判定完毕：**需重录 32 / 判定保留 27 / 待判定 0**，与报告文件集合逐项对上（32+27=59，无缺无多）。
- 需重录的分布：一声 19 条（`flat-tone`，全部落在这里，含 10 条零声母 `zero_*_1`）、二声 8 条、四声 3 条、三声 2 条。保留的 27 条：`ch_ou_4 f_an_2 f_eng_2 h_ui_2 k_ui_2 l_an_2 l_an_3 l_iang_2 l_uan_2 m_an_2 m_ao_4 m_ian_2 m_o_4 n_an_2 n_ian_2 n_ong_2 q_van_2 t_iao_4 t_uan_2 t_un_2 t_uo_2 w_a_4 w_ai_4 w_an_2 y_ang_2 y_ang_3 y_ou_4`——即脚本标得最响的二声"起伏太浅"和 `l_an/l_ang` 同读组大多被耳朵放过，而一声收尾下降几乎全被判死刑。
- 清单已入库 [scripts/audio-retake.txt](scripts/audio-retake.txt)（32 行文件名 + 说明头），已用 `resolve_only()` 校验：32 条全部命中计划且全部在磁盘上，可直接作为 `generate_audio.py --only` 的输入。
- 判定之后的补充实测（不改动成品录音）：把 `w_o_1 / zero_o_1 / h_eng_1 / d_i_1 / g_a_1 / w_ai_1 / zero_ai_1 / w_a_1` 在临时目录里用 `-20%`、`+20%` 语速重新合成并跑同一套 F0 检查，斜率没有一条变好；结论与第 10 节第 43、49 条一致——轮廓问题不在合成参数里。
- 另一条被否决的捷径：把一声尾部截掉确实能让脚本判成"平"（保留 voiced 的 75% 时这 19 条全过 `flat-tone`），但那 25% 的 RMS 与整段相当（0.83–1.54 倍），是带音的收音而不是静音，截掉会把 `hēng / wō` 这类鼻音、圆唇韵尾听感切没，**不采用**。
- `--only` 的行为本轮补测：列表命中 0 条时退出码 1 且不发起合成（真实运行），部分命中时打印 `skipped, not in plan` 后继续（打桩合成验证，未发起真实请求）；`public/audio` 的 1970 个文件与 `manifest.json`（mtime 仍为 2026-11-05 22:36）全程未被改动。
- **仍未做**：真人替换那 32 个 mp3。替换时保持文件名不变，然后跑 `npm test`（`server/audio-manifest.test.js` 校验清单与磁盘）与 `npm run audio:review` 复测。

### 7.C 验收明细归档（2026-11-05 及更早、2026-11-06 复听工具）

明细见 [docs/验收记录-2026-11-05.md](docs/验收记录-2026-11-05.md)：31 文件 / 239 测试的分组清单、构建产物体积、词库与兜底字审计、拆分回归、案件地图与徽章实测、两轮 Docker 验收、各端口浏览器实测（难度计时 / 连击 / 等级 / 升档 / NPC 语音）、积分制、录音生成与 F0 质检。其中仍未消除的风险已在 §7「尚未验证」与本文件 §10 保留。

- 2026-11-06 复听工具的两轮验收明细（`--report` 的原因字段与 `groups`、`build_audio_review.py` 与 `docs/audio-review.html` 的浏览器实测、全量与快速复检口径一致、`generate_audio.py --only` 的临时目录验证）已归档到 [docs/验收记录-2026-11-06.md](docs/验收记录-2026-11-06.md)；本文件只保留 §7.B 的判定结果与下方未验证项。

### 7.D 声调冒险启动修复实测（2026-11-07）

- 现象：进入「声调冒险」后画布一直停在「加载闯关画布…」。控制台报 `TypeError: Cannot read properties of undefined (reading 'spawn')`，栈顶在 `PlatformerScene.init`。
- 根因与修复见 §0 / §12：场景改在 `callbacks.postBoot` 用 `scene.add(key, Scene, true, data)` 挂载，data 才能进 `init`；另加失败提示 + 重试，并把画布改成 400×520 / 容器同比例。
- 生产构建（`dist` 已用新产物覆盖）用 headless Edge 实测：画布渲染玩家/浮台/金币、无 console 报错；方向键左右移动、空格跳跃生效；走进 g1 门弹出「听 ma 是哪一声」+ 四张声调卡，答对后门消失、角色解冻；360px 与 390px 宽度下 `document.documentElement.scrollWidth === window.innerWidth`（无横向滚动）。
- 测试：新增 `src/screens/adventure/Adventure.test.tsx`（3 用例，先失败后通过；后续又补 2 个通关/失败用例，见下）；全量 38 文件 / 310 测试通过。
- **门判定区（2026-11-07，同批）**：`gateTriggerRect` 把门判定区向上延伸 100px（跳跃最高点约离地 92px），跳跃穿过门也会弹出答题；3 个用例先红后绿——覆盖门本身、覆盖跳跃最高点（同时断言原始 44px 矩形**不**覆盖，证明这段延伸是必要的）、够不到上方浮台。修完在 headless 里从出生点跑到终点旗，**首次通关**：100%、3 星、本局 40 分、`attempts` 3 条（`ma_2/ba_4/la_1`，均 firstTry）、徽章 `first_case` + `three_star`、`score` 40 全部落盘。
- **同批修的另外三处（2026-11-07）**：
  1. 答对后门只隐藏了外框和判定区，**内层深色矩形与「听音开门」文字仍留在画面**——`PlatformerScene` 新增 `gateDeco` 记录内层与文字，`openGate` 一起隐藏（生产构建截图确认门完全消失）。
  2. 掉坑重生点原来就是"掉下去前的最后一帧位置"，也就是平台边缘，孩子还按着方向键就会连着掉、**3 秒内血尽**。新增纯函数 `safeRespawnPoint`（`src/game/platform.ts`，5 个用例先红后绿）：没有落点回出生点、站在平台上时从边缘内收 24px、浮台同理、不支撑的位置原样返回；`respawnToSafe` 顺带清零 `moveDir`，掉下去会先停住。
  3. `stepPlayer` 掉坑时又调了一次 `this.respawnToSafe()`，在血尽（React 已 `freeze()`）之后会把 `frozen` 重新置回 false，死亡画面其实没冻住；已删掉场景侧这次调用，重生只由 React 决定。
  - 实测：生产构建里故意走进缺口，血量 3→2、角色停在平台内侧、2.5 秒后仍是 2 血，不再连环掉。
- 本机环境备注：Node 26 自带实验性全局 `localStorage` 会盖住 jsdom，`npm test` 里 `src/App.test.tsx` 6 个用例会因 `localStorage` 为 `undefined` 失败；加 `NODE_OPTIONS=--localstorage-file=<临时文件>` 后全绿。这是环境问题，未改代码。

**尚未验证：**
- 声调冒险的**手感**：跳跃高度/节奏、踩怪反弹、受伤无敌帧在真机上是否舒服；自动化只证明"能通关"，不证明"好玩"。
- 难度曲线：3 只小怪 vs 3 点血，纯走路会连吃 3 下血尽，必须靠跳跃躲或踩怪；自动脚本全程跳跃可 0 伤害通关，真人（尤其 5–8 岁）体感待试玩。
- 虚拟按键（触屏）下的操作手感；本轮全部用键盘验证。
- 真实 ModelScope Key 与真实模型输出质量。
- 魔搭创空间实际上传与公网访问（本机镜像已在 2026-11-06 用含录音的源码重建并通过容器验收，见 §7.A；上传后仍需在公网 HTTPS 下复核 SW 激活与首次加载耗时）。
- 真机与微信/iOS 内置浏览器下的实际断点观感（断点截图已用 iframe 尺寸模拟完成，见第 7 节；真机仍未测）。
- iOS Safari、微信内置浏览器的语音合成与自动播放策略。
- 真实录音在真机/耳机下的音量一致性、语速与自然度；本机只验证了文件加载与实际播放，听感未验收。
- 59 条可疑录音的**听感判定已完成**（2026-11-06：32 需重录 / 27 保留，见 §7）。那 32 条已按 §7.B1 删除后用 edge-tts 重新合成补回，**轮廓与听感不变**（§10.49）：一声收尾下降（`wā / wō / wū / ēng` 一类）在真实答题里到底会不会让孩子误判成四声，仍然只有脚本值和"一个人说不好听"，没有对照听测；换语速已实测无效，真人替换、或接受现状并在参赛说明里写明，都还没定。
- NPC 语音在真实设备上的发声、音色、音量；headless 浏览器只能确认调用时机与朗读文本；NPC 语音与题目录音切换的实际听感同样未听。
- 408 个没有录音的带调组合（4 个 `AUDIO_SKIP` + 404 个无汉字音节）在真实设备上的合成读音；`děi` 可能被读成 `dé`。容器里已实测这类音节的回退会被触发（`pǎ / sǔ / fà`），但真实发声未听。
- 离线缓存在**真机 airplane-mode**、iOS Safari / 微信内置浏览器、Service Worker 更新替换流程下的表现；本机已用"停掉服务端"的方式在容器构建中验证过重载、深链、答题、录音缓存命中与未命中回退（见 §7.A），但那不是设备断网，也不是 HTTPS。
- 自动化测试缺口：真实语音、真机与部署后环境无法在本机自动验证；纯视觉断点仍依赖人工检查。

---

## 8. 需求文档 vs 当前实现（重要）

需求文档里的验收标准**并非全部完成**。下一次接手不要默认"文档写了就等于做了"。

| 需求 | 当前实现 | 状态 |
| --- | --- | --- |
| 案件 1–6 + 专项 A/B/C 的案件地图与解锁 | 首页 3 列案件卡片；主线 1–6 + 专项 A/B/C，前一案 ≥1 星解锁下一案，专项按案件 2/4/6 解锁；未解锁卡片显示侦探剪影 | 已完成 |
| 难度档位（0.9x/1.0x/1.1x、简单档显示调型曲线、掌握后升级） | 三档语速与曲线；当前档位近期正确率达标时首页提示并一键升档（只升不降）；困难档拼写强制含易混声母 | 已完成 |
| 每题 10 秒作答窗口、最多重听 2 次 | 首播后启动 10 秒窗口，超时不计首答正确；普通/困难档总共可播放 3 次，轻松档不限 | 已完成 |
| 拖拽声母/韵母/声调卡片 | 点击卡片选择，不是拖拽；功能等价但交互不同 | 实现方式不同 |
| 词库 ≥300 词、每个目标音节 ≥2 个词 | 770 词；396 / 402 个基本音节各关联 ≥2 个不同词；`o / ei / eng / chua / nou / shei` 作为无常用词的例外记录 | 已完成（6 个例外音节） |
| 首答 10 分 / 提示后 5 分的积分 | 每题首答 10 分、提示/重试/超时后答对 5 分、公布答案 0 分；结算页显示本局得分，首页显示累计积分；星级仍按首答正确率计算 | 已完成（评星口径未改为按积分） |
| 侦探等级 / 侦探帽升级 | 按 14 枚徽章（5 枚成就 + 9 枚案件）分 4 级（1/7/14 枚升级），首页显示等级与升级差几枚徽章，调调换帽；纯本地、无付费 | 已完成 |
| NPC 语音 | 气泡台词出现后通过 `speechSynthesis` 朗读，与题目音频互斥；本地兜底不朗读 | 已完成（真机发声未验证） |
| 连击 3 题 NPC 欢呼 | 首答连对 2 题起显示"连对 N 题"，每 3 题触发一次 NPC 欢呼；答错/超时清零 | 已完成 |
| 断网时已缓存案件可玩 | Service Worker 预缓存应用外壳、JS、CSS 与音频清单；导航网络优先回退缓存，静态资源缓存优先，`/api` 不缓存；首次联网打开后断网重载可进入案件并答题 | 已完成（真机断网未验证） |
| 三拼在"案件 6 后"启用 | 专项 C 在案件 6 后解锁并使用听音拼写；自由练习的"三拼"筛选仍可直接选 | 部分完成 |
| 真实录音音频 | 1970 条 edge-tts 录音覆盖全部 770 个词与 1200 个可读单音节；无录音的 408 个组合仍走语音合成 | 已完成（真机听感未验收） |
| LLM 动态提示 | 代码已接入，但只用 mock 验证过 | 未联调 |
| 案件地图、星级、徽章、每日侦查（MVP 列表） | 案件地图、星级、徽章（9 枚案件专属徽章 + 5 枚成就）、每日均有；未解锁案件显示剪影 | 已完成 |
| 单文件不超过 700 行（AGENTS.md） | 已完成拆分；2026-11-06 实测最大为 `src/styles/home.css` 564 行、`src/styles/play.css` 508 行，全部低于 600 行预警线（AGENTS.md 第 3 节表里写的 556 行是 11-05 的快照，已略旧） | 达标 |

案件地图已补齐剪影与案件专属徽章，离线缓存已接入并完成停服重载验证，真实录音已生成并在浏览器中实际播放，比赛版的对齐重点转为：真实模型联调、魔搭实际上传、真机试听。词库已扩到 770 个常用词并做到 396 / 402 个基本音节各有至少 2 个词，剩余 6 个音节（`o / ei / eng / chua / nou / shei`）没有两个常用词，需在 README/参赛说明中如实说明。积分已接入，但评星仍按首答正确率而非积分；其余未对齐项还有"拖拽卡片"交互方式。不要声称"完全按需求文档完成"。

---

## 9. 下一步建议（按优先级）

### P0 用户侧，不能替用户做

- 在小红书发布公开参赛帖（游戏创意、核心玩法、AI 工具、预期呈现）。
- 在比赛官网提交帖子链接与作品信息。
- 早期生成的参赛帖文案、100 字作品简介**只存在于历史对话，仓库里没有对应文件**；需要原文时向用户索取，或检索历史会话，不要凭空重写。
- 复听那 59 条已完成（2026-11-06 交回判定：32 需重录 / 27 保留，清单在 [scripts/audio-retake.txt](scripts/audio-retake.txt)）。**那 32 条已按 §7.B1 删除并用 `audio:plan && audio:gen` 重生补回（edge-tts，轮廓不变，§10.49）**。**接下来要用户定的仍是那 32 条最终怎么处理**，三选一：① 真人发那 32 个音节，文件名保持不变替换 `public/audio/*.mp3`，然后跑 `npm test` + `npm run audio:review`；② 接受现状，在参赛说明里写明个别一声录音收尾略降；③ 把这 32 条从 `manifest.json` 与磁盘移除，改走浏览器语音合成兜底（设备音色不可控，Windows/安卓通常调值更准，但没在本机听过，属未验证）。定向重录 `--only` 已确认修不了轮廓，不要为此重跑合成。

比赛时间（按部署文档记录，最终以官网为准）：
- 报名：11.02–12.01 12:00
- 提交截止：12.01 18:00
- 评审：12.02–12.06
- 结果：12.07

### P1 上线前必须补

1. 继续扩展自动化测试：
   - 页面、三关、纯逻辑与 HTTP 主路径均已覆盖；剩余为真实语音/真机/部署后环境；
   - 新逻辑与 bug 修复继续按 AGENTS.md 的 TDD 流程先失败后实现。
2. 用真实 `MODELSCOPE_API_KEY` 联调 `/api/npc`，检查延迟、中文质量、是否泄题（唯一无法在本机完成的关键项）。
3. 在魔搭创空间实际上传镜像并按平台要求启动，确认公网 iframe 嵌入。**镜像侧已就绪**：2026-11-06 用含 1970 条录音的当前源码重建（`57128b6e9259`，172 MB，`dist` 23.5 MB，仍在部署文档建议的音频 ≤30 MB 内）并通过容器验收（见 §7.A），上线前不必再重建。剩下的都是平台侧：上传后在公网 HTTPS 下确认 Service Worker 已激活、做一次真实断网重载、记录首次加载耗时（172 MB 镜像的冷启动与 24 MB 静态资源首屏值得实测一次）。
4. 录音已生成（2026-11-05）：`npm run audio:plan && npm run audio:gen` 产出 1970 条，覆盖 770 个词与 1200 个可读单音节；声调轮廓脚本自动复核后仍有 59 个文件标记可疑（58 项检查）。**这 59 条已于 2026-11-06 全部人工判定完毕：32 需重录 / 27 保留**，需重录清单存在 [scripts/audio-retake.txt](scripts/audio-retake.txt)，保留名单见 §7。已实测换同音字、换音色、换语速都改不了轮廓（第 10 节第 43、49 条），所以这 32 条只能真人替换或按现状交付，不要指望重跑合成；改词库或选字后仍需重新生成（`server/audio-manifest.test.js` 会拦截清单与磁盘不一致）。复听入口：`npm run audio:review` 后打开 `docs/audio-review.html`（用法 §2.6）。
5. 案件地图已完成（2026-11-05）：`cases.ts` + `CaseMap` + `Progress.caseStars`，按 `final` / `initial` 组池，前一案 ≥1 星解锁下一案，专项按案件 2/4/6 解锁；案件剪影与案件专属徽章也已完成。

拆分工作（原 P1 第 1 项）已于 2026-11-05 完成：`Play.tsx` 拆为 `screens/play/` 下三个关卡与共享组件，`styles.css` 拆为 `styles/` 下六个模块；只移动代码，未改行为，构建与浏览器回归均通过。

### P2 打磨

- 词库覆盖已完成：770 个词，396 / 402 个基本音节各至少 2 个词；剩余 6 个例外音节不再继续硬凑。后续如需增加，优先补充生活主题和常用字，而不是继续堆生僻词。
- 难度档位已完成语速、曲线、10 秒窗口、重听限制、掌握后升档提示与困难档易混声母干扰项。
- NPC 语音已完成：`speakNpc` + `NpcBubble`，与题目音频互斥；剩余为真机听感验收。
- 连击反馈、侦探等级/帽子、案件地图已完成；剩余打磨项见下。
- 积分制已完成（2026-11-05）：每题 10/5/0 分、结算页本局得分、首页累计积分。需求文档写的是"计分仅用于星级"，当前星级仍只按首答正确率，若要把评星改为按积分（会降低案件解锁难度），需先与用户确认。
- 案件专属徽章与未解锁剪影已于 2026-11-05 完成：9 枚案件徽章、旧存档回填、锁定卡片剪影；后续只需按视觉反馈微调剪影位置与透明度。
- 案件地图当前是 3 列网格而非横向滑动卡片；若要改回横向滑动，需先调整 AGENTS.md 的 360px 验收条款。
- 人工复听已完成（2026-11-06）：59 条判定为 32 需重录 / 27 保留，需重录清单在 [scripts/audio-retake.txt](scripts/audio-retake.txt)。剩下的不是工具活，是要用户拍板那 32 条走哪条路（真人替换 / 接受现状 / 退回语音合成），见 §9 P0；`--only` 定向重录只适用于"读错调"那一类，不要用来交差。
- §7.C 的验收明细已分两份归档：[docs/验收记录-2026-11-05.md](docs/验收记录-2026-11-05.md)（11-05 及更早）与 [docs/验收记录-2026-11-06.md](docs/验收记录-2026-11-06.md)（11-06 复听工具与 `--only` 那两轮），本文件只留结论与未验证项，归档后为 665 行。以后再有整日的验收明细，按同样方式归档，不要把它堆回本文件。
- 离线缓存已完成基础版（2026-11-05）：生产构建预缓存外壳与静态资源，断网可进入已缓存案件；2026-11-06 在容器构建里补验了"停服重载 + 深链 + 答题 + 录音缓存命中/未命中回退"（见 §7.A）；剩余打磨为真机断网验收、iOS/微信兼容、SW 更新替换流程与录音文件的离线预取策略。
- 可选的小硬化（当前不可达，未做）：给带扩展名的静态路径（`/assets/*`、`/audio/*.mp3`）在 SPA 回退处直接返回 404，避免缺失文件被 Service Worker 缓存成 HTML（见第 10 节第 45 条）。真要做时按 TDD 先在 `server/app.test.js` 补失败用例，并提升 `CACHE_NAME`。
- 真机回归：iOS Safari、微信内置浏览器；375×667、390×844、350px 已用 iframe 尺寸模拟截图（见第 7 节），真机只需复核观感与滚动条差异。

---

## 10. 已知坑与注意事项

1. **本机 `node` 不在默认 PATH**，先 `export PATH="/d/dev/nodejs:$PATH"`。
2. **7860 可能被别的服务占用**。曾出现访问 7860 返回 `{"detail":"未登录或登录已过期"}`，那是另一个服务，不是本项目。本地用 `PORT=4344` 验证。
3. **Vite 代理写死 7860**。服务端换端口时，NPC 会静默回退本地提示，看起来"AI 没生效"。
4. **无 Key 时 503 是预期**，不要为了消除控制台报错而在前端吞掉错误或伪造成功。
5. **`speechSynthesis` 的拼音发音不可靠**。真实录音已覆盖 1200 个可读单音节与全部词语，但 408 个无录音组合（404 个没有可用汉字的组合 + `AUDIO_SKIP` 里主动跳过的 `děi / juě / lī / nǐng`）仍走合成，不同设备音色/声调差异很大；不要把合成兜底当成与录音等价。兜底朗读的字取自 `audioTextFor`，与录音用字一致，不会再退回到多音字。
6. **标调不要绕过 `markTone`**。`iu` 标在 `u`、`ui` 标在 `i`，手写容易错。
7. **整体认读题的声调不能丢**。`spellComplete` / `spellText` / `spellCorrect` 都要求声调（[spell.ts:27](src/game/spell.ts#L27)）；改这块要回归 `yin + 一声` 应判错。
8. **词语关的 `syllableId` 是 `word_${id}_${i}`**，不是音节 ID；统计/报告若按音节聚合，要用 `base` 而不是 `syllableId`。
9. **localStorage schema 没有迁移层**。`Progress.caseStars` 是新增必填字段，`loadProgress` 对旧数据补 `{}`，所以没有升级 key；改 `Attempt` 字段或其它结构时，要么兼容旧数据，要么把 key 升到 `tone-detective-v2`。
10. **`.gitignore` 已放行 `.env.example`**（2026-11-07：`.env.*` 会把 `.env.example` 一起忽略，已加 `!.env.example`；同时忽略 `.agnes/` 与 Windows 的 `NUL` 垃圾文件）。仓库已在同日完成首次提交 `26366ac`（2108 文件 / 25227 行），此前所有"未初始化 git"的描述均已过期。
11. **NPC 缓存 key 不含 questionId**，相同错误类型/声调/层级会复用同一句话；如果需要按题多样化，改 key 或加随机温度。
12. **限流是内存计数**，重启即清零；多实例部署不共享。
13. **`dist/` 是构建产物**，`.gitignore` 已忽略；部署时必须在容器内重新构建或先本地构建。
14. **文档中的 402/1608 是硬编码**，如果改 `VALID_SYLLABLES`，同步改 `docs/` 里的数字和 README 的覆盖描述。
15. **没有 URL 路由**，页面状态在 `App.tsx` 内存里；刷新会回到首页，但 localStorage 进度保留。这是现状，不是 bug。
16. **拆分后的边界**：`src/screens/Play.tsx` 只负责生成题目与分发；三种关卡逻辑分别在 `screens/play/*Round.tsx`，拼写纯函数在 `game/spell.ts`。改样式时按页面改对应 `styles/*.css`，不要重新合并回单文件。
17. **测试相关**：`server/npc.test.js` 不在 `tsconfig` include 内，`npm run build` 不会检查它；运行 NPC 失败用例时 stderr 出现的 `[npc] fallback:` 是预期日志，不要为消除日志去吞错误。测试中的随机与时间必须 mock，否则不可重复。
18. **服务端测试只 import `server/app.js`**，不要 import `server/index.js`，后者会真的监听端口。限流计数存在 `createApp()` 内部，测试限流时每次新建 app，避免用例互相影响。
19. **Docker Hub 拉取可能长时间卡住**：本机曾停在 `Copying blob` 数分钟无进展。可先从 `docker.m.daocloud.io/library/node:20-alpine` 拉取，再 `docker tag docker.m.daocloud.io/library/node:20-alpine node:20-alpine`，然后正常 `docker build`；不要为此修改 Dockerfile 的官方基础镜像。
20. **Podman 机器默认 2 GiB 内存**，构建能完成但较慢；`docker build` 放在后台跑并观察日志，不要用默认短超时误判失败。
21. **10 秒窗口从第一次播放开始**，不是题目一出现就开始；超时只影响"首答正确"统计，不强制公布答案、不结束本局，孩子仍可继续选。改这块时同步 `useListenSession.ts` 与三关的 `timedOut` 写入。
22. **播放与慢速按钮共用重听次数**，普通/困难档总共 3 次（首播 + 重听 2 次）；轻松档不限。`playWord` 的语速由档位传入，默认仍是 0.9。
23. **连击只在首答正确时累加**；答错或超时立即清零，跨题保留、换局重置。顶部从 2 连起显示"连对 N 题"，每 3 连触发一次 NPC 欢呼；提示本身不清零，但提示后答错仍会清零。
24. **升档建议只看当前档位、只升不降**：`Attempt.difficulty` 是可选字段，旧记录没有该字段时会被建议逻辑忽略（不影响读取，无需升级 storage key）；阈值在 `upgrade.ts`（轻松 10 题/80%，普通 16 题/85%，只取最近 20 条）。不要改成读取全部历史，否则轻松档的高分会误推困难档。
25. **NPC 语音与题目音频互斥**：`speakNpc` 会先取消 `speechSynthesis` 并暂停正在播放的题目音频；`playFile` / `playToneContour` 开始时会 `cancelSpeech()`。改音频播放路径时要保留这两个方向，否则会出现 NPC 与题目同时说话。`NpcBubble` 的朗读延迟是 350ms，用于合并本地提示→远程结果的替换；不要去掉延迟或改成朗读兜底文案。NPC 台词本身仍是 `speechSynthesis`，与题目录音的音色不同，真机听感尚未验收。
26. **新增词语必须过 `pinyin-pro` 参考读音**：多音字会按参考库读法校验，例如 一定→`yí dìng`、一层→`yì céng`、谁→`shuí`、油炸→`yóu zhà`、切开→`qiè kāi`。不要为凑音节写入与参考库冲突的读音；`shei` 因此列入例外。词库保持双音节，四字词会改变词语关布局。
27. **`characterFor` 只取该音节出现过的第一个汉字，单念可能是另一个音**。例如 `zang4` 取"藏"（单念 `cáng`）、`zuan1` 取"钻"（单念 `zuàn`）、`zhang3` 取"长"（单念 `cháng`）；词语关朗读整个词没问题，只有语音合成兜底时会读错调。录音选字在 [audio-plan.ts](src/data/audio-plan.ts) 用 16 条单音字覆盖（`zang4 → 葬`、`zhang3 → 掌` 等）修掉了这批风险，新增词语后先跑 `audio-plan` 测试再看是否要加覆盖。完整风险清单见 §4.5 与 §7，不要靠手写声调或改 `markTone` 绕过。
28. **案件出题池按韵母集合硬编码**：`cases.ts` 里的 `SIMPLE_FINALS / COMPOUND_FINALS / NASAL_FINALS` 必须覆盖 `VALID_SYLLABLES` 用到的全部韵母。新增基本音节时同步更新这三组，并跑 `cases` 的"主权覆盖"测试，否则新音节只在自由练习出现、永远不进案件。
29. **`caseId` 会覆盖 `filter`**：`buildRound` 检测到案件时直接使用案件池，忽略范围筛选；不要给案件同时传一个有意义的 `filter`，也不要把专项 C 强制改成模式 1（它按 `CaseDef.mode` 使用拼写关）。
30. **案件解锁要求至少 1 星**（首答正确率 ≥50%），0 星完成不解锁下一案；`recordCaseStars` 只保留历史最佳，忽略 0 与大于 3 的值。专项 A/B/C 分别依赖案件 4/2/6，不要改成按顺序解锁。
31. **案件地图是 3 列网格，不是横向滚动卡片**：为了满足"360px 下只有 `.chip-row` / `.sample-row` 可横向滚动"的验收条款，案件卡片不设 `overflow-x`。若要改回横向滑动，先改 AGENTS.md 的验收条款并复测 360px。
32. **词库无对应词时读显式汉字兜底**：兜底表在 `src/data/single-char-fallbacks.ts`，按基本音节记录 1–4 声，`characterFor` 只在该音节没有词库汉字时使用。新增或修改条目必须过 `single-char-fallbacks` 的首读音校验（`pinyin-pro` 第一个读音必须等于目标音节），并优先选单音字；多音字只在无单音字可选时使用。不要再改回直接朗读带调拼音，浏览器会按英文字母读。
33. **徽章总数与等级阈值联动**：当前共 14 枚（5 成就 + 9 案件），`level.ts` 的 1/7/14 阈值是硬编码；新增或删除案件/徽章时必须同步改阈值，`level` 测试会校验顶级阈值等于 `BADGES.length`。案件徽章 id 固定为 `${caseId}_clear`，`loadProgress` 会按 `caseStars ≥ 1` 回填，不需要升级 storage key；不要改成按每次结算"重新发一遍"，否则会丢失历史通关记录。
34. **Service Worker 只在生产构建注册**：入口是 `src/game/offline.ts`，用 `import.meta.env.PROD` 判断，开发服务器不注册，避免缓存干扰热更新；任何组件都不要直接调用 `navigator.serviceWorker.register`。注册 URL 按 `document.baseURI` 相对解析，兼容子路径部署，但首次访问的页面 URL 不能是"无斜杠的子路径"（应用其他静态资源同样受此限制）。
35. **`/api` 永不进入 Service Worker 缓存**：`public/sw.js` 在 fetch 阶段直接放行 `/api`、跨域与非 GET 请求；NPC 失败时靠 `src/game/npc.ts` 的本地提示兜底，不要把 API 响应写进缓存，否则会串提示、也可能缓存错误状态。
36. **修改 SW 缓存策略必须提升 `CACHE_NAME`**：当前是 `tone-detective-shell-v2`，激活时只清理同前缀的旧缓存；不提升版本会让已安装的浏览器继续用旧策略。`sw.js` 由服务端以 `Cache-Control: no-cache` 返回（`server/app.js`），不要改回静态长缓存。录音文件只有联网播放过才进缓存，离线预取全部音频会显著增大缓存体积，需单独立项。
37. **SW 测试方式**：`src/game/offline-sw.test.ts` 通过 `?raw` 读取 `public/sw.js`，在测试沙箱里注入假的 `self` / `caches` / `fetch` / `Response` 后执行，不启动真实浏览器；改动 `public/sw.js` 后要同步看这些用例，真机断网仍需人工验收。
39. **改词库或选字后必须重跑录音流水线**：`npm run audio:plan`（`scripts/export-audio-plan.ts`）从 `words.ts` + `audio-plan.ts` 重新导出 `scripts/audio-plan.json`，`npm run audio:gen`（`scripts/generate_audio.py`）只补磁盘上缺失/小于 500 字节的文件，并重写 `public/audio/manifest.json` 为磁盘非空 mp3 的排序列表；不要手改清单，也不要让清单与磁盘不一致（`server/audio-manifest.test.js` 会失败）。扩词后若引入新的多音字选字，先让 `audio-plan` 测试失败再加 `AUDIO_CHAR_OVERRIDES`；`dei:3 / jue:3 / li:1 / ning:3` 在 `AUDIO_SKIP` 里，永远不会有录音，前端会退回 `speechSynthesis`。边跑边生成时，`src/data` 相关清单测试会看到 0 字节临时文件而失败，等生成结束再判定。
40. **edge-tts 产出的每条录音都是约 1.87 秒的定长文件**（语音在 0.25–0.75 秒结束，其余是尾部静音）：不要用文件时长判断长短或语速，语速靠 `playbackRate`；`playFile` 只 `await audio.play()`，不等 `ended`，所以静音不会拖住答题。24 MB 录音不要整体加入 Service Worker 预缓存。
41. **积分与星级是两套口径**：积分（[score.ts](src/game/score.ts)）只用于结算页本局得分和首页累计积分；点过"提示"、答错过或超时后答对都只记 5 分。星级与案件解锁仍按首答正确率（`QuestionResult.correct`），不要把 `points` 接到 `starsFor`，否则 50% 首答正确率可能被提成 2 星，直接降低解锁难度。`Progress.score` 是新增字段，旧存档默认 0，不需要升级 key；`addScore` 只接受正整数。
42. **录音生成器在启动时一次性读取 `scripts/audio-plan.json`**：改完选字覆盖后如果只重跑 `audio:gen`，已存在的文件不会被覆盖，看起来"改了没生效"。只重录指定的几条用 `python scripts/generate_audio.py --only 清单.txt`（`--only` 内部按 `force=True` 覆盖，不需要先删 mp3）；整库改选字后重生成仍走 `audio:plan && audio:gen`。只删部分文件时，清单测试会在生成过程中看到缺失/0 字节而失败，属正常，等生成结束再判定。
43. **声调轮廓问题不能靠换同音字修**：实测同一音节同一声调换任意同音字（如 `āi` 的哀/哎/埃），edge-tts 的 F0 轨迹在两位小数上完全一致，只有文件字节不同；`scripts/check_tone_contours.py` 因此只对换字修复*读错调*有效，对*轮廓可疑*无效。同理不换音色：`zh-CN-XiaoyiNeural` 的一/二/三声更标准，但四声下降明显变弱，会让全库出现两套听感；男声在本 F0 追踪器上不稳定。剩下的可疑文件只能人工复听重录。
44. **`check_tone_contours.py` 的判据是绝对阈值，不是打分**：一声 `span > -2.0`、二声 `span > 1.5`、三声均值最低、四声 `span < -2.5`，同字同调复听距离 `< 0.35` 半音；调阈值会让"可疑"数量大幅波动，不要把数量当质量指标。当前 1970 条里标出 58 项 / 59 个文件，全部列为人工复听，不在脚本里自动重录。
45. **缺失的静态资源会命中 SPA 回退，可能被 SW 缓存成毒缓存**：`server/app.js` 的 `app.get('*')` 对所有非 `/api` 路径返回 `index.html`，所以请求一个不存在的 `/audio/xxx.mp3` 会得到 `200 text/html`（`Cache-Control: public, max-age=0`），而 `public/sw.js` 的静态分支只看 `status === 200 && type === 'basic'` 就 `cache.put`，会把 HTML 当作录音永久缓存。当前**不可达**：`src/game/audio.ts` 的 `playFile` 先查 manifest（`files.has(file)`），清单与磁盘由 `server/audio-manifest.test.js` 把关。若以后出现清单/磁盘不一致或前端手写了错误的音频路径，就要考虑给带扩展名的静态路径返回 404（改 `app.get('*')` 前先按 TDD 在 `server/app.test.js` 补失败用例），并提升 `CACHE_NAME` 清掉已污染的缓存。2026-11-06 容器验收时实测确认过这条链路。
46. **离线深链只能用真实导航验证，不能用 `fetch()`**：`public/sw.js` 的"网络优先回退缓存外壳"只作用于 navigation 请求；`fetch('/parent')` 的 `mode` 不是 `navigate`，会走静态资源分支，服务停掉时返回 `504 text/plain`（`fetch` 抛 `TypeError` 的是 `/api`）。验收离线回退要用浏览器实际导航（或 `navigate_page`），否则会误判成"离线深链坏了"。另外 `reg.controller` 不是标准属性，判断接管用 `navigator.serviceWorker.controller`。
47. **复听页与 QA 脚本没有测试覆盖**：`scripts/check_tone_contours.py` 与 `scripts/build_audio_review.py` 是本地 Python 工具，不在 vitest / `tsc` 范围内，改动只能手动跑一遍验证；`docs/audio-review.html` 是生成产物，**不要手改**，下次 `npm run audio:review` 会覆盖。页面上人工判定的结果只存浏览器 localStorage（`tone-detective-audio-review-v1`），换浏览器或清缓存就没了——要交接必须用页面里的"导出判定清单"，由 AI 把清单写进仓库（2026-11-06 那轮的 32 条需重录已落在 `scripts/audio-retake.txt`，清单纯靠 localStorage 时是拿不回来的）。`scripts/audio-review.json` 一定要带 `groups` 字段（旧版只有 `files` / `byBase`），否则构建脚本会报错退出。`--only-flagged-from`（`audio:review:quick`）只复检上一版标出的组，扩词库或重录之后要跑一次完整 `audio:review` 才能发现新的可疑项。重新生成页面后浏览器可能仍显示旧版（`python -m http.server` 带 `Last-Modified`，实测普通导航拿到的是缓存），验收时要加查询串或强制无缓存重载再判定。
48. **复听页的"保留 / 重录"是切换按钮，再点一次会静默取消判定**：`toneRow` 里 `store[file] = store[file] === kind ? undefined : kind`，所以自动化测试时对着已判定的条目点一次就等于删掉那条判定，页面不弹确认、也无法撤销。2026-11-06 复测时踩过一次，已当场把 `ch_ou_4.mp3`（保留）与 `d_i_1.mp3`（重录）恢复原值并刷新验证。进场时这两条判定已在浏览器里，来源未确认（上一轮记录写"判定已全部清除"，因此更可能是用户已开始试听），不管怎样它们不是测试数据，**后续验收不要再点这两行的按钮**，只读 `localStorage`；要测判定联动请挑仍是"待判定"的行。
49. **重新合成修不了声调轮廓，别再对那 32 条跑 `--only`**：2026-11-06 用户把 59 条可疑录音判成 32 需重录 / 27 保留之后，在临时目录（`AUDIO_DIR` 指向 scratch，不碰 `public/audio`）用同一套 F0 检查复测了 8 条下降型一声（`w_o_1 / zero_o_1 / h_eng_1 / d_i_1 / g_a_1 / w_ai_1 / zero_ai_1 / w_a_1`）：`--rate -20%` 与 `+20%` 的 span 与默认参数同量级甚至更差（`w_o_1`：−5.09 → −5.31 / −5.75），`pitch` 传 `+0Hz` 与默认逐位相同；加上第 43 条的换字、换音色实验，edge-tts 侧没有任何参数能改变轮廓。另一条看似可行的捷径也已否决：只保留 voiced 段的 75% 能让这 19 条在脚本上全过 `flat-tone`，但那 25% 的 RMS 与整段相当（0.83–1.54 倍），是带音的收音，截掉会把鼻韵尾和圆唇韵母切没。结论：轮廓类问题只有真人发音替换、接受现状、或把这些音节退回浏览器语音合成三条路，重跑合成只会拿回同样听感的新文件。
50. **判定清单文件可以直接喂给 `--only`，但里面不能出现别的 `.mp3` 名字**：`generate_audio.py` 的 `resolve_only()` 对输入统一用 `[\w.\-]+\.mp3` 正则扫文件名，不区分注释与列表，所以 `scripts/audio-retake.txt` 只写需重录那 32 条；把"保留"名单混进同一个文件会变成 59 条全被重录。命中 0 条时退出码 1 且不发起合成（实测），部分命中只打印 `skipped, not in plan` 后继续生成命中的那些（用打桩合成验证，未发起真实请求）。
51. **本机 `npm run build` 会失败并留下半残的 `dist`**：IDE 的安全删除 shim 拦下 `emptyDir(dist/audio)`（1970 个文件 > 500 阈值），报 `SAFE_DELETE_BULK_CONFIRM_REQUIRED`；而它**已经先把 `dist/assets` 清空**，所以构建失败后 `npm start` 会 404 掉所有 JS/CSS。本机复现构建请用 `npx vite build --outDir .tmp-dist` + `Copy-Item -Recurse -Force .tmp-dist\* dist\`，再删临时目录（同样可能被批量删除守卫拦住，删不掉就留着并告知用户）。Docker / CI 没有这层 shim，`npm run build` 正常。
52. **`dist` 里残留的旧 chunk 要手工清**：用"构建到临时目录再复制"的方式更新 `dist` 时，上一版的 `index-<hash>.js` / `PlatformerScene-<hash>.js` 不会被清掉（`index.html` 只引用新的），属于无害垃圾，但会让镜像体积变大；`npm run build` 正常时无此问题。

---

## 11. 快速自检

```bash
export PATH="/d/dev/nodejs:$PATH"

# 1. 测试与构建
npm test
npm run build

# 2. 启动（避开被占用的 7860）
PORT=4344 npm start

# 3. 健康检查
curl http://localhost:4344/api/health

# 4. 打开页面（本机浏览器）
# http://localhost:4344
```

人工回归最少走一遍：
1. 首页三种模式各开一局，确认能结算。
2. 模式 1 故意答错 3 次，确认第 3 次公布答案，前两次不泄题。
3. 模式 3 选"整体认读"，确认声调选错会判错。
4. 家长入口算术题、报告、重置。
5. 刷新页面，确认进度还在。
6. 断网或清空 `MODELSCOPE_API_KEY`，确认游戏仍可玩、NPC 有本地提示。
7. 首页切"轻松/普通/困难"：轻松档有调型曲线且不限重听；普通档首播后倒计时，播放 3 次后禁用；等待超时后仍能作答。
8. 案件地图：初始只有案件 1 可点；完成案件 1 拿到 ≥1 星后，案件 2 解锁；刷新后星级与解锁状态保留。
9. 案件徽章与剪影：锁定卡片显示侦探剪影；案件 1 拿到 ≥1 星后"案件徽章"组里的"单韵母与四声"点亮，等级从见习变为正式侦探。
10. 离线缓存：用生产构建（`npm run build && PORT=4344 npm start`）打开一次，DevTools → Application → Service Workers 确认 `sw.js` 已激活、Cache Storage 里有 `tone-detective-shell-v2`；停掉服务后刷新，首页与案件仍可进入并答题。深链要**真的导航**到 `/parent` 去验（`fetch('/parent')` 不是 navigation 请求，会拿到 504，见第 10 节第 46 条）；判断接管看 `navigator.serviceWorker.controller`。
11. 积分：结算页显示"本局得分 N 分 / 累计积分 M"；返回首页后"我的侦查记录"里的累计积分应等于 M。点"让调调提示"后再首答正确，本题应只记 5 分。
12. 录音：DevTools → Network 里播放题目应命中 `audio/{syllableId}.mp3` 或 `audio/word_{id}.mp3`，且控制台不调用 `speechSynthesis`；清单缺失或播放失败的回退由 `src/game/audio-playback.test.ts` 覆盖，真机听感（音量、语速、可疑声调）仍需人工试听。

---

## 12. 声调冒险（横版闯关 · Phaser 方案，2026-11-06）

> 目标：给"横版闯关"打样间。**同日上架后从玩法 A（答题驱动跑图）升级到玩法 B（物理平台）**，**不动现有三关与测试基线**。

- 新增依赖 `phaser`（4.2.1，纯 ESM、自带 TS 类型，不改 Vite/测试工具链）。
- `src/game/adventure.ts`（A 版，保留）：`AdventureRun` 检查点状态机 + 血量 + 结算；TDD 10 用例全绿。
- **B 版领域层** `src/game/platform.ts`：关卡数据 `TONE_LEVEL`（平台/金币/巡逻小怪/3 扇音叉门/终点旗/掉坑）+ `PlatformRun` 状态机（playing/gate/won/lost）+ 纯函数 `collectCoin / stompEnemy / hurt / enterGate / resolveGate / reachFlag / platformSummary` + `gateToneQuestion`（供 screen 取门音节与四个声调选项，避免越层 import data）+ 几何 `rectsOverlap / pointInRect` + 玩家尺寸常量 `PLAYER_W/PLAYER_H`、掉坑取点 `safeRespawnPoint`、门判定区 `gateTriggerRect`；TDD 24 用例在 `platform.test.ts` 全绿。
- **B 版场景** `src/screens/adventure/PlatformerScene.ts`：Phaser **纯渲染**，玩家走**手动 AABB 物理**（重力 + 平台碰撞 + 掉坑重生），金币/巡逻小怪/音叉门/终点旗全用 `rectsOverlap` 检测；已删旧 A 版 `AdventureScene.ts`。
- `src/screens/adventure/Adventure.tsx`：React 封装，动态 `import('phaser')` 懒加载、键盘 ←→/AD + 空格跳、移动端虚拟按键、进门弹答题叠层（答对开门 / 答错扣血、血尽进 lost）、`onFinish` 复用现有 `Result`/`Progress` 链路。
- `src/styles/adventure.css` 补 HUD / 门答题叠层 / 虚拟按键 + `Home.tsx` 入口卡文案改「跳跃踩怪、收集金币、听音开门、冲过旗帜」。
- 基线：38 文件 / 310 测试全通过；构建 Phaser 拆独立 chunk（gzip 381 kB），主 index JS 258 kB，`PlatformerScene` 独立 chunk 6.0 kB。
- **已验证**：tsc 全绿、全量 vitest 全绿、`npm run build` 通过；Edge headless `--dump-dom` 冒烟首页含「声调冒险」入口卡（文案已是平台版）、无运行时崩溃；`/api/health` 与各 chunk HTTP 200。
- **2026-11-07 启动 bug 修复（详见 §0）**：场景改为在 `callbacks.postBoot` 里 `scene.add('platformer', Scene, true, { level, cb })`，`PlatformerScene.init` 能拿到 `level`；新增启动失败提示 + 「重新加载」按钮；画布改 400×520 + 容器 `aspect-ratio: 400 / 520`，上下不再留黑边。新增 `src/screens/adventure/Adventure.test.tsx`（3 用例：data 必须带 level、启动失败显示重试并可恢复、卸载销毁实例），先失败后转绿。
- **已验证（2026-11-07，生产构建 + headless Edge）**：进入冒险后画布正常渲染玩家/平台/金币，无 console 报错；方向键移动、空格跳跃生效；走进第一扇音叉门弹出「听 ma 是哪一声」+ 四张声调卡，答对后门**整扇消失**（外框 + 内层 + 文字都不残留）、角色解冻；故意走进缺口后血量 3→2、角色停在平台内侧且 2.5 秒后仍 2 血（不再连环掉）；360px 宽度下 `scrollWidth === innerWidth`（无横向滚动）。
- **通关/失败链路（2026-11-07 补测）**：`Adventure.test.tsx` 新增 2 用例——三扇门依次答对后调 `onFlag` 会触发 `onFinish`（3 条全对、得分 > 0、显示「冲过终点，闯关成功！」）；连续三次掉坑会触发 `onFinish`（0 分、显示「血量耗尽，挑战失败」、`freeze` 被调用）。说明：这两条此前从未被验证过，属补覆盖，跑第一次就通过（React 侧逻辑本来就对，缺的是验证）。
- **通关全流程（2026-11-07 首次在浏览器跑通）**：headless 脚本从出生点按住右键、周期性起跳，遇到门就按题目选正确声调，一路到终点旗：结算页 100% / 3 星 / 本局 40 分，`localStorage` 里 `tone-detective-v1` 写入 3 条 attempt（`ma_2` / `ba_4` / `la_1`，均 firstTry）、徽章 `first_case` + `three_star`、`score: 40`。
- **门判定区（2026-11-07 修）**：原来只按门的 44px 视觉高度判定（y 596–640），而跳跃最高点离地约 92px，**跳着穿门完全不触发**；改为 `gateTriggerRect` 向上延伸 `GATE_TRIGGER_LIFT = 100`，走路与跳跃穿过都算进门，同时够不到 170px 以上的浮台（有测试保证）。
- **未验收**：跳跃/踩怪手感与难度曲线（3 怪 vs 3 血）、触屏虚拟按键手感、真机/iOS/微信表现、Phaser chunk 冷启动耗时。
- **手感修正（同日）**：掉坑回"最后站稳的平台"（场景记 `lastSafe`，没有才回出生点），不再一掉就回 2400px 起点；被小怪顶到**不传送**，留在原地 + 场景内 0.9s 无敌帧自然脱离（只有掉坑才 `respawnToSafe`）；进门判定区改用门的实际 `w/h` 做 AABB，不再用写死的 2 倍玩家尺寸。
- **后续可做**：更多关卡（`TONE_LEVEL` 已参数化，可加 `LevelDef[]`）、金币目标与星级挂钩、连击奖励、被怪顶到加一点击退/伤害硬直、把 A 版（`adventure.ts`）正式下线（现仍保留 10 用例）。
- **已知待决策（2026-11-07 实测发现，未改）**：
  - **3 只小怪 vs 3 点血**：不踩怪纯走路会连吃 3 下正好血尽，必须靠踩怪/跳跃躲。难度是否合适需要产品确认（加血、减怪、或让受伤有击退硬直）。
  - **终点旗没有"门还没开"的反馈**：门判定区抬高后正常玩基本不会漏门，但真漏了旗子只会毫无反应，看不出还差什么。可选：到旗子时提示「还有 N 扇音叉门没开」。

---

## 13. 首页 Tab 化（今日 / 练习 / 我的，2026-11-06）

> 首页内容较长（案件地图 + 配置 + 三种任务 + 调调说明 + 等级/徽章），按"当下要做什么"拆成底部 Tab 栏，降低首屏信息密度。

- `src/screens/Home.tsx`：新增 `tab` state（`today | practice | mine`）与 `role="tablist"` 底部 Tab 栏（`role="tab"` + `aria-selected`），三个 `tab-pane` **条件渲染**（非激活 pane 彻底从 DOM 移除）。分组：今日 = Hero + 案件地图 + 声调冒险卡；练习 = 覆盖示例 + 范围/节奏 + 三种任务 + 调调说明；我的 = 等级/统计/徽章墙/家长报告。`filter` / `difficulty` 留在 `Home` 顶层 state，切 Tab 不丢。
- `src/styles/home-tabs.css`（新，68 行）：`position: fixed` 底部栏（对齐 app-shell 520px 居中）+ 给 `.home-screen` 让出 64px 底部空间；未塞进已 563 行的 `home.css`（贴 600 预警线，按 AGENTS.md 拆文件）。
- `src/styles/index.css`：引入 `home-tabs.css`。
- 测试：`Home.test.tsx` +2 条 Tab 用例（默认今日、切 Tab pane 互斥、跨 Tab 不丢状态）；`App.test.tsx` 集成用例同步"先切对应 Tab 再找元素"（任务→练习、徽章统计→我的）。断言用 `classList.contains`（项目未装 jest-dom，`toHaveClass`/`toHaveAttribute` 不可用）。
- **小修（同日）**：Tab 按钮加 `user-select: none`，避免快速点击时浏览器把 Tab 文字误选中出现蓝色高亮；桌面端（≥700px）`app-shell` 有 28px 圆角（`shared.css`），固定定位的 Tab 栏底角补 `border-radius: 0 0 28px 28px`，消除两下角顶出的直角"耳朵"（已在 1280px / 390px 两种宽度下用 Edge headless 截图核对）。
- 基线：36 文件 / 281 测试全通过；`npm run build` 通过。
- **桌面兼容（同日）**：桌面端（≥700px）Tab 栏由 `fixed` 改 `static`，随内容流排在 app-shell 卡片最底部、不再盖住滚动中的"声调冒险"卡片；`<nav class="home-tabs">` 在 DOM 里挪到内容末尾（footnote 之后），桌面端 `.home-screen` 取消底部留白。移动端（<700px）仍走基础 `fixed` 钉屏底，行为不变。两种宽度（1280×1300 桌面 / 390×844 移动）已用 Edge headless 截图核对。
- **未验收**：360px 下 Tab 栏与内容遮挡、三个 Tab 文字窄屏是否拥挤（纯视觉，需按 AGENTS.md §5 实机核对）。

---

## 14. 相关文档

- [AGENTS.md](AGENTS.md)：强制工程规则（分层、禁止循环依赖、700 行上限、TDD、UI 先行、收尾更新本文件）。
- [README.md](README.md)：玩法、运行、部署、AI 使用边界、已知限制。
- [docs/游戏需求文档.md](docs/游戏需求文档.md)：完整产品需求、验收标准、MVP/V1.1/V2 范围。
- [docs/部署文档.md](docs/部署文档.md)：魔搭创空间要求、Docker、上线清单、比赛时间与材料。
- [docs/screenshots/2026-11-05/](docs/screenshots/2026-11-05/)：断点可视化验收截图（首页 350/375/390、案件地图、徽章墙、三关、结算、家长报告）。
- [docs/audio-review.html](docs/audio-review.html)：59 条可疑录音的人工复听清单页（由 `npm run audio:review` 生成，不要手改）。
- [docs/验收记录-2026-11-05.md](docs/验收记录-2026-11-05.md)：2026-11-05 及更早的验收明细归档，内容只读，不再更新。
- [docs/验收记录-2026-11-06.md](docs/验收记录-2026-11-06.md)：2026-11-06 复听工具与 `--only` 定向重录的验收明细归档，内容只读。
- [scripts/audio-retake.txt](scripts/audio-retake.txt)：2026-11-06 人工判定出的 32 条需重录录音，重录决策的原始依据。
- [.env.example](.env.example)：环境变量模板（注意上面的 `.gitignore` 坑）。
