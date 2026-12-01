# CURRENT_STATE — 声调侦探

> 项目：`tone-detective` / 《声调侦探》
> 更新：2026-11-30
> 用途：下一次接手的 AI 先读本文件，按这里的现状继续，不要重新问一遍背景。
> 工程规则见 [AGENTS.md](AGENTS.md)；本文件只记录当前状态。

---

## 0. 一句话状态

**最新一笔（2026-12-01）：§7.AP 的题库与录音改动已上线**（带调音节 1606 → **1321**、`public/audio` **2087** 条；线上清单与本地逐条一致、已删 8 条全部 404、health 双 `configured`，详见 §7.AP 末尾「上线记录」）。**上一笔（2026-11-30）：音频真人录音迁移批次已上线 + biē 复听定版（详见 §7.AO）**：`public/audio` **1213 条 mp3 已替换**（`5e5c8b6` 1212 条 hugolpz 真人源 + `3293738` b_ie_1 改 yoyochinese），与两份清单精确对齐（`migrate-log.json` 1209 条真人录音，全部 `github-hugolpz/audio`；`plan.json` 47 条 TTS 重录计划；交集 43、并集 1213），`manifest.json` 未变动。**整批仍未逐条听感验收，但已于 2026-11-30 完成构建、提交并部署上线**（上线记录见 §7.AO 末尾）。本批唯一定版是一条：用户复听在 11 个公开音频源中判定 `b_ie_1.mp3`（biē）弃用现用 hugolpz 版（有效语音仅 230 ms、前后静音 620 ms、音高 +1.78 半音带扬），改用 **yoyochinese** 真人录音（有效语音 420 ms、静音 30/100 ms、跨距 +0.74 平），按现网峰值中位 −1.8 dBFS 归一后入库，入库实测 0.586 s / −1.7 dBFS / 全库无重复；`b_ie_2.mp3`（bié）经复听**保留现用**。同日晚些用户定了新规则并把执行面拉开（详见 **§7.AP**）：**「字典里没有任何汉字能读」的 285 个声调组合整体剔除，带调音节 1606 → 1321**，dián、zē 这类音节今后不再进题库；其中 8 条原本已有录音（`rí`、`sě`、`nōu` 等，含刚补的 `d_ian_2`）一并从磁盘与 `manifest.json` 删除，清单 1979 → **1972**。紧接着按 §7.AO 的流程给「有汉字但字符表没收录」的 115 条补了真录音（111 条 hugolpz + 4 条换源），`public/audio` 1972 → **2087** 条（770 词 + 1317 音节），全库无重复内容。`vitest run` 59 文件 / **603** 用例全绿，`tsc --noEmit` 0 错。

**最新一笔（2026-11-29）：已发布到魔搭创空间 `shoucuohulu/tone-detective`（详见 §7.AN）**：Docker SDK / 免费 `platform/2v-cpu-8g-mem` / 7860，代码经 `git push main:master` 上传（合并平台初始 commit，保留本地 README），平台构建成功（09:11）、容器 `Running`，已从 private 转 public；线上 HTTP 冒烟全绿（`/` 200、`/audio/manifest.json` 200 42228 B、`/sw.js` 200、`/audio/word_mama.mp3` 200 11232 B、缺失静态 404、`/parent` SPA 回退 200、JS gzip 生效、无 `X-Frame-Options`、`/api/health` 返回 `npc` / `report` 均为 fallback）。**线上已切到真实模型（2026-11-30）：`MODELSCOPE_API_KEY` + `LLM_MODEL=Qwen/Qwen3.8-Flash-Next` 已配置，`/api/health` 为 `npc:configured` / `report:configured`，实测 `/api/npc` 200（7–8 秒）、`/api/report` 201（issue #3，验证后已关闭）**；GitHub PAT 已由用户轮换为新的一枚。**浏览器端到端已由用户真机确认可用（2026-11-29）**，自动化侧仍无证据。发布前本地复跑 `vitest run` 59 文件 / 602 用例全绿、`npm run build` 通过。

**当前全量基线（2026-11-16 §7.AK 后实测）：`vitest run` 59 文件 / 602 用例全绿，`tsc --noEmit` 0 错，`vite build` 通过，`public/audio` 1979 条 mp3 与 `manifest.json` 一致（`m_u_2.mp3` 已按兜底字「毪」强制重录，§7.AJ；`w_o_4.mp3` 已按词源字「卧」强制重录，§7.AK；均为纯产物改动，测试数与清单条数不变）。服务端已启用 gzip（§7.AB），本地冷加载首屏传输从未压缩的 ~359 KB 降到 ~118 KB。互动侦探案件档案板同时覆盖首页「今日悬案」与全部 9 案开局前的报案单（§7.AC + §7.AH）；案件地图解锁卡片贴场景贴纸、未解锁保留剪影（§7.AH）；`rí`（`r_i_2`，二声）补上真实录音（§7.AD）；结算页错题清单每行「再听」按钮（§7.AE）；用户 QA 的 7 个音节补齐或重录（§7.AF）；「我的」Tab「音频检查」页（§7.AG）。§7.AC/AD/AF/AG 四个已验收批次因共享 Home.tsx / index.css / 文档无法按批拆分，2026-11-14 以 `83b8108` 一次性补提交；§7.AH 单独提交。Docker 镜像 2026-11-18 用当前源码（含 §7.AE–AK）重建为 `2bbdd1eba846`（168 MB），容器冒烟确认已含 AJ/AK 新录音（§7.AL；上一轮 §7.AI 另含浏览器 23 项断言与停容器离线重载验收）。2026-11-19 用户复听判定把 59 条可疑更新为 **20 需重录 / 37 保留 / 2 待判定**（§7.AM，取代 11-06 的 32/27 版）；20 条已完成双源候选合成 + F0 筛选（拼音源 3 达标 / 小艺音色 11 达标 / 7 条双法不达标），对比复听页 `docs/audio-candidates.html` 就绪待用户判定，**生产音频、manifest 与镜像本批未动**。**

**最新一笔（2026-11-19）：复听判定落库 + 双源候选 F0 筛选 + 对比复听页（详见 §7.AM）**：用户复听判定把 59 条可疑更新为 20 需重录 / 37 保留 / 2 待判定（取代 11-06 的 32/27 版），`scripts/audio-retake.txt` 重写为 20 条版。新 QA 工具 `npm run audio:candidates` 为 20 条合成双源候选（带调拼音串源 / 小艺音色）并 F0 筛选：拼音源 3 达标、小艺 11 达标（全是一声）、7 条双法不达标（全是零声母/w- 一声，待真人）；2 条待判（zero_ai_4 / zero_o_4）实测与各自一声轨迹距离 0.28 / 0.312（<0.35），疑似同读。对比复听页 `docs/audio-candidates.html`（`npm run audio:candidates:review`）待用户逐条判定，headless Chrome 14 项断言全过。F0 达标 ≠ 听感达标（h_a_1 现版 F0 达标仍被判重录），**本批不改生产音频、manifest 与镜像，不自动接收任何候选**。

**最新一笔（2026-11-18）：镜像重建含 AJ/AK 新录音 + 独立 F0 复核（详见 §7.AL）**：外部会话的 §7.AJ/AK 替换了 m_u_2 / w_o_4 磁盘录音但未重建镜像，`8de6ebca32ce` 仍含旧版。本轮重建 `tone-detective:latest` 为 `2bbdd1eba846`（168 MB），容器冒烟确认两条 mp3 传输字节数 6192 / 6336 与磁盘一致、manifest 1979、其余 HTTP 行为不变；独立 F0 复核两条新录音声调判据 PASS（+3.59 升 / −4.13 降），并发现新旧版轮廓逐项一致——同字同音色 force 重合成不改音高轨迹（佐证 §10.43），听感改善仍待人耳。当前 HEAD `3c01756` 复跑 59 文件 / 602 用例全绿。

**最新一笔（2026-11-16）：Docker 镜像重建到当前源码 + 容器验收（详见 §7.AI）**：旧镜像 `d0769af3f7a8` 建于 2026-11-13，不含 §7.AE–AH 的前端（结算再听、今日悬案与全部案件互动档案板、地图场景贴纸、音频检查页、音频补录）。本轮 `podman build` 重建 `tone-detective:latest` 为 `8de6ebca32ce`（168 MB），容器 `tone-accept`（4345:7860）HTTP 冒烟全过（index 资产哈希与本地构建一致、mp3 200 / 缺失 404、SPA 回退、sw.js shell-v3、JS gzip / mp3 不压、manifest 1979 条、无 X-Frame-Options），系统 Chrome 390×844 同一上下文 23 项断言全过（首页档案板 / 地图 9 贴纸零重叠 / 案件 1 报案单档案板点按计数 → 开始侦查 → 答题页 / 音频检查页分组与播放态 / SW 接管与 shell-v3 预缓存 / **停容器后离线重载**首页与报案单仍可用 / 重启恢复），4 张截图存 [docs/screenshots/2026-11-16/](docs/screenshots/2026-11-16/)。纯部署批次，无源码改动；验收后容器已删除。

**最新一笔（2026-11-14）：互动档案板覆盖全部案件 + 案件地图场景贴纸（详见 §7.AH）**：用户要求「所有案件都处理了」——把首页今日悬案的互动档案板推广到全部 9 案（主线 1–6 + 专项 A–C）的开局报案单。`DailyCaseBoard` 增加 `ctaLabel` / `stampLabel` / `detail` 三个可选 props（默认行为不变），三步路径从 `ol/li` 改为 `div[role=group]` 以保持报案单页只有一个 `list`；`CaseBrief` 重写为页头 + 档案板（`detail` 展开完整案情与现场备注、印章按每日/普通显示「今日悬案」/「报案单」、CTA「开始侦查」）+ 返回按钮，删掉旧纯文本报案单 markup 与 `cases.css` 里约 110 行死样式（266 → 175）。`CaseMap` 解锁卡片加场景 emoji 贴纸（`case-card-emoji`，预留 48px 右列防压字、`case-foot` 窄屏换行），未解锁保留剪影。验收中发现并修掉两个真实缺陷：emoji 字形包围盒约 1.4em 加旋转后比预留列宽、`stamp-in` 开场 scale(2.2) 在 360px 瞬时撑出横滚（改 1.6）。TDD 先红后绿（新增 8 例：CaseMap 3 + CaseBrief 3 + DailyCaseBoard 2），全量 59 文件 / 602 用例；Playwright + 系统 Chrome 在生产服务 54 项断言全过（360/375/390/1024 无横滚、贴纸与文字零重叠、点嫌疑人/听报案/计数/引导、每日与普通印章、CTA→答题、锁定态、控制台 0 错误），7 张截图存 [docs/screenshots/2026-11-14/](docs/screenshots/2026-11-14/)。

**最新一笔（2026-11-13）：结算页「需要再听一次」错题复习发声（详见 §7.AE）**：用户指结算页红框内的「需要再听一次」错题清单，要求每行加声音播放功能用于复习。`Result.tsx` 在每条错题行左侧加一个「再听」圆角按钮（喇叭图标 + 文案，`aria-label="再听 <题面>"`），点击经唯一音频入口 `src/game/audio.ts` 的 `playSyllable`/`playWord` 重听该题：按 `SYLLABLE_BY_ID`（音节题，id 形如 `m_a_2`）或词表 `WORD_BY_ID`（词题，id 形如 `mama`）还原可发音对象，二者都以 `summary.results[i].id` 为准，天然兼容补弱项轮次的混合 kind；语速跟 `summary.config.difficulty`（`rulesFor(...).speechRate`，与答题时孩子听到的语速一致），未知 id 静默跳过不报错。新增 3 条 TDD 用例先红后绿（全量 56 文件 / 578 用例，本批 +3）。样式 `.review-replay` 加在 `result.css`（432 → 466 行，远低于 600 预警线）。**未自动化验证**：真机发声与听感（浏览器 `speechSynthesis` / 录音文件实际播放）、iOS 自动播放策略；本机以 mock audio 模块验证了「点击→正确还原对象→正确语速→未知 id 不崩」的逻辑链。

**最新一笔（2026-11-13）：首页「今日悬案」从纯文本卡片重做为可互动的「侦探案件档案板」（详见 §7.AC）**：用户反馈旧卡片（待侦破角标 + 报案人 + 案情 + 3 个名字药丸）与下方案件地图 / 冒险 / 小游戏的游戏感不连贯、幼儿看不出能玩什么。新组件 `DailyCaseBoard` 用档案夹标签 + 横格纸档案板 + 旋转印章 + 调调引导气泡 + 报案条（场景 emoji 照片 + 「听报案」朗读）+ 3 张可点按的嫌疑人拍立得（揭示特点并朗读、「已查 n/3」计数）+ 「听声音 → 集线索 → 抓真凶」三步路径 + 「出发破案」CTA 替换旧卡片；已破案盖「已破案」章并禁用 CTA。`case-stories.ts` 给 9 案加场景 emoji、27 名嫌疑人加脸部 emoji，报案单头像同步换 emoji。样式新起 `daily-case.css`（515 行），`cases.css` 删旧 `.daily-*` 死样式（354 → 266），`home.css` / `play.css` 未动。TDD 先红后绿（新增 8 例），全量 56 文件 / 574 用例；Playwright + 系统 Chrome 在生产服务上 58 项断言全过（360/375/390 无横滚、点按 / 双点去重 / 引导推进 / 听报案 / CTA→报案单→答题、已破案态、控制台 0 错误），13 张截图存 [docs/screenshots/2026-11-13/](docs/screenshots/2026-11-13/)。

**最新一笔（2026-11-12 → 11-13）：SPA 回退对缺失的带扩展名静态文件改回 404（详见 §7.X）**：以前 `server/app.js` 的 `app.get('*')` 会把 `/audio/xxx.mp3`、`/assets/old.js` 这类不存在的文件也返回 200 的 `index.html`，而 `public/sw.js` 的静态分支只看 `status === 200` 就缓存，存在把 HTML 当成录音/脚本永久留下的风险（§10.45）。现在带扩展名且文件不存在的路径直接 `404 text/plain`（`/index.html` 与无扩展名的客户端路由仍回退外壳）；`CACHE_NAME` 从 `shell-v2` 升到 `shell-v3` 清掉可能已污染的旧缓存。TDD 先补 `server/app.test.js` 失败用例（200 → 期望 404）再实现；已按用户要求终止 4344 上的旧服务（PID 72204）并用当前源码重启，curl 实测缺失 mp3/js 均 404、`/case/1` 与 `/parent` 200 HTML、`/api/missing` 404 JSON、`/sw.js` 带 `shell-v3`；系统 Chrome 实测 SW 已接管、缓存只有 `shell-v3`，预置的旧 `shell-v2` 在激活后被清掉；另补 `public/favicon.svg` 并在 `index.html` 声明，`/favicon.svg` 返回 200 `image/svg+xml`、控制台 0 报错；`vitest run` 55 文件 / 563 用例全绿。同日还把 phaser/react/react-dom 移入 `devDependencies` 并重建镜像 `tone-detective:latest`（`74d59064601b`，168 MB），容器内 HTTP 与浏览器在线/停容器离线验收通过（详见 §7.Y）。2026-11-13 又补了 `/api/*` 请求体错误的统一 JSON 响应（非法 JSON 400、超限 413，详见 §7.Z），并重建镜像（`7901cfef4ced`，168 MB）。同日稍晚给服务端加 `compression` 中间件启用 gzip（详见 §7.AB）：JS 307 KB → 105 KB、本地冷加载首屏 ~359 KB → ~118 KB，mp3 不压，400/413/404/SW-v3/health 全不变，镜像复建为 `d0769af3f7a8`（168 MB，当前 `latest`）。

**同日稍早（2026-11-12）：补弱项 10 题轮与家长报告「答题速度分布」补齐截图级验收，并修掉补弱项每题重播开场横幅的缺陷（详见 §7.W）**：同一套 Playwright + 系统 Chrome 在生产构建（`PORT=4344 npm start`）上以 360×780 / 390×844 实拍 12 张截图，存 [docs/screenshots/2026-11-12/](docs/screenshots/2026-11-12/)（几何与数值在 `report-mastery-parent.json`）。补弱项用 9 个 active 错项种子走完 10 题混合轮（ToneRound + SpellRound），页头 `第 1 / 10 → 第 10 / 10 题`、末题才出「查看侦查结果」、10 条 attempt 落库、`sessions` 10 → 11；家长报告速度分布 5 档数值与种子一致（12 / 5 / 4 / 2 / 1），条宽逐档递减，360/390 均无横滚。缺陷：`MasteryRound` 用 `key={index}` 逐题重挂子关卡，`PlayChrome` 的开场横幅因此第 2–10 题各重播一次（9/9），把第 10 题整屏遮住；修法是把 `intro` 初始值改为 `index === 0`，先补失败用例再转绿（55 文件 / 562 用例）。

**同日更早（2026-11-12）：报案单 / 线索卡 / 装备卡 / 打地鼠棋盘补齐截图级验收，并修掉两处样式缺陷（详见 §7.V）**：用 Playwright 驱动系统 Chrome，在生产构建（`PORT=4344 npm start`）上以 350/360/375/390px 实拍 16 张截图，存 [docs/screenshots/2026-11-12/](docs/screenshots/2026-11-12/)。① 360px 下今日悬案标题 `「展墙上的声调曲线，被人擦成一片空白！」` 折出孤儿行，`cases.css` 在 ≤380px 降到 14px（350/360/375 单行，390 保持 15px）；② 答题答对后 `+N 分` 飘字因 `.answer-strip` 没有定位而锚到视口，出现在屏幕外（y ≈ −17px）并让页面可横向拖动 4–7px，给 `play-game.css` 的 `.answer-strip` 补 `position: relative` 后回到答案条右上角，360/390 全时段 `scrollWidth === innerWidth`。线索卡 / 装备卡 / 打地鼠棋盘未发现其它缺陷；2 条 `503 /api/npc` 是未配置 Key 的预期回退（§10.4）。`vitest run` 55 文件 / 561 用例全绿。

**最新一笔（2026-11-11）：「声调冒险」界面美化（详见 §7.U）**：用户反馈画面太丑，本轮把黑底几何图形换成黄昏夜空插画风（渐变天幕 + 星月 + 视差云/三层山/树丛 + 草岛平台与花蘑菇 + 金币/史莱姆/音叉门/终点旗/小侦探），外层重做顶栏、HUD 卡片、观察窗边框、听音门答题卡（声调符号 + 调型曲线）与虚拟按键。新增纯叶子 `src/screens/adventure/palette.ts`（113 行，9 条 TDD 用例）与 Phaser 纯绘制层 `scenery.ts`（414 行），`PlatformerScene.ts` 只留状态与手动 AABB 物理；样式拆成 `adventure.css` 335 + 新 `adventure-gate.css` 293（合并版曾 623 行，按 600 预警线及时拆开）。**判定、计分、关卡数据、存档结构一律未动**。生产构建在 Chrome 390/360px 实测：首屏、门前、听音答题卡、答对开门后场景共 4 张截图核对；键盘走到第一扇门 → 答「第2声」→ 叠层消失且血量仍 3；360px 无横向滚动；控制台 0 错 / 0 警。顺手关闭 §10.53 的并行抖动（`Adventure.test.tsx` 的 `waitForBoot` 放宽到 3s，断言未改）。

**最新一笔（2026-11-10）：补 sě（`s_e_3`）录音缺失（详见 §7.T）**：sě 与 lǎi/nōu 同型但更罕见——**任何字典区都没有 sě 的汉字**（pypinyin TONE3 扫基础 CJK+扩展 A+兼容区 0 字、pinyin-pro 0 字），没法照 §7.O 喂字；改用 **edge-tts 直接合带调拼音串 "sě"**，新增纯数据机制 `AUDIO_PINYIN_RECORDINGS` / `recordingTextFor()`（只喂 edge-tts 录音计划，**绝不进** `AUDIO_CHAR_OVERRIDES`，浏览器兜底保持调型提示音不变，守 §7.H 不读拼音串的约束），生成 `s_e_3.mp3` 入 manifest（1972 → 1973）。TDD 先红后绿；F0 复核 s_e_3 为低平三声（mean 22.65 < s_e_4 的 28.51，span −0.09 vs −5.39，三声最低判据 PASS）。

**2026-11-10 server HTTP 冒烟通过（§7.S）**：在生产构建（`PORT=4344 npm start`，本机未配置 `MODELSCOPE_API_KEY` / `GITHUB_TOKEN`）上用 curl 实测 `/api/health` 200；`/api/npc` 合法 medial payload 在未配置时如实返回 503（旧待办写的「medial 入参 200」是配置 Key 后的期望），非法字段 400，限流第 31 次 429；`/api/report` 合法 payload 503、各类非法字段 400、限流第 6 次 429；`/api/*` 未知路径 404 JSON；静态缓存头（hash 资源 1h、index/sw/manifest no-cache、nosniff、Referrer-Policy）与 SPA 回退符合预期，且无 `X-Frame-Options`（魔搭可嵌入）。仅只读验证，未改仓库代码或构建产物（浏览器探针写入的存档已按备份还原）。

**最新一笔（2026-11-10）：「生成游戏词」加音频文件存在性守卫（详见 §7.R）**：新增纯叶子模块 `src/game/word-candidates.ts`（`wordAudioFile` / `wordPinyin` / `hasAudio` / `selectPlayableWords`）——生成游戏词时先确认候选词「拼音对应的词级录音 `word_<id>.mp3` 存在」，缺失就**跳过该候选、选下一个**（不进语音合成兜底，听感与录音不等价，见 §10.5）；配 `scripts/select-playable-words.ts`（`npm run words:select`，读 `public/audio/manifest.json`）作可用入口。TDD 先红（模块不存在）后绿；对照真实清单实测 770 词全可选（0 跳过），并演示跳过路径（造一个无录音的候选词 → 被跳、下一词递补）。

**最新一笔（2026-11-10）：删除不存在的声调组合 `ruō` / `diú`**（详见 **§7.Q**）：这两个是"声母+韵母+声调"在现代标准汉语里并不存在的组合（`若/弱` 读 `ruò`、`丢` 读 `diū`，没有 `ruō`/`diú`），此前混在 402×4=1608 全量覆盖里。`syllables.ts` 新增 `EXCLUDED_TONE_SYLLABLE_IDS` 精确剔除 `r_uo_1`/`d_iu_2`，带调音节 1608 → **1606**（`BASES` 仍 402、`ruo` 剩 2/3/4 声、`diu` 剩 1/3/4 声），`COVERAGE` 与首页/家长页覆盖数字随之自动变 1606。音频/词库/兜底影响面逐项核对：这两个 id 本就没有 mp3、无词用、兜底位本就是 `'.'`，**无需删文件、无需重生成录音**（`audio:plan` 仍 1971 条）；拼写题固定四声面板与 mastery 旧错项键的降级行为均已确认无回归。TDD：`syllables.test.ts` 的 1606/excludes 两条先红后绿。

**同日稍早：补齐 `nōu`（`n_ou_1`）缺失的录音，并引入「真人录音保护」管线**（§7.P）：`nōu` 在基础 CJK 区无汉字可读、唯一候选 `𱞆`（扩展 H 区 U+31786）被 edge-tts 全部 8 个中文音色拒绝、合不出 mp3，且 nōu 一声只有 `𱞆` 一个字、无替代常用字。用户 17:12 提供真人 `nōu` wav，转成 `n_ou_1.mp3` 入库；新增 `NO_EDGE_TTS` 集合 + `hasRecordingText()` 把这条人声录音排进 edge-tts 计划之外（防将来 `--force` 全量重录时 edge-tts 失败删掉磁盘人声文件），`audio-plan.json` 1971 条（不含 n_ou_1）、`manifest.json` 1972 条（含）；`𱞆` 同时登记给浏览器 speechSynthesis 兜底。F0 核验 n_ou_1 为一声（span +0.08，几乎平），与 n_ou_4 四声（−2.33）可分。

**同日较早：补齐 `lǎi`（`l_ai_3`）缺失的录音**（§7.O）：根因是 lǎi 在基础 CJK 区没有任何汉字可读、唯一候选「襰」会被 edge-tts 合出和 lài 一样的四声降轮廓而弃用；改用 CJK 扩展 A 区的正规 lǎi 单音字「䂾」（康熙字典"里亥切，来上声"），在 `audio-plan.ts` 的 `AUDIO_CHAR_OVERRIDES` 登记 `lai:3 → 䂾`，生成 `l_ai_3.mp3`，F0 核验为低平三声轮廓（span +0.23），与二声升（+3.23）/四声降（−4.09）可区分。TDD：`audio-plan.test.ts` 新增 `MANUALLY_VERIFIED_OVERRIDES` 白名单（pinyin-pro 未收录的扩展区字按外部字典手工登记参考读音），先红后绿。

**2026-11-10 答题页「声音报错」+ 答对后可重听**（TDD：先写测试跑红再实现；`vitest run` **52 文件 / 533 用例全绿**，`tsc --noEmit` 0 错，`vite build` 通过 88 模块）：

- **答对后仍可听**：`src/screens/play/useListenSession.ts` 的 `canPlay` 改为 `answered || !exhausted`；答题后 `play()` 只播放，不再启动 10 秒计时、也不消耗重听次数。三关共用该 hook。
- **报错按钮**：三关题干行最右侧新增「报错」（`src/screens/play/ReportButton.tsx`，状态「报错 → 送出中 → 已报错 / 报错失败」，失败可重点重试），题干与按钮包进 `.question-row`，样式加在 `play-game.css`（439 行）。
- **前端上报**：`src/game/issue.ts` 组装题目信息（题型、题目标识、拼音/词语、声母/韵母、声调、难度、案件）+ 音频来源（`src/game/audio.ts` 新增 `lastPlaybackInfo()`：录音文件 / 语音合成 / 调型提示音）+ 页面 URL、UA、构建脚本路径、时间，`POST /api/report`。
- **服务端转发 GitHub**：`server/report.js` 做白名单校验与截断，用 `GITHUB_TOKEN` + `GITHUB_REPO` 创建 issue（标题 `[声音报错] má（m_a_2） · 二声`，正文含参数表、复现步骤、原始 JSON）；未配置返回 503 `report_not_configured`，上游失败 502 `report_failed`；`/api/report` 按 IP 限流 5 次/分；`/api/health` 增加 `report: configured|fallback`。
- **隐私边界**：只上送结构化题目与音频信息，不接收自由文本、姓名、声音或账号；公开仓库里的 issue 会带这些题目信息（不含个人信息）。
- **已验证**：本地 mock GitHub 跑过真实 HTTP 链路（health → 400 → 201，GitHub payload 含标题/正文且 token 只在 header）；1920 行内的 jsdom 用例覆盖三关按钮三态与答后重听。
- **未验证**：无真实 `GITHUB_TOKEN`，没有真的在 GitHub 上建过 issue；没有可视浏览器，360px 下题干行与按钮的实际观感未截图核对。

**最新一笔（2026-11-10）**：修补弱项 10 题轮「每题都显示第 1 / 1 题、按钮写查看侦查结果」的缺陷——外层轮次进度通过 `RoundProps.progress` 传给三关子组件，`PlayChrome` 与按钮文案改用外层进度（`next()` 里的 `isLast` 语义不动，子关仍能交回 `onFinish`），并删掉已被页头取代的重复进度行 `.mastery-progress`；同轮修掉「退出确认点取消仍退出」（`MasteryRound.exit` 原来丢弃了 `window.confirm` 的返回值）。浏览器 360px 实测 10 题页头依次为 `第 1 / 10 → 第 10 / 10 题`、按钮只有末题显示「查看侦查结果」、无横滚、整轮落库 7 → 17 条、家长报告「答题速度分布」正常渲染、退出确认两分支正确，详见 **§7.N**。**当前全量基线：53 测试文件 / 538 用例全绿**（2026-11-10 14:03 实测）；`npm run build` 通过（89 模块）。下面 §7.M 记的 52 / 535 是该批次的自测值，保留作历史记录，不要当成当前基线。

**同日稍早**：打地鼠棋盘末行居中，关闭 §7.J 遗留的粗糙点④（纯样式，只动 `minigame.css` 349 → 353 行，玩法参数一律未动），360/375/390px 生产构建实测末行左右留白相等、每行仍 3 洞、横竖均无滚动、控制台 0 消息，详见 **§7.M**。§7.K / §7.L 里的 493 / 533 是各自批次的自测值，同样保留作历史。

**2026-11-09 EGM 设计产出：「个人错项练习系统」设计文档**（纯设计任务，未改任何运行代码、未跑测试）。流程：egm-brainstorm（7 路 Goldfish 并行压测 → 根目录 concepts_brief.md）→ egm-draft（→ [docs/designs/个人错项练习系统.md](docs/designs/个人错项练习系统.md)，目录与 [docs/designs/SITEMAP.md](docs/designs/SITEMAP.md) 均为本轮新建）。核心内容：Attempt 加 ttemptsUsed: 1|2|3|4 + chosenMedial、Progress 加 sessions 计数器 + mastery 错项状态（active/learned，软上限 200/100）；错项 key 按题型拆（声调题 ase+目标声调、词题 wordId+partIndex、拼写题 ase+errorBlock 含 medial）；练习 Tab 新增「调调的挑战」入口（active 池 ≥5 才显示），独立 uildMasteryRound 选题（不走 daptive.ts 的 30% 新题配额）；连续 3 个 session 首答对自动转 learned；家长报告新增 4 档速度分布（speedDistribution，最近 500 条）。三处对 brief 的修订已在文档 Alternatives 记录并获作者批准：session 改用计数器而非 30 分钟时间戳推断、声调 key 用目标声调而非 wrongTone、uildMasteryRound 独立于 uildRound。**下一步**：已跑完五阶段 8 路 Goldfish 评审（uninterrupted，2026-11-09）：7 Blocker / 14 Major / 18 Nit + 2 条一审撤销。报告在 [docs/designs/review/](docs/designs/review/)（stage5–9 分报告 + consolidated）。两个最致命的 Blocker 已源码核实坐实：(1) `hintUsed` 现定义是 `npc.used || wrong > 0 || timedOut`——答错过一次即 hintUsed=true，照文档过滤规则错池会**恒空**，需拆 `npcUsed`/`timedOut` 独立字段；(2) `NpcErrorType`（`src/game/npc.ts`）与 `server/npc.js` 的 `ERROR_TYPES` 都没有 `medial`，给 `spellErrorType` 加 medial 分支会触发 NPC 400 + 误导性兜底提示，需同步改 `npc.ts`/`server/npc.js`。另有「session=10 题」与现网局数 3/5/8/10 混合不符、「NPC 契约见下」悬空指针、「attemptsUsed 公式未按题型定义」等 5 条 Blocker。
（注：历史 5 个玩法批次 WIP 已于 2026-11-09 补提交为 `00f21e4`，设计线为 `b4dd11f`，工作区已干净；`design_draft.md` 是过程稿不入库）

**再下一步**：已按 `egm-resolve` auto accept（B4① 确认按钮计数 + B5① 任意 finish() 计 session）修订设计文档——7 Blocker / 14 Major / 18 Nit 全部处理（拆 `npcUsed`/`timedOut` 字段修 B1 错池恒空、补 `npc.ts`+`server/npc.js` 的 medial 契约修 B3、抽 `question-options.ts` 共享叶子修 M1、`finish()` 顺序锁定、attemptsUsed 分题型表、session 改任意 finish()、B7 改逐模块 TDD）。设计文档已就绪，可直接按 §Detailed Implementation Plan 开工。（先 B1/B3 两个坐实 Blocker，再 B4/B5/B7，最后 Major/Nit 批量清理），之后按 §Detailed Implementation Plan 的 TDD 步骤实施。


**2026-11-09 个人错项系统实施（数据链落地，Step 1–8 + 10，全绿基线 486 测试）**。按设计文档 TDD 逐模块实现并各自单独 commit：

- `778aee0` 抽 `question-options.ts` 纯叶子（选项构造共享层，adaptive 与 mastery-round 共用，避免易混声母选项双份漂移）
- `c1d5105` `progress.ts` schema 扩展（`attemptsUsed`/`npcUsed`/`timedOut`/`chosenMedial` + `sessions`/`mastery` + `readMastery` 归一化 + `saveProgress` 配额降级 + `bumpSession`）
- `c9099ac` `Attempt` 补 `chosenWhole`（整体认读拼写题的整词 base）
- `9619d78` `mastery.ts` 错项状态机（`registerRoundSettlements` / learned 判定 / 软上限 200·100 / `activeMasteryCount` / `activeMasteryKeys`）
- `e8184be` medial 契约链（`spellErrorType` 加 medial 分支优先级 `initial>medial>tone>final` + `npc.ts` union/localHint + `server/npc.js` 白名单）
- `22748b5` `mastery-round.ts` 补弱项选题（`buildMasteryRound` + `masteryQuestionFor`，严重度 × 近期度加权）
- `3c5cdcf` `mastery-distribution.ts`（`speedDistribution` 4+1 档速度分布）
- `b639e93` 三关组件写新字段（`attemptsUsed`/`npcUsed`/`timedOut`/`chosenMedial`/`chosenWhole`）+ `App.tsx` 接 `session`/`mastery` 数据链
- `0581860` 家长报告新增"答题速度分布"区块（复用 `speedDistribution`，parent.css 加 `.speed-*`）

**一处实现期设计修订**：`npcUsed` 语义定为"孩子**主动点了提示按钮**"（三关组件各加 `hintRequested` state，仅提示按钮 handler 置位），而非设计文档字面的"= 原 `npc.used`"。原因：答错会自动触发 `npc.request`（`npc.used` 随之为 true），若 `npcUsed = npc.used`，则所有 `attemptsUsed ≥ 2` 的题都会被过滤，**错池恒空（B1 换了写法没修）**。用 `hintRequested` 后，"自己靠努力第 2/3 次答对"的题进错池（目标行为），只排除主动点提示 / 超时的记录。`hintUsed` 保持 `npc.used || wrong>0 || timedOut` 不变（兼容 `report.ts`）。

**Step 9 已完成（commit `3a23f9c`，2026-11-10 复核源码属实）**：补弱项「主动进一轮」入口已接上——练习 Tab 的「调调的挑战」卡（[src/screens/Home.tsx:353](src/screens/Home.tsx#L353)，`activeMasteryCount ≥ 5` 才渲染，卡面显示「N 处待加强 · 10 题」）+ [src/screens/Play.tsx:66](src/screens/Play.tsx#L66) 的 `MasteryRound` 混合 10 题轮（`config.mastery` 走 `buildMasteryRound` 选题，逐题委托 Tone/Word/Spell 子关渲染并合并结果，末题交回现有 `App.finish` → 自动写 session + mastery）。数据记录链（记录 → 掌握退出 → 家长可见）自此完整、可测、已提交。该批次自测基线为 **50 测试文件 / 486 用例**（文件数于 2026-11-10 实测为 50，原文记 48）；Step 9 落地后全量升到 **535 用例全绿**，`npm run build` 通过。

**当时尚未做（均已完成）**：① Step 11 的**截图级**视觉验收——2026-11-12 已用 Playwright + 系统 Chrome 补完补弱项轮次与家长报告（§7.W）；② server HTTP 冒烟——2026-11-10 已完成（§7.S）。

**2026-11-10 游戏性加强第四项已正式化：「声调打地鼠」从原型换成真实玩法（用户已回复「确认」）**。按 AGENTS.md §5，用户确认交互后回到 TDD 把假数据层整层换掉，**仓库里已无任何 fake**：

- [src/game/mole.ts](src/game/mole.ts)（130 行）不再有写死题库。`moleTurn(question, index, rand)` 直接吃 `adaptive` 的 `ToneQuestion`（目标 + 前两张干扰牌，洞号用注入的 `rand` 洗牌），所以范围筛选与错题加权自动生效；`molePace(difficulty)` 给三档各自冒头时长（轻松 3600 / 普通 2600 / 困难 1800ms）与 `difficulty.rulesFor` 的语速；`moleScore(streak) = 5 + min(streak, 5)`；`moleRecord(outcome)` 产出 `{ attempt, result }`，把敲错/逃跑翻译成标准 `Attempt` 与 `QuestionResult`。
- [src/screens/minigame/MoleRush.tsx](src/screens/minigame/MoleRush.tsx)（244 行）改收 `config / progress / onFinish / onReplay`，`buildRound(config, progress)` 生成 8 只；四态 `play / hit / duck / end`，敲中后 **420ms 命中定格**（`MOLE_HIT_MS`）再换下一只，新增**倒计时条**（`.mole-timer`，时长按档位），`advance()` 清掉上一只的提示文案。收工面板留在小游戏内，不跳 `Result`。
- [src/App.tsx](src/App.tsx) 把原 `finish()` 的档案写入抽成共享 `record(summary)`，新增 `startMinigame(config)` 与 `finishMinigame(summary)`（只写档案、不跳结算页）。因此小游戏与三关共用徽章/积分/完美侦查/session/mastery 链路，但 config 没有 `daily`/`caseId`，**不计每日打卡、不写案件星级**。
- [src/screens/Home.tsx](src/screens/Home.tsx) 入口卡改成「小游戏 / 听音快手 · 计入积分」，传 `{ mode: 1, count: MOLE_TURNS, filter, difficulty }`，跟着练习 Tab 选的范围与档位走。页面与入口的「试玩原型 · 不存进度」标签、`.mole-prototype` 说明框全部删除。
- **同日修一处与个人错项批次的接线缺口**：并发的 mastery 批次（`9619d78`）落地后，`mastery.ts` 的 `errorKeysForAttempt` / `registerRoundSettlements` 会跳过 `attemptsUsed` 缺省的 attempt，而 `moleRecord` 当时不写该字段——结果打地鼠敲错的声调**进不了错项池**、首答敲中也不推进 learned，家长报告的速度分布还把它算成「升级前记录」。已补：`attemptsUsed`（敲中 = 敲错次数 + 1，上限 3；逃跑 = 4）、`npcUsed: false`（小游戏没有提示按钮）、`timedOut = escaped`；`MoleRush` 用 `wrongTaps` ref 计数（与 `firstWrong` 同理，逃跑结算发生在计时器闭包里）。逃跑仍不进错池（`timedOut` 过滤），这是设计要的行为。

**基线与验证**：本轮自测 `vitest run` **50 测试文件 / 493 用例全绿**（红→绿见 §7.K），`npm run build` 通过（86 模块，`index-MbA1wDUd.js` 282.20 kB / gzip 102.12 kB，CSS 52.77 kB / gzip 10.57 kB）。**注意工作区是混合树**：并发的「声音报错」批次（§7.L）随后落地，合流后于 2026-11-10 11:16 复测为 **52 文件 / 533 用例全绿**——多出的 2 文件 / 40 用例属该批次，不是本轮产物；本轮自己的 4 个文件仍是 `mole.test.ts` 23 例、`MoleRush.test.tsx` 12 例、`Home.test.tsx`、`App.test.tsx` 13 例。生产构建浏览器实测：题目来自适应题库（`liǎo/liáo/liāo`、`kān/kán/kǎn`、`xiǎ/xiā/xiá` 等，早已超出旧写死池）、命中定格可见、敲错只灰牌不扣分、逃跑后 600ms 换下一只、收工评级正确；跑完 3 局写入 24 条 attempt / score 131 / sessions 3 / **14 条 active 错项**，`dailyCount` 仍 0、`caseStars` 仍 `{}`；360/375/390px 三档棋盘与收工面板**横向溢出 0**，收工两个按钮高 49px 且完整落在 667px 视口内；控制台 0 条消息。

**未验证**：`take_screenshot` 仍报 `NATIVE_BROWSER_VIEWPORT_UNAVAILABLE`，**没有截图级视觉验收**；真机敲击手感、录音听感、低端机动画性能、以及"5–8 岁孩子觉不觉得好玩"仍未验证。§7.J 列的四个粗糙点 ①②③④ **已全部修掉**（④ 见 §7.M）。

**提交状态注意**：小游戏正式化的代码被并发的一次 `git add` 扫进了 `00f21e4`（该 commit 文案仍写「打地鼠原型」，与实际内容不符）；2026-11-10 的 mastery 字段接线修复与本轮文档更新**尚未提交**（用户未要求提交）。

三关可玩的核心玩法版本已实现并通过生产构建，案件地图（主线 1–6 + 专项 A/B/C）已接入首页与顺序解锁，服务端、Docker 镜像与部署文档齐备；2026-11-12 已用当前源码重建镜像（`tone-detective:latest`，`74d59064601b`，168 MB）并完成容器 HTTP 与浏览器在线/停容器离线验收（见 §7.Y），尚未上传魔搭创空间。

**2026-11-09 游戏性加强第一批：案件剧情 + 反馈爽感 + 目标与收集系统**（本轮四项计划里的前三项；第四项「新小游戏模式」同日先交出可点原型，**已于 2026-11-10 经用户确认后正式化，见本节开头与 §7.K**）。三块都按 TDD 走完红→绿，基线从 41 文件 / 345 测试升到 **44 文件 / 388 测试**，`npm run build` 通过（81 模块，index JS 270.23 kB / gzip 98.02 kB，CSS 见 `dist`），生产构建实测过一遍首页→报案单→答题→结算→装备的完整链路：

- **案件剧情与线索**：新模块 [src/game/case-stories.ts](src/game/case-stories.ts) 给 9 个案件各写一份报案单（报案人 + 一句话案情 + 3 名嫌疑人 +  culprit 索引 + 4–6 条线索 + 结案/完美/失败文案）与纯函数 `cluesEarned` / `clueProgress`；新页面 [src/screens/CaseBrief.tsx](src/screens/CaseBrief.tsx)（报案单，点「开始侦查」才进题，首页→报案单→答题的流程由 `App.tsx` 的 `brief` 屏幕负责）；答题页页头在进度条下方新增线索点（`PlayChrome` 的可选 `clues` prop，`ToneRound` / `SpellRound` 用 `clueProgress` 计算，词语关因没有对应案件暂未接）；结算页新增 [src/components/CaseClosing.tsx](src/components/CaseClosing.tsx)：线索卡（未找到的显示「线索未找到」）+ 指认嫌疑人，点错只做「已排除」并可继续选，点中出 `Celebration` 与真凶文案。
- **反馈与爽感**：答对星屑、连对庆祝、三星宝箱开盖（`playFanfare` / `playChestOpen` 走 `src/game/audio.ts` 的 Web Audio 合成，不新增音频文件）与线索点点亮动画都在样式层实现，判定/计分/星级逻辑未改。
- **目标与收集**：新增纯逻辑 [src/game/streak.ts](src/game/streak.ts)（`dayGap` / `nextStreak` / `currentStreak` / `streakTitle`，按 `YYYY-MM-DD` 的 UTC 日差算连签）与 [src/game/gear.ts](src/game/gear.ts)（6 件装备：圆框/方框/金框眼镜 + 木柄/铜柄/星徽放大镜，解锁条件分别是入职即有、连签 3 天、完美侦查 3 次、破获 3 案、集齐 10 枚徽章）；`Progress` 新增 `dailyStreak` / `perfectRounds` / `equipped` 三个字段（key 仍是 `tone-detective-v1`，旧存档读取时补默认值，非法值回退，`equipped` 只校验 id 是否属于该槽位、**不校验是否仍解锁**，免得破过的记录被收回）；`markDailyDone` 改为同时算连签，新增 `addPerfectRound`（本局全部首答正确才 +1）、`gearStats`、`equipGear`（未解锁的 id 直接忽略）；首页 hero 新增连签药丸、"我的"Tab 底部新增 [src/components/GearPanel.tsx](src/components/GearPanel.tsx)（目标进度行 + 两槽位装备卡，锁定项禁用并显示解锁条件），`Mascot` 现在按装备画眼镜与放大镜（`data-glasses` / `data-lens`，未知 look 回退圆框+木柄），首页与结算页的调调都会戴上已装备的家伙什；结算页新增「连签 N 天，明天继续保持」与「新装备到手」奖励卡。样式集中在 [src/styles/gear.css](src/styles/gear.css)（新文件，不再往 564 行的 `home.css` 上堆）。
- **本轮没做**：真机触感/听感与截图级视觉验收（本机拿不到可视截图表面，只做了 DOM 结构、文案、计算样式与 360px 宽下的溢出检测）。四项计划里的第四项「新增小游戏模式」当时未做，同日补成可点原型（声调打地鼠，本地假数据、不写进度，见 §7.J）；**2026-11-10 用户确认交互后已按 TDD 换成真实题库与成绩入库，假数据层已删除，见 §7.K**。

**2026-11-09 修复 `sě` / `zà` 等无汉字、无录音的带调音节被读成英文字母**：根因是这类"不存在的声调组合"（如 `se` 只有 `se4` 的汉字、`za` 只有 `za1/2/3` 的汉字，`se3` / `za4` 没有任何汉字可读，也不在 1970 条录音里）在 `src/game/audio.ts` 的 `playSyllable` 里走了 `speechSynthesis` 读**原始带调拼音串**（`"sě"` / `"zà"`），浏览器把它们当成英文字母念。修法：`playSyllable` 只在拿到"真实汉字"（`audioTextFor` 或 `characterFor`）时才交给 `speechSynthesis`，否则传 `undefined`，让缺失/播放失败时回退到 **Web Audio 调型提示音**（§4.5 记录的最后一级兜底），不再读拼音串。改动只在 `src/game/audio.ts` 的 `playSyllable` 与私有 `playFile`（新增 `playToneFallback`），TDD：先在 `src/game/audio-playback.test.ts` 加两条（`s_e_3` 无字符 + 无录音 → 不再调 `speak`；`s_e_4` 有字符 → 仍 speak 该字符），先红后绿。验证：audio-playback / audio-plan / trace 三套 25 用例全绿，`audio.ts` 与测试文件 tsc 无错，`vite build`（临时目录）80 模块通过。全量 vitest 的 6 个失败（`Home` / `Result` 的 streak/gear 用例）是**既有 gear/streak/daily 的未提交 WIP**（隔离运行同样红，且不引用本次改动的任何函数），未列入本次改动。

**2026-11-07「今日侦查」升级为「今日悬案」推理游戏**：入口仍是首页顶部的 CTA（文案改「开始今日悬案」/ 完成后「今日悬案已完成」），但不再直接跳进 5 题答题，而是走完整的侦探叙事链：报案单（报案人 + 一句话案情 + 3 名嫌疑人）→ 5 道辨调题（题池取当天案件，答题时页头显示线索点）→ 结算页的「结案 · 今日悬案」线索卡 + 指认嫌疑人 + 结案文案。悬案按日期在 9 个案件故事间轮换（`src/game/daily.ts`，纯日期逻辑，无随机），当天结案后入口锁定到次日；悬案不写 `caseStars`、不发案件徽章（新增 `RoundConfig.storyId` 只挂故事与线索，`caseId` 才写星级），打卡仍记 `dailyCount` / `lastDaily`。首页「今日」Tab 新增今日悬案卡片（报案人、案情、嫌疑人）。基线 39 文件 / 322 测试（串行全绿；并行跑时 `Adventure.test.tsx` 的 1 秒 `waitFor` 会偶发超时，见 §10.53）。

**2026-11-09 单音节辨调改成「调型涂鸦」——换玩法，不只是换皮**：第一关不再是四选一。听完用手指在画板上从左边划到右边，把音高走向画出来（往上 = 升高），松手即判定。判定在新模块 `src/game/trace.ts`：把手指轨迹按水平位置重采样成 21 个音高点，竖直方向 min-max 拉伸（所以只看形状不看幅度），与四声标准调型比距离——**音高高度占 4 成、升降方向占 6 成**，取最小者作为孩子的答案；水平跨度不足 40px 或采样点少于 4 个判为误触并提示重画（不判错、不计错）。UI 是新组件 `src/screens/play/ToneTrace.tsx`（SVG 画板 + 网格 + 高低刻度 + 参考曲线 + 判定态）；轻松档直接把四条标准调型画在板上，普通/困难档判定后才显示，公布答案时正确答案那条加粗高亮、孩子那一笔退成灰色。配套改动：`ToneRound` 用画板替换四张卡（`choose` 改收 `ContourTone`，重复画同一声不重复计错、只让调调再提示一次），`Home` 的模式卡文案改成「用手指把音高的走向画出来 / 10 题 · 画调型」，README 与需求文档 5.1 同步。**计分、连击、线索、星级、自适应、存储结构全部没动**——画出来的那一声就是 `chosenTone`，`errorType` 与混淆对算法照旧。基线 41 文件 / 345 测试。

**2026-11-08 答题关卡视觉游戏化（为参赛观感）**：三关答题页原本是「白底卡片 + 一列表单」的问卷观感，本轮改成关卡化外观，**不动判定、积分、连击、线索等任何逻辑**。新增两个样式层（都不再往 599 行的 `play.css` 上堆）：`src/styles/play-game.css`（393 行：关卡网格背景、开场横幅「关卡名 + 开始侦查」1.5 秒淡出、HUD 关卡节点轨道、★ 本局得分币、监听舱、道具化底栏）与 `src/styles/play-cards.css`（284 行：声调符卡、词关/拼写关卡牌、答对星爆），在 `index.css` 里排在 `shared.css` 之后。组件侧：`ListenZone` 加播放律动（外圈波纹 + 声波柱，1100ms 自动收，`is-playing`）；`PlayChrome` 新增可选 `score`（默认 0）与关卡节点轨道（每题一格，`is-done` / `is-current`）以及开场横幅；`ToneRound` 四张卡改为「声调符号徽章 + 第 N 声 + 大号名称」，答对时卡片内爆 6 点星屑，普通/困难档不再用与声调无关的装饰柱；`tone.ts` 新增 `TONE_SYMBOLS`（ˉ ˊ ˇ ˋ）。基线 40 文件 / 328 测试（`npm test` 默认并行时 `App.test.tsx` 的 7 个用例会因 Node 26 全局 `localStorage` 覆盖 jsdom 而失败，属 §10 记录的环境问题，加 `NODE_OPTIONS=--localstorage-file=<临时文件>` 后 40/328 全绿）。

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

侦探等级按已获得徽章数升级（见习→正式→资深→金牌），首页显示当前等级、升级还差几枚徽章，调调会戴上对应帽子；帽子之外另有眼镜与放大镜两个装备槽位（见 §5.4），由连签、完美侦查、破获案件数、徽章数解锁；全部为本地进度，不涉及付费。

NPC 气泡出现后会用 `speechSynthesis` 朗读调调的台词，与题目音频互斥：开始播放题目时会取消 NPC 语音，NPC 说话时也会停掉题目音频；本地兜底气泡不朗读。

2026-11-05 已补齐断点可视化验收：用同源临时页面把生产构建嵌进固定 350 / 375 / 390 宽的 iframe，实拍首页（含案件地图与徽章墙）、三关、结算页与家长报告共 12 张，存于 [docs/screenshots/2026-11-05/](docs/screenshots/2026-11-05/)；三档宽度下均无横向溢出，底部主按钮完整落在 667 高视口内。截图来自 iframe 尺寸模拟（DPR 1.25），不是真机。

Vitest 已接入，当前基线 **53 个测试文件、538 个测试**（2026-11-10 14:03 实测全绿），覆盖标调、音节数据、词语数据与逐音节覆盖、单字兜底表与录音选字、录音清单、拼写、案件定义/出题池/解锁、案件故事（报案单/嫌疑人/线索/结案文案）、今日悬案按日期轮换、调型涂鸦判定、自适应、难度规则、掌握升级、侦探等级、报告、存储（含案件星级、积分、连签、完美侦查、已装备、sessions/mastery 归一化与配额降级）、个人错项状态机（错项 key 反推/learned 推进/软上限裁剪）、补弱项选题、补弱项轮次的页头计数与末题按钮文案（`Play.tsx` 外层进度透传）、答题速度分布、连签与装备解锁规则、装备面板、徽章、三关交互（含 10 秒窗口、重听限制、连击与每题积分、线索点、attemptsUsed/npcUsed/timedOut 新字段）、报案单页与结案指认组件、App 流转（含案件徽章发放/不达标不发放、结算页庆祝新解锁装备、换装写回、小游戏成绩入库与错项池接线、未敲就退出不写存档）、首页（含徽章分组与剪影、连签药丸、按装备渲染、小游戏入口卡传范围与档位）、家长门禁与速度分布区块、结算页（含连签与新装备文案）、打地鼠真实逻辑层与页面交互（自适应出题/三档节奏/计分/评级/敲中定格/敲错计数/逃跑/收工/重开/错项池与速度分桶）、NPC 服务与服务端 HTTP 边界、NPC 语音调度、录音播放、合成兜底用字与清单缺失降级、离线注册与 Service Worker 缓存策略、答题页声音报错（载荷打包/音频来源记录/按钮三态/未配置兜底/限流），全部通过；期间修复了词语关答错后错字块不显示的问题。

真实录音已生成并接管题目播放：`scripts/generate_audio.py` 用 edge-tts（`zh-CN-XiaoxiaoNeural`）产出 1970 条 mp3（770 个词 + 1200 个可读单音节），`manifest.json` 与磁盘一致；2026-11-05 在生产构建（4371 端口）逐个 `fetch` 全部 1970 条，均为 `200 audio/mpeg`，`/audio/manifest.json` 返回 `Cache-Control: no-cache`，三关实播 mp3，语音合成只剩 NPC 台词与 408 个没有录音的带调组合。两轮 F0 质检把 30 个被合成器读错调的多音字换成单音字重录，并把 4 个无字可用的声调退回语音合成；剩余 59 个可疑轮廓文件已确认无法靠换字修复，需人工复听。2026-11-06 已把复听做成可操作的清单页 [docs/audio-review.html](docs/audio-review.html)（逐组连听四声、显示脚本实测值与可疑原因、可标保留/重录并导出清单），**当天已由用户完成 59 条判定：32 条需重录、27 条保留、0 条待判定**，需重录清单入库在 [scripts/audio-retake.txt](scripts/audio-retake.txt)；导出的"需重录"清单可直接喂给 `python scripts/generate_audio.py --only scripts/audio-retake.txt` 定向重录（2026-11-06 补）。但 2026-11-06 复听后又实测了一轮：同一批文件用 `-20%` / `+20%` 语速重合成，一声的下降斜率没有变好（如 `w_o_1` −5.09 → −5.31 / −5.75），换音色和换同音字此前已确认无效，所以**定向重录只能修"读错调"，修不了这 32 条的轮廓**；真人发音替换那 32 个 mp3 才是有效路径，见第 10 节第 49 条。2026-11-06 用户仍按流程把 32 条按重录清单删除，并跑 `npm run audio:plan && npm run audio:gen`：32 条已用 edge-tts 重新合成，`public/audio` 回到 1970 条、`manifest.json` 与磁盘一致（`server/audio-manifest.test.js` 通过），但按 §10.49 轮廓与听感不变，等价的真人替换（§9 P0 选项①）尚未发生。当前**没有**用真实 Key 联调模型、**没有**实际部署上线；小红书参赛帖发布与官网提交是用户侧待办。

---

## 1. 不可破坏的约束

1. **内容必须全量覆盖**
   - 23 声母、24 韵母、402 个有效基本音节；带调音节共 **1321** 个（每个基本音节各覆盖 1–4 声；剔除现代汉语里不存在的声调组合——2 个手工确认的 `ruō`、`diú`，与 285 个「字典里没有任何汉字读它」的组合，名单见 `src/data/nonexistent-tone-syllables.ts`，§7.AP）。
   - 16 个整体认读音节、零声母、三拼音节都要能出题。
   - 不得只练 `ma`，不得出现非法组合（如 `b + ü`），**也不得出现没有任何汉字读它的音节**（dián、zē 这类出题时放不出声音）。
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
npm test           # vitest run，当前 53 个文件 538 个测试（Node 26 需 NODE_OPTIONS=--localstorage-file=<临时文件>，见 §10.51）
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
- 2026-11-10 用含个人错项系统（mastery）+ 声音报错 + 打地鼠正式化的最新源码重建镜像 `tone-detective:latest`（ID `278657c248e4`，多阶段 node:20-alpine）：容器 `td-mastery-2` 以 17860:7860 起（本机 7860 被占），`/api/health` 返回 `{"ok":true,"npc":"fallback","report":"fallback"}`；`POST /api/npc` 带 `errorType=medial` 校验放行（503 `npc_not_configured`，非 400）；`/` 出 index.html、`/sw.js` 出 Service Worker，静态与 SPA 回退均正常。容器已清理。
- 2026-11-12 用当前源码（含 favicon、SW v3、静态 404 硬化）重建镜像 `localhost/tone-detective:latest`（ID `74d59064601b`，**168 MB**）：首建为 310 MB，原因是运行阶段 `npm ci --omit=dev` 仍把 phaser/react/react-dom（约 146 MB）装进镜像；把三者移到 `devDependencies`、运行阶段只留 express 后重建。分层约 base 138 MB + `dist` 25.3 MB + 生产依赖 4.37 MB + `server` 48.1 kB。容器 `td-verify-1112` 以 17862:7860 完成 HTTP 与浏览器在线/停容器离线验收后删除，详见 §7.Y。
- 2026-11-13 补 `/api/*` 请求体错误统一 JSON（非法 JSON 400、超限 413）后重建镜像（ID `7901cfef4ced`，**168 MB**）：容器 `td-api-1113b` 以 17864:7860 复验——health 200、`/api/npc` 与 `/api/report` 的非法 JSON 均 `400 application/json`（`{"error":"invalid_json"}`）、9000 字符填充的超限请求体均 `413 application/json`（`{"error":"payload_too_large"}`）、缺失 mp3 仍 `404 text/plain`、`/api/missing` 404 JSON、`/sw.js` 为 `shell-v3`、首页 200；容器已删除。本次产物又被同日稍晚的 gzip 批次取代（见下条；同日稍早的 `90c2153a16da` 只含 400 分支，亦已被取代）。
- 2026-11-13 稍晚给服务端加 `compression` 启用 gzip 后重建镜像（ID `d0769af3f7a8`，**168 MB**，已被 2026-11-16 重建取代）：容器 `td-gzip-1113` 以 17865:7860 复验——JS 带 `Accept-Encoding: gzip` 返回 `Content-Encoding: gzip`、下载 105,043 B（不带 gzip 为 307,127 B），`b_a_1.mp3` 仍 `audio/mpeg` 且无 `Content-Encoding`（不压），非法 JSON 400 JSON、超限 413 JSON、缺失 mp3 404 text/plain、`/sw.js` shell-v3、health 200 均不变；容器已删除。运行依赖为 express + compression（见 §7.AB）。
- 2026-11-16 用当前源码（含 §7.AE–AH 前端：结算再听、互动档案板覆盖首页与全部案件、地图场景贴纸、音频检查页、音频补录）重建镜像 `tone-detective:latest`（ID `8de6ebca32ce`，**168 MB**，已被 2026-11-18 重建取代）：容器 `tone-accept` 以 4345:7860 完成 HTTP 冒烟（index 哈希 `index-rwAlKirw.js` / `index-C2BIUKOg.css` 与本地构建一致、manifest 1979 条、gzip / 404 / SPA / sw-v3 / 安全头全过）与浏览器 23 项断言（含停容器后同一上下文离线重载、重启恢复），详见 §7.AI；容器已删除。旧 `d0769af3f7a8` 变为无 tag 悬空镜像，保留未删。
- 2026-11-18 用含 §7.AJ/AK 新录音（m_u_2 / w_o_4 force 重合成）的当前源码重建镜像 `tone-detective:latest`（ID `2bbdd1eba846`，**168 MB**，当前 `latest`）：容器 `tone-accept2` 以 4345:7860 冒烟——health 200、index 哈希不变、两条 mp3 传输 6192 / 6336 B 与磁盘一致、manifest 1979、sw-v3、gzip、缺失 mp3 404；容器已删除。前端零改动，浏览器验收沿用 §7.AI 的 23 项断言（同一前端哈希）。详见 §7.AL。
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
npm run audio:candidates    # 为重录清单合成双源候选（拼音串源/小艺音色）+ F0 筛选，写 scripts/audio-candidates.json，不碰生产
npm run audio:candidates:review  # 生成 docs/audio-candidates.html 对比复听页
python -m http.server 4399  # 在项目根目录起临时服务
# 打开 http://127.0.0.1:4399/docs/audio-review.html（也可以直接双击该 HTML）
# 候选对比页 http://127.0.0.1:4399/docs/audio-candidates.html（同样可双击）
python scripts/generate_audio.py --only scripts/audio-retake.txt   # 只重录判定为重录的那几条（见下方警告）
```

- 复听页把 59 个可疑文件按底音节分成 51 组，每组列出四声的汉字、带调拼音、脚本实测 span/mean 与可疑原因，可单条播放、连听四声、只连听可疑条（默认截掉 0.8 秒之后的尾部静音；实测这批文件语音都在 0.51 秒内结束）。
- 每条可标"保留 / 重录"，页面上的判定只存在浏览器 localStorage（`tone-detective-audio-review-v1`）；用"导出判定清单"复制成文本交回后，由 AI 写进仓库。2026-11-06 那一轮的 32/27 判定已被 **2026-11-19 轮取代：20 需重录 / 37 保留 / 2 待判定**（§7.AM）——重录清单仍是 [scripts/audio-retake.txt](scripts/audio-retake.txt)（20 条版），保留与待判定名单见 §7.AM。
- `generate_audio.py --only` 接受文本文件路径或逗号/空格分隔的文件名，强制覆盖这几条并刷新清单，不需要先手工删 mp3；换音色小批试听同样用 `--only --voice`。**但同字同音色 force 修不了声调轮廓**（§7.AL 独立复核轨迹逐项不变）：20 条重录清单已改用双源候选测试（`npm run audio:candidates`，§7.AM）——拼音串源只修「多音字读错调」类（3/20 达标），小艺音色修部分一声（11/20 达标、四声仍弱），7 条双法不达标待真人；候选接不接收以用户在对比复听页的听感判定为准，F0 达标只是粗筛。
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
| [src/game/daily.ts](src/game/daily.ts) | 今日悬案：按 `YYYY-MM-DD` 在 9 个案件故事间轮换（纯日期逻辑，无随机） |
| [src/game/case-stories.ts](src/game/case-stories.ts) | 9 个案件的报案单文本（报案人/案情/3 嫌疑人/真凶/线索/结案文案；2026-11-13 起每案带场景 emoji、每名嫌疑人带脸部 emoji）与 `cluesEarned`、`clueProgress` 线索计数纯函数 |
| [src/game/streak.ts](src/game/streak.ts) | 每日连签纯逻辑：`dayGap` 日差、`nextStreak` 打卡后连签、`currentStreak` 今天还有效吗、`streakTitle` 文案 |
| [src/game/gear.ts](src/game/gear.ts) | 侦探装备定义（6 件、槽位、解锁条件 `requires(stats)`）、`unlockedGear`、`looksFor`、`gearLabel`；不依赖 `progress.ts` |
| [src/game/difficulty.ts](src/game/difficulty.ts) | 三档答题节奏：语速、10 秒窗口、播放次数、是否显示调型曲线 |
| [src/game/score.ts](src/game/score.ts) | 每题积分：首答 10 分、提示/重试/超时后答对 5 分、公布答案 0 分；`sumPoints` 汇总本局得分 |
| [src/game/upgrade.ts](src/game/upgrade.ts) | 按当前档位近期首答正确率给出升档建议（只升不降） |
| [src/game/level.ts](src/game/level.ts) | 侦探等级：按徽章数映射等级、帽子样式与下一级 |
| [src/game/adaptive.ts](src/game/adaptive.ts) | 过滤、加权抽样、生成三类题目、30% 新题配额；`caseId` 存在时改用案件出题池 |
| [src/game/progress.ts](src/game/progress.ts) | `Attempt` / `Progress` 类型、localStorage 读写、成就徽章与 9 枚案件徽章、徽章回填、每日完成与连签 `dailyStreak`、`perfectRounds`、`gearStats` / `equipGear`、案件最佳星级、累计积分；`Attempt.difficulty` 为可选字段 |
| [src/game/report.ts](src/game/report.ts) | 家长报告统计、星级阈值 |
| [src/game/audio.ts](src/game/audio.ts) | 音频清单优先、`speechSynthesis` 兜底、Web Audio 音效/调型提示音；`speakNpc` 朗读 NPC 台词并与题目音频互斥 |
| [src/game/offline.ts](src/game/offline.ts) | 生产构建注册 `sw.js`；非生产、不支持或注册失败时静默跳过 |
| [public/sw.js](public/sw.js) | Service Worker：安装时预缓存外壳与静态资源、清理旧缓存、导航网络优先并回退缓存、离线提示页、`/api` 不拦截 |
| [src/main.tsx](src/main.tsx) | 应用入口：渲染 `App` 并调用 `registerOffline()` |
| [src/game/npc.ts](src/game/npc.ts) | 本地提示模板、`askNpc` 请求与超时回退 |
| [src/game/issue.ts](src/game/issue.ts) | 声音报错唯一入口：组装题目与音频载荷、`POST /api/report`、错误码归一化 |
| [src/screens/play/ReportButton.tsx](src/screens/play/ReportButton.tsx) | 题干行「报错」按钮：报错 / 送出中 / 已报错 / 报错失败（可重试） |
| [src/game/round.ts](src/game/round.ts) | `RoundSummary` / `QuestionResult` 类型 |
| [src/game/spell.ts](src/game/spell.ts) | 拼写题纯逻辑：空选择、正确答案、完整性、拼合、判定、错误类型 |
| [src/game/mole.ts](src/game/mole.ts) | 「声调打地鼠」真实逻辑层：`molePace`（三档冒头时长 + 语速）、`moleTurn`（吃 adaptive 的 `ToneQuestion`，洞号洗牌）、`moleScore`（连对加成封顶）、`moleVerdict`、`moleRecord`（产出 `Attempt`/`QuestionResult`，含 `attemptsUsed`/`npcUsed`/`timedOut`）；**假数据层已删除** |
| [src/screens/Home.tsx](src/screens/Home.tsx) | 首页、案件地图、覆盖展示、范围筛选、三种模式、每日悬案（挂载 `DailyCaseBoard` 档案板）、连签药丸、记录与徽章、侦探装备 |
| [src/screens/CaseBrief.tsx](src/screens/CaseBrief.tsx) | 报案单页：案情 + 3 名嫌疑人 + 「开始侦查」，由 `App.tsx` 在进入答题前插入 |
| [src/components/CaseMap.tsx](src/components/CaseMap.tsx) | 案件地图卡片：锁定态、已得星级、题量、开始案件 |
| [src/components/DailyCaseBoard.tsx](src/components/DailyCaseBoard.tsx) | 首页今日悬案「案件档案板」：档案夹标签 + 待侦破/已破案印章、调调引导气泡、报案条（场景 emoji + 听报案朗读）、3 张嫌疑人拍立得（点按揭示特点并朗读、已查 n/3）、破案三步路径与出发破案 CTA；朗读只走 `speakNpc` |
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
| [src/components/Mascot.tsx](src/components/Mascot.tsx) | 调调 SVG：表情、侦探帽（无/鸭舌帽/猎鹿帽/皇冠）与装备外观（`glasses` 圆框/方框/金框、`lens` 木柄/铜柄/星徽，未知值回退默认） |
| [src/components/CaseClosing.tsx](src/components/CaseClosing.tsx) | 结算页结案卡：线索卡列表 + 指认嫌疑人（点错只标「已排除」，可继续选）+ 真凶文案 |
| [src/components/Celebration.tsx](src/components/Celebration.tsx) | 全屏庆祝横幅（案件告破、悬案完成等一次性反馈） |
| [src/components/GearPanel.tsx](src/components/GearPanel.tsx) | 侦探装备面板：目标进度行 + 眼镜/放大镜两个槽位，锁定项禁用并显示解锁条件 |
| [src/screens/play/types.ts](src/screens/play/types.ts) | `RoundProps` / `Status` 共享类型 |
| [src/screens/Result.tsx](src/screens/Result.tsx) | 结算页、星级、错题复盘、结案与指认、三星宝箱、连签提示、新装备奖励 |
| [src/screens/Parent.tsx](src/screens/Parent.tsx) | 算术门禁、家长报告、重置进度 |
| [src/screens/minigame/MoleRush.tsx](src/screens/minigame/MoleRush.tsx) | 「声调打地鼠」正式页：5 洞棋盘、`play/hit/duck/end` 四态、420ms 命中定格、倒计时条、HUD 与评级、再来一局；题目走 `buildRound(config, progress)`，结算经 `onFinish` 交 App 写档案，自己不碰 localStorage |
| [src/App.tsx](src/App.tsx) | 页面状态机、进度写入、徽章结算 |
| [src/styles/index.css](src/styles/index.css) | 样式入口，按原层叠顺序导入下列模块 |
| [src/styles/base.css](src/styles/base.css) | 变量、重置、`app-shell`、按钮基础 |
| [src/styles/home.css](src/styles/home.css) | 首页与范围筛选 |
| [src/styles/cases.css](src/styles/cases.css) | 案件地图卡片与 3 列网格、报案单页（旧首页 `.daily-*` 死样式已于 2026-11-13 删除） |
| [src/styles/daily-case.css](src/styles/daily-case.css) | 首页案件档案板：档案夹/横格纸/印章/引导气泡/报案条/嫌疑人拍立得/三步路径/CTA 与动效、减少动态偏好、380px 断点 |
| [src/styles/play.css](src/styles/play.css) | 三关交互与答题卡 |
| [src/styles/result.css](src/styles/result.css) | 结算页 |
| [src/styles/parent.css](src/styles/parent.css) | 家长门禁与报告 |
| [src/styles/shared.css](src/styles/shared.css) | 声调颜色、动画、减少动态偏好、断点 |
| [src/styles/gear.css](src/styles/gear.css) | 连签药丸、侦探装备卡（锁定/已装备）、结算页连签与新装备奖励 |
| [src/styles/minigame.css](src/styles/minigame.css) | 打地鼠：网格背景、洞口与土堆、地鼠牌冒出/命中/敲错动画、倒计时条、HUD、收工面板与「成绩已保存」说明、380px 断点 |
| [server/index.js](server/index.js) | 进程入口：读取 PORT/HOST 并监听 |
| [server/app.js](server/app.js) | `createApp()`：静态服务、健康检查、限流（NPC 30/分、报错 5/分）、NPC 与报错路由、SPA 回退 |
| [server/npc.js](server/npc.js) | 模型代理、输入校验、输出归一化、缓存、503 兜底 |
| [server/report.js](server/report.js) | 声音报错：白名单校验/截断、GitHub Issue 创建（标题/正文/复现步骤）、未配置 503、上游 502 |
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
- 每个基本音节固定生成 4 个声调，再剔除两类不存在的组合：`EXCLUDED_TONE_SYLLABLE_IDS`（手工确认的 `ruō` r_uo_1、`diú` d_iu_2）与 `NONEXISTENT_TONE_SYLLABLE_IDS`（[nonexistent-tone-syllables.ts](src/data/nonexistent-tone-syllables.ts)，285 条，CJK 基本区逐字取全部读音后仍无任何汉字能读它），共 **1321** 个带调音节。
- `COVERAGE`（[syllables.ts](src/data/syllables.ts)）自动计算 23 / 24 / 402 / 1321，首页直接使用，不要在 UI 里另写死数字。
- 1321 = 402 × 4 = 1608 减去 287 个不存在的组合。剩下的每个组合都至少有一个汉字能读（可能是生僻字），所以**不会再出现“出题但放不出声”**；录音缺失时用该汉字走语音合成，仍有调型提示音兜底。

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
- 语音合成兜底用字与录音用字同源：`playSyllable` 先取 `audioTextFor`，取不到才退回 `characterFor`；**只有拿到真实汉字时才交给 `speechSynthesis`**，没有汉字时不再读带调拼音串（浏览器会把 `"sě"`/`"zà"` 念成英文字母，2026-11-09 修复），而是回退到 Web Audio 调型提示音。
- 单音节汉字兜底是 1200 / 1606 有录音（原始 402×4=1608 减去 2 个不存在的 `ruō`/`diú`）；其余带调组合没有录音，多为不存在的声调组合（如 `bán`、`fǒ`，含 4 个 `AUDIO_SKIP`）。**有汉字**的退回读该汉字；**没有汉字**的（多为不存在的声调组合，如 `sě`/`zà`）退回播放调型提示音，不读拼音串。
- 兜底表在 [single-char-fallbacks.ts](src/data/single-char-fallbacks.ts)，按基本音节记录 1–4 声的汉字；优先常用字与单音字，缺少时使用 GB2312 次常用字。`ti4` 按用户要求指定为"替"。
- 播放不等待 `ended`，不阻塞答题；单听语速偏慢时靠 `playbackRate` 加速。
- `lastPlaybackInfo()`（`src/game/audio.ts`）记录最近一次播放的来源（`file` 录音 / `speech` 语音合成 / `tone` 调型提示音）与文件、语速；答题页「报错」用它告诉开发者孩子实际听到的是哪一路。不要绕过它自己猜音频来源。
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

- 今日悬案（原「每日侦查」）：模式 1，5 题，`daily: true` + `storyId`；题池取当天悬案对应的案件池，故事与线索走 `case-stories`，结算页做线索卡与指认；完成后当天禁用，重玩不重复计每日，且**不写 `caseStars`、不发案件徽章**。
- 范围筛选：`all / simple / compound / nasal / triple / whole`，位于首页；词语关不受筛选影响。
- 答题节奏（[difficulty.ts](src/game/difficulty.ts)）：
  - 轻松：0.9x、显示调型曲线、不限时、不限重听。
  - 普通：1.0x、隐藏调型曲线、10 秒窗口、总共可播放 3 次（首播 + 重听 2 次）。
  - 困难：1.1x，其余同普通。
  - 计时从第一次点播放开始；每道题重置，答题后停止。超时后仍可继续选，但该题不计首答正确，结果页显示"超时后作答"。
- 答错可以无限重试，没有失败结算；错误选项会被禁用/标记，具体见 [screens/play/](src/screens/play/)。
- 答对或公布答案后仍可点「播放声音 / 慢速」反复听：`useListenSession` 在 `answered` 后只播放，不再启动 10 秒窗口，也不消耗重听次数（2026-11-10）。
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

- localStorage key：`tone-detective-v1`（[progress.ts:36](src/game/progress.ts#L36)）。
- `Progress`：`attempts`、`badges`、`dailyCount`、`lastDaily`、`caseStars`、`score`、`dailyStreak`、`perfectRounds`、`equipped`。
- 连签（`streak.ts`）：`markDailyDone` 用 `nextStreak(旧值, lastDaily, 今天)` 更新 `dailyStreak`——昨天签过则 +1，隔天没签回到 1，同一天重复打卡不再涨；展示用 `currentStreak` 判断"今天的连签还有效吗"（`lastDaily` 早于昨天记 0），所以断签后首页会说「今天还没出勤，来破一桩悬案」。
- **装备解锁用的是 `Progress.dailyStreak` 原值**（`gearStats`），不是 `currentStreak`：断签会让连签回到 1，但已经拿到的装备不会因此变回锁定，已装备的 id 也不会在读档时被收回（`loadProgress` 只校验 id 是否存在且属于该槽位）。这是刻意的——只奖励不惩罚。
- `perfectRounds`：`App.finish` 在本局"每题都首答正确"时 `addPerfectRound`；和 `badges.length`、`casesCleared`（`caseStars` 中 ≥1 星的案件数）一起作为 `gear.ts` 六件装备的门槛（连签 3 天 / 完美侦查 3 次 / 破获 3 案 / 集齐 10 枚徽章）。
- `equipped` 为 `{ glasses, lens }`，默认圆框 + 木柄；`equipGear` 忽略未解锁与跨槽位的 id，因此 UI 点锁定卡片不会污染存档。
- `score` 为累计积分，旧存档读取时默认 0，不需要升级 storage key；`addScore` 只接受正整数，非法值原样返回。
- `Attempt` 关键字段见 [progress.ts:7](src/game/progress.ts#L7)：`level`、`syllableId`、`base`、`initial`、`final`、`tone`、`chosenTone`、`chosenInitial?`、`chosenFinal?`、`wordId?`、`correctFirstTry`、`hintUsed`。
- 最多保留 5000 条记录。
- 徽章共 14 枚（[progress.ts:39](src/game/progress.ts#L39)）：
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
- 案件叙事：点案件卡（或今日悬案 CTA）先进 [CaseBrief](src/screens/CaseBrief.tsx) 报案单，点「开始侦查」才开始出题；答完在结算页看线索卡并指认真凶（[CaseClosing](src/components/CaseClosing.tsx)）。线索数 = `cluesEarned(首答正确数, 题数, 线索总数)`：全对拿满，否则 `floor(正确数 × 总数 / 题数)` 且最多差一条；答题页页头的线索点在达到对应首答正确数时逐个点亮。
- 指认错人只把该嫌疑人标成「已排除」并可继续选，没有失败结算；找齐全部线索用 `story.perfect` 文案，否则用 `story.solved`。
- 首页徽章墙分为"侦查成就"5 枚与"案件徽章"9 枚两组，案件徽章以案件标题作为名称。
- 自由练习的三种模式与范围筛选仍然保留，不受案件解锁限制；词语关不参与案件地图。

### 5.7 离线缓存

- 注册入口：[src/game/offline.ts](src/game/offline.ts)，由 [src/main.tsx](src/main.tsx) 调用；只在 `import.meta.env.PROD` 为真时注册，URL 按 `document.baseURI` 相对解析（`./sw.js`），兼容子路径部署。
- `sw.js` 缓存名 `tone-detective-shell-v3`，前缀 `tone-detective-` 用于识别本项目的缓存。
- `audio/manifest.json` 单独处理：以 `{ cache: 'reload' }` 回源，成功则更新缓存，失败回退缓存副本，网络与缓存都没有时返回 `{"files":[]}`，保证清单变更后不会被旧缓存锁死。
- 安装（install）：拉取应用外壳 `./` 并缓存，再解析 HTML 中的同源 `src`/`href` 资源逐个缓存，同时尝试缓存 `audio/manifest.json`；单个资源失败不阻塞安装，完成后 `skipWaiting()`。
- 激活（activate）：删除同前缀的旧缓存（保留当前版本与其他站点缓存），然后 `clients.claim()`。
- 导航请求：网络优先，成功时刷新缓存的 `./`；失败时回退到缓存外壳，再回退到 `./index.html`，都没有则返回内置的中文离线提示页（503）。
- 静态资源：缓存优先，未命中再请求网络并把 200 响应写入缓存；失败返回 504。跨域、非 GET、`/api` 请求一律不拦截、不缓存。
- 离线时 NPC 请求自然失败，沿用既有 `npc.ts` 的本地提示兜底；练习记录仍写 localStorage。
- 局限：首次必须联网打开一次；录音文件只有联网播放过才进缓存（2026-11-06 容器实测：SW 接管后播放过的 `sh_a_1.mp3` / `h_a_2.mp3` 确实进入缓存，停服后仍可取到 `audio/mpeg`；未缓存的录音离线取回 504，回退语音合成）；修改缓存策略要手动提升 `CACHE_NAME`；已废弃的哈希资源会留在缓存里，依赖浏览器配额回收。
- 离线深链（`/parent` 这类）的回退只对 navigation 请求生效，用 `fetch()` 探会得到 504，见第 10 节第 46 条。

### 5.8 小游戏：声调打地鼠（已正式化，计入积分与错项）

- 入口：首页「今日」Tab 的「小游戏 / 听音快手 · 计入积分」区块 →「声调打地鼠」卡；由 `App.tsx` 的 `minigame` 屏幕承载，`startMinigame(config)` 进入，返回即回首页。入口卡把练习 Tab 当前选的**范围筛选**与**难度档**一起带进去（`{ mode: 1, count: 8, filter, difficulty }`）。
- 出题：`buildRound(config, progress)` 走 `adaptive`，所以范围筛选、错题声调加权、案件池之外的自由练习规则全部生效；`moleTurn` 取目标 + 前两张干扰牌（同音节不同声调），洞号在 5 个洞里洗牌。
- 节奏：`molePace` 按档位给冒头时长（轻松 3600 / 普通 2600 / 困难 1800ms）与语速（0.9 / 1.0 / 1.1）；敲中后 420ms 命中定格再换下一只，逃跑后 600ms 间隔；棋盘上方有倒计时条。牌数固定 3 张（未做按档位加牌）。
- 计分：`moleScore(streak) = 5 + min(streak, 5)`，连对越多加越多，敲错与逃跑只断连对、**不扣分**（只奖励不惩罚）。收工按敲中率给金牌 / 熟练 / 见习侦探。
- 成绩入库：`onFinish` → `App.finishMinigame` → 共享 `record(summary)`，写 attempts、累计积分、徽章、完美侦查、`sessions + 1`、mastery 错项登记与 learned 推进。**不跳结算页**（收工面板自带「再来一局 / 返回首页」）。config 无 `daily`/`caseId`，所以**不计每日打卡、不写案件星级、不影响案件解锁**。
- 错项接线：`moleRecord` 写 `attemptsUsed`（敲中 = 敲错次数 + 1，上限 3；逃跑 = 4）、`npcUsed: false`（无提示按钮）、`timedOut = escaped`。敲错后敲中的题进错项池（`${base}_tone_${目标声调}`），首答敲中推进 learned；逃跑因 `timedOut` 被过滤，不进池。家长报告的「答题速度分布」与「易错项/混淆对」都能看到这一局。
- 退出保护：本局已有记录时点「返回」会 `window.confirm` 提示成绩不保存；收工面板上的两个按钮不再询问（成绩已落库）。
- 历史：2026-11-09 曾是「本地假数据 + 不存进度」的可点原型，用户确认交互后于 2026-11-10 整层替换，假数据层与所有原型标签已删除。原型期记录见 §7.J，正式化过程见 §7.K。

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

### `POST /api/report`

请求（只接受白名单字段；`questionId`、`label`、`reason`、`mode` 必填）：
```json
{
  "reason": "audio",
  "mode": 1,
  "questionId": "m_a_2",
  "label": "má",
  "base": "ma",
  "initial": "m",
  "final": "a",
  "tone": 2,
  "difficulty": "normal",
  "caseId": "case1",
  "audioFile": "m_a_2.mp3",
  "audioSource": "file",
  "rate": 1,
  "clientAt": "2026-11-10T08:00:00.000Z",
  "url": "https://example.com/",
  "userAgent": "...",
  "build": "./assets/index-xxxx.js"
}
```

成功响应（201，issue 已创建）：
```json
{ "ok": true, "issue": { "number": 12, "url": "https://github.com/owner/repo/issues/12" } }
```

状态码：
- `400 {"error":"invalid_report"}`：缺字段或枚举/数值非法。
- `429 {"error":"rate_limited"}`：单 IP 超过 5 次/分钟。
- `503 {"error":"report_not_configured"}`：没有 `GITHUB_TOKEN` 或 `GITHUB_REPO`（前端按钮显示「报错失败」，不假装成功）。
- `502 {"error":"report_failed"}`：GitHub 拒绝、超时或网络失败。

issue 标题形如 `[声音报错] má（m_a_2） · 二声`，正文含题目参数表、复现步骤与原始 JSON；`GITHUB_ISSUE_LABELS` 非空时会带标签（标签必须已存在于仓库，否则 GitHub 会 422 → 502）。

### 其他

- `GET /api/health` → `{ ok: true, npc: 'configured' | 'fallback', report: 'configured' | 'fallback' }`。
- 静态文件来自 `dist/`；无扩展名的非 `/api` 路径回退 `dist/index.html`；带扩展名但文件不存在的路径返回 `404 text/plain`，避免 Service Worker 把 HTML 缓存成脚本/音频（2026-11-12 起，见 §7.X 与 §10.45）。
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
- 新发现两个坑，记入第 10 节第 45、46 条：SPA 回退会把缺失的 `/audio/*.mp3` 变成 200 HTML 并被 SW 当录音缓存（2026-11-12 已修，见 §7.X）；`fetch()` 发的不是 navigation 请求，不能用它验离线深链。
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
- 魔搭创空间实际上传与公网访问（本机镜像已于 2026-11-12 用当前源码重建并通过容器在线/离线验收，见 §7.Y；上传后仍需在公网 HTTPS 下复核 SW 激活与首次加载耗时）。
- 真机与微信/iOS 内置浏览器下的实际断点观感（断点截图已用 iframe 尺寸模拟完成，见第 7 节；真机仍未测）。
- iOS Safari、微信内置浏览器的语音合成与自动播放策略。
- 真实录音在真机/耳机下的音量一致性、语速与自然度；本机只验证了文件加载与实际播放，听感未验收。
- 59 条可疑录音的**听感判定已完成**（2026-11-06：32 需重录 / 27 保留，见 §7）。那 32 条已按 §7.B1 删除后用 edge-tts 重新合成补回，**轮廓与听感不变**（§10.49）：一声收尾下降（`wā / wō / wū / ēng` 一类）在真实答题里到底会不会让孩子误判成四声，仍然只有脚本值和"一个人说不好听"，没有对照听测；换语速已实测无效，真人替换、或接受现状并在参赛说明里写明，都还没定。
- NPC 语音在真实设备上的发声、音色、音量；headless 浏览器只能确认调用时机与朗读文本；NPC 语音与题目录音切换的实际听感同样未听。
- 408 个没有录音的带调组合（4 个 `AUDIO_SKIP` + 404 个无汉字音节）在真实设备上的合成读音；`děi` 可能被读成 `dé`。容器里已实测这类音节的回退会被触发（`pǎ / sǔ / fà`），但真实发声未听。
- 离线缓存在**真机 airplane-mode**、iOS Safari / 微信内置浏览器、Service Worker 更新替换流程下的表现；本机已用"停掉服务端"的方式在容器构建中验证过重载、深链、答题、录音缓存命中与未命中回退（见 §7.A），但那不是设备断网，也不是 HTTPS。
- 自动化测试缺口：真实语音、真机与部署后环境无法在本机自动验证；纯视觉断点仍依赖人工检查。

### 7.E 今日悬案（2026-11-07，TDD）

- 先写测试后实现，红灯确认过：`src/game/daily.test.ts`（7 个：同日稳定、次日顺延、9 天覆盖全部、跨月跨年、非法日期回退、故事与案件对齐）、`Home.test.tsx`（悬案卡片内容 + CTA 传 `storyId`）、`CaseBrief.test.tsx`（`storyId` 走今日悬案抬头）、`Result.test.tsx`（`结案 · 今日悬案` + 线索卡与嫌疑人）、`ToneRound.test.tsx`（`storyId` 也有线索点）、`App.test.tsx`（首页 → 报案单 → 5 题 → 结案 → 指认 → 回首页锁定，且 `caseStars` 仍为 `{}`）。
- 实现：`src/game/daily.ts`（日期轮换）、`RoundConfig.storyId`（只挂故事不写星级）、`buildRound` 用 `caseId ?? storyId` 选池、`CaseBrief` / `Result` / `ToneRound` / `SpellRound` 用 `caseId ?? storyId` 解析故事与线索、`Home` 顶部 CTA 改走报案单并在「今日」Tab 增加悬案卡片、`cases.css` 增加 `.daily-case*` 样式。
- 结果：`tsc --noEmit` 通过；`vitest run` 39 文件 / 322 测试，`--maxWorkers=1` 串行全绿（默认并行时 `Adventure.test.tsx` 有 1 条既有时间敏感用例偶发超时，见 §10.53）。
- **浏览器实测（2026-11-07，生产构建 `.tmp-dist` + headless Edge + CDP）**：首页出现「今日悬案」卡片（案件 2 · 声母第一组、报案人、3 名嫌疑人）→ 点 CTA 进报案单（抬头「今日悬案 · 案件 2」，3 名嫌疑人）→ 5 题辨调（页头 4 个线索点）→ 结算页出现「结案 · 今日悬案」与线索卡 → 依次点嫌疑人直到「案件告破！」→ 回首页入口变「今日悬案已完成」且禁用、卡片角标「今日已完成」；`localStorage` 里 `dailyCount: 1`、`lastDaily: 2026-11-07`、`caseStars: {}`（**未**写案件星级）、`attempts: 5`；360px 宽度 `scrollWidth === innerWidth`。截图见 `.tmp-shots/`（临时目录，未入库）。
- **2026-11-08 复验（本轮）**：`tsc --noEmit` 无错误；`npm run build` 因 §10.51 的删除守卫改走 `npx vite build --outDir .tmp-dist3`（20.31s，`index-Btwu_ERk.js` 259.58 kB / `index-C2VuZaf5.css` 35.00 kB，与 11-07 同哈希），随后把产物合并进 `dist` 并起 `PORT=4345 npm start`；`/api/health`、`/`、两个新 chunk、`/audio/manifest.json`、`/sw.js` 全部 200；`dist` 产物里 `MODELSCOPE` 命中 0、`VITE_API` 命中 0（只剩 `__vite__mapDeps` 这类运行时 helper），`/api/npc` 保留 2 处（前端同源请求，预期）。`vitest run` **默认并行 39 文件 / 322 测试全绿**（10.22s），11-07 记录的 `Adventure.test.tsx` 超时未复现。
- **2026-11-08 浏览器复验（生产服务 4345 + headless Edge + CDP）**：首页悬案卡抬头自动变成「案件 3 · 声母第二组」（前一天是案件 2，日期轮换成立）→ 报案单「今日悬案 · 案件 3」+ 3 名嫌疑人 → 5 题（4 个线索点）→ 80% / 3 张线索卡 → 指认成立「案件告破！」→ 回首页入口禁用、角标「今日已完成」；`localStorage` 写入 `dailyCount: 1`、`lastDaily: 2026-11-08`、`caseStars: {}`、`attempts: 5`、`score: 45`；360px 无横向滚动；控制台 0 错误；`navigator.serviceWorker.getRegistrations()` 有 1 个、controller 状态 `activated`，缓存里有 1 条播放过的音频。
- **未验证**：全对时的线索收集观感（headless 脚本按声调盲点，最好一轮 80%，4/4 线索的观感只在 11-07 那次见过）；真机与 375/390 断点的观感仍未用真机复核。

### 7.F 答题关卡游戏化（2026-11-08，TDD + 生产构建实测）

- **先红后绿的三组测试**（共 +6 用例，40 文件 / 328 测试）：
  - `src/screens/play/ListenZone.test.tsx`（新文件，3 个）：点击播放后 `.listen-wrap` 加 `is-playing`、1200ms 后自动收；`disabled` 时不亮也不回调；`label` 仍作为可访问名（沿用 `getByRole('button', { name: '播放声音' })`）。
  - `ToneRound.test.tsx` +2：`.score-chip` 从 `★0` 随答对变 `★10`；`.stage-node` 数量等于题量、任何时刻只有 1 个 `is-current`、答完一题后 `is-done` 变成 1。
  - `src/game/tone.test.ts` +1：`TONE_SYMBOLS` 四声符号互不相同。
- **实现**：`ListenZone`（`useState` + 1100ms `setTimeout`，卸载清理）、`PlayChrome`（`score` prop、节点轨道、`intro` 开场横幅 1500ms 后移除）、`ToneRound`（徽章改符号、去掉与声调无关的装饰柱）、`tone.ts`（`TONE_SYMBOLS`）、`WordRound` / `SpellRound`（把 `sumPoints(results)` 提到渲染期，作为 `score` 传给 HUD，`onFinish` 复用同一个值）。
- **样式**：新增 `play-game.css`（393 行）与 `play-cards.css`（284 行），`index.css` 依次在 `shared.css` 之后 import；`play.css` 保持 599 行未动（贴 600 预警线，按规定不往上加）。声调卡改用 `--accent` / `--accent-soft` 两个变量驱动四色，状态类 `.is-wrong` / `.is-correct` 在新文件里重写并排在配色之后，避免特异性打架。
- **实测（生产构建 + headless Edge + CDP，390×844 与 360×640）**：卡片/监听舱/HUD/开场横幅全部生效；开场横幅在 900ms 时仍是实色全屏（1.08s 后开始淡出，1.5s 移除）；答错两题再答对时 HUD 显示 `★5`、正确卡绿框 ✓、错卡红框 × 且变淡；360 宽 `scrollWidth === innerWidth === 360`，无横向滚动；词语关、拼写关、案件 1 三处均已截图核对。
- **未验证**：真机上波纹/星爆/抖动的手感与性能；`prefers-reduced-motion: reduce` 下只能靠代码推断（动画全在 `no-preference` 媒体查询里，静态样式不受影响）；桌面端大屏下的观感只看了 390/360 两档。
- **未做**：没有改成"拖拽卡片"或更换答题机制，本轮只是外观与反馈层；若评委仍觉得不够"游戏"，下一步应优先改玩法（例如把四选一改成声波打靶/音叉配对），而不是继续加装饰。

### 7.G 调型涂鸦玩法（2026-11-09，TDD + 生产构建实测）

- **先红后绿**：`src/game/trace.test.ts` 先写 15 个用例并跑红（模块不存在），实现后全绿。覆盖：四声标准曲线的形状（一声平、二声单调升、四声单调降、三声中间最低）与 0–1 满幅；`normalizeTrace` 拒绝误触/过短笔画、重采样 21 点、`x` 从 0 到 1、抖动不改变"平"；`matchTone` 把平线判一声、上升判二声、V 形判三声、下降判四声，手抖仍判对，样本不足返回 null，拟合越差 distance 越大。
- **一次真失败**：V 形一开始被判成二声（纯 MAE 只看高度），改成"高度 4 成 + 方向 6 成"后通过——这条改动是测试逼出来的，不是为了好看。
- **组件与测试**：`ToneTrace.tsx` 用 `pointerdown/move/up` 采点、`trail` ref 攒点、`setPointerCapture` 可选调用；`src/test/trace.ts` 提供 `installPointerEvent()` 与 `drawTone(container, tone)`，供 `ToneRound.test.tsx`（18 例）与 `App.test.tsx`（7 例）共用。`ToneRound.test.tsx` 删掉"禁用已选选项"（不再适用），新增"答错后可以重画""只点一下会提示太短""判定后显示四条参考曲线"。
- **实测（生产构建 + headless Edge + CDP，390×844 / 360×640）**：
  - 画一条上升线 → 判定二声、题对时 `is-correct is-locked`、答案条出 `+10 分`；
  - 连画一/二/三声直到命中，答对时轨迹与答案曲线同色重合，其余三条参考线淡到 0.18；
  - 三次画错后公布答案：孩子那一笔变灰（`#97a3ac`），标准调型彩色加粗；
  - 只点一下不划：提示「太短啦」，不判错；
  - 360 宽 `scrollWidth === innerWidth === 360`，画板 `flex: 1` 撑满剩余高度、最小 220px。
  - 换题（点"下一题"）后画板必须回到空白：`.trace-line` 0 条、`.trace-verdict` 0 个、提示文案复原、得分与关卡节点保留（`ToneTrace` 带 `key={index}` 强制重挂载，见 §10 第 60 条）。
- **踩过的坑**：① jsdom 没有 `PointerEvent`，`fireEvent.pointer*` 会退化成没有坐标的事件，判定永远失败——已抽成 `installPointerEvent()`；② 真机连续 `pointermove` 会被 React 合批，`up` 里读 state 闭包只拿到第一个点，必须用 ref 攒点；③ 轨迹渲染一度上下颠倒（SVG y 向下），判定逻辑对但画出来的线是反的。
- **未验证**：真机上手指画线的跟手度与误触率、低端机 SVG 重绘性能、5–8 岁儿童实际能否画对（**这是本轮最大的产品风险，必须真人试玩**）。
- **取舍**：普通/困难档不画参考曲线，孩子需要凭听觉记住走向，比四选一难，若试玩显示挫败感高，可考虑把参考曲线降级为"轻提示"而不是直接给出。

---

### 7.H 无汉字/无录音音节读成英文字母的修复（2026-11-09，TDD）

- **现象**：用户反馈 `sě`（se 三声）、`zà`（za 四声）读音"读成英文字母"，应是"读汉语拼音"。
- **根因**：这类"不存在的声调组合"（pinyin-pro 确认 `se3` / `za4` 无任何汉字可读；`se` 的汉字只有 `se4`，`za` 的汉字只有 `za1/2/3`，两者都**不在 1970 条录音里**）在 `src/game/audio.ts` 的 `playSyllable` 里走到 `audioTextFor ?? characterFor ?? syllable.pinyin` 的最后一支——把**带调拼音串**（`"sě"` / `"zà"`）丢给 `speechSynthesis`，浏览器逐字母念成英文，听感完全不是汉语拼音。
- **修法（确定性，不依赖听感）**：`playSyllable` 只在拿到"真实汉字"（`audioTextFor` 或 `characterFor`）时才 `speechSynthesis`；否则传 `undefined`，让缺失/播放失败统一回退到 **Web Audio 调型提示音**（§4.5 兜底阶梯最后一级，已能"把声调讲清楚"）。改动集中在 `src/game/audio.ts`（新增私有 `playToneFallback`，`playFile` 形参 `fallbackText` 改 `speakText: string | undefined`，`playSyllable` 去掉 `?? syllable.pinyin`）。**没有为这些不存在的音节造录音**（造了也无真实音节可依，且会重蹈 §10.49"轮廓修不了"的坑）。
- **TDD**：`src/game/audio-playback.test.ts` 新增 2 例——`s_e_3`（无字符 + 无录音）断言**不再**调用 `speak`；`s_e_4`（有字符"色" + 无录音）断言仍 `speak("色")`。先跑红（旧实现 `speak` 收到 `"sě"`），改完转绿。
- **验证**：`audio-playback` / `audio-plan` / `trace` 三套 25 用例全绿；`audio.ts` 与测试文件 `tsc --noEmit` 无错；`vite build`（`--outDir .tmp-dist-audio`，80 模块）exit 0，临时产物已删。
- **未验证 / 风险**：真机上"调型提示音"是否够孩子听清那一声（§4.5 既有兜底，未真机试听）；全量 `vitest run` 当前有 6 个失败（`Home` / `Result` 的 streak/gear 用例），属**既有 gear/streak/daily 未提交 WIP**（`src/game/gear.ts` / `streak.ts` / `daily.ts` / `progress.ts` 新增 `equipped`/`perfectRounds`/`dailyStreak` 字段，旧测试夹具未同步），与本次音频改动**无关**（隔离运行同样红、且这些测试不引用本次改动的任何函数），未列入本次交付。**（2026-11-09 状态更新：这 6 例已随 §7.I 的目标与收集系统写完并转绿，当前全量 44 文件 / 388 测试全绿。）**

---

### 7.I 游戏性加强第一批：剧情线索 + 反馈爽感 + 目标收集（2026-11-09，TDD + 生产构建实测）

- **先红后绿**（本轮新增/改动的测试都先观察到失败再实现）：
  - `src/game/case-stories.test.ts`（8 例）：9 个案件都有报案单、3 名不重复嫌疑人、`culprit` 落在 0–2、至少 4 条线索；`cluesEarned` 的 0/满对/中间档与非法值回退；`clueProgress('case1', 3, 10)` = `{found:1,total:4}`，未知案件返回 null。
  - `src/screens/CaseBrief.test.tsx`（4 例）与 `src/components/CaseClosing.test.tsx`（4 例）：报案单渲染案情与 3 名嫌疑人、无故事时不渲染、点「开始侦查」回传同一个 `RoundConfig`；结案卡线索卡数量、未找到线索的文案、指认错人只「已排除」并可再选、指认成功出庆祝与真凶文案。
  - `src/screens/play/ToneRound.test.tsx` 新增线索点 2 例：案件局有 4 个点、首答正确 3 题时点亮数与 `线索 1 / 4` 文案一致、只有最新一颗带 `is-new`；非案件局不渲染线索轨道。
  - `src/game/streak.test.ts`（8 例）：日差计算非法日期返回 null、连签 +1、断签回 1、同日重复不再涨、`currentStreak` 过期记 0、文案。
  - `src/game/gear.test.ts`（6 例）：6 件装备两槽位、默认装备存在、`unlockedGear` 门槛、`looksFor` 未知 id 回退、`gearLabel` 未知返回空串。
  - `src/game/progress.test.ts` 新增 `streak and gear goals`（8 例，用 `vi.setSystemTime` 固定"今天"）：连签延续/重置/同日重复、`addPerfectRound`、`gearStats` 四项统计、`equipGear` 拦未解锁与跨槽位 id、三个新字段读写往返、旧存档补默认值 + 未知 `equipped` id 回退。
  - `src/components/GearPanel.test.tsx`（4 例）、`src/components/Mascot.test.tsx`（+2 例：按 look 渲染、未知 look 回退圆框+木柄）、`src/screens/Home.test.tsx`（+4 例：连签药丸、过期连签显示提醒、英雄区调调戴装备、"我的"Tab 装备列表与点击）、`src/screens/Result.test.tsx`（+5 例：连签文案、0 天不提、新装备奖励、无解锁不显示、结算页调调戴装备）、`src/App.test.tsx`（+3 例：首局连签与完美计数、跨天连签并在结算页庆祝新解锁、从"我的"Tab 换装并写回 localStorage）。
  - 测试夹具统一改用新导出的 `emptyProgress()`，避免每个屏幕测试各抄一份 `Progress` 字面量。
- **基线**：`tsc --noEmit` 无错；`vitest run` **44 文件 / 388 测试全绿**（`NODE_OPTIONS=--localstorage-file=<临时文件>`，见 §10.51 与 AGENTS §4 的 Node 26 说明）；`npm run build` 通过，81 模块，`index-*.js` 270.23 kB（gzip 98.02 kB）。**§7.H 末条提到的"6 个 streak/gear 失败"就是本轮尚未写完的夹具，现已全部转绿。**
- **生产构建实测（`PORT=4344 npm start` + Browser Connector，视口 888×858）**：
  - 首页 hero 显示「连签 3 天」药丸（`is-live`），断签存档（`lastDaily` 早于昨天）显示「今天还没出勤，来破一桩悬案」；
  - 「我的」Tab 装备区：目标行「连签 5 天 · 完美侦查 4 次 · 破获 3 个案件 · 徽章 5 枚」，6 张卡中已装备的两张 `is-equipped` 且禁用、未满足条件的显示 `?` 与「解锁：集齐 10 枚徽章」并禁用；点「金框眼镜」后 `localStorage.equipped.glasses = glasses_gold`，英雄区调调的 `data-glasses` 同步变 `gold`；
  - 完整跑一遍今日悬案（报案单 → 5 题画调型 → 结算）：结算页出现「今日悬案已完成」「连签 3 天，明天继续保持」「新装备到手 ★ 方框眼镜」与结案线索卡（2 条找到、2 条「线索未找到」），存档写入 `dailyStreak: 3 / lastDaily: 今天 / dailyCount: 3 / perfectRounds: 2 / badges +daily_3`，返回首页后 CTA 变「今日悬案已完成」且禁用；
  - 360px 宽度（临时把 `.app-shell` 限宽，测完移除）：`.gear-row` 322px，逐一检查壳内元素 `scrollWidth <= clientWidth`，无横向溢出。
- **只奖励不惩罚的具体落点**：指认错人只标「已排除」可继续选；`loadProgress` 不因门槛回落收回已装备（只校验 id 是否属于该槽位）；`equipGear` 忽略未解锁 id 而不是报错；装备面板对锁定项用 `disabled` + 解锁条件文案，不做任何倒计时惩罚。
- **未验证**：本轮拿不到可视截图表面（in-app browser 未提供可见 viewport，`take_screenshot` 直接报 `NATIVE_BROWSER_VIEWPORT_UNAVAILABLE`），所以装备卡、线索卡、报案单的**实际观感、配色与间距只经 DOM 结构 + 计算样式核对**；真机手指画线、录音听感、低端机动画性能仍未验证（沿用 §7.G 的风险条目）。
- **分层自检**：新增依赖方向只有 `progress.ts → gear.ts / streak.ts`、`screens → components/game`、`App → screens/game`；`gear.ts` 与 `streak.ts` 都是叶子纯模块，`Mascot` 不 import `gear.ts`（look 字符串由上层传入），没有新循环依赖。

---

### 7.J 游戏性加强第四项：「声调打地鼠」可点 UI 原型（2026-11-09，UI 先行 + 假数据层 TDD）

> **历史记录，已被 §7.K 取代**：本节描述的是原型期（写死题库、不写进度）。用户 2026-11-10 回复「确认」后假数据层已整层删除，下面的题库/存档/标签描述均不再适用于当前代码，保留仅供追溯当时的红→绿与验收方法。

- **性质**：这是**原型**，不是成品玩法。按 AGENTS.md §5，先让用户点得到、看得懂，**用户确认交互与观感之后**才实现真实题库与进度写入。假数据只存在于 [src/game/mole.ts](src/game/mole.ts)（文件头写明"试玩原型的假数据层"与三个替换点：题库改 `game/adaptive`、结算写进度、节奏跟难度档），页面 [src/screens/minigame/MoleRush.tsx](src/screens/minigame/MoleRush.tsx) 只通过该 service 与 `game/audio` 取数据，**不 import `progress`、不碰 localStorage**。
- **玩法**：5 个洞口，每轮随机 3 个洞冒出地鼠牌（同一个基本音节的三个不同声调，如 `mā / má / mǎ`），播放目标那一声，孩子敲同调的牌；2600ms 没敲中就跑掉（不扣分、只断连对），600ms 后下一只；8 只一局。敲错只把那张牌变灰抖一下 + 提示"不是这一声，再听一次"，仍可继续敲对的牌。计分 `5 + min(连对, 5)`，收工按敲中率给「金牌/熟练/见习侦探」三档文案，可再来一局或返回首页。
- **先红后绿**：
  - `src/game/mole.test.ts`（14 例）：题库全部是合法基本音节且数量 ≥ 局数、目标必在 3 张牌里、`pinyin === markTone(base, tone)`、牌携带真实 `Syllable`（`BY_BASE` 取，不自己拼 id）、洞号不重复且落在 0–4、同音节一声一张、`rand` → 声调映射（0→1 / .25→2 / .5→3 / .99→4）、题库按 index 走并回绕、`moleScore` 的 0/1/4/20/-3/NaN、`moleVerdict` 三档与 `turns = 0` 兜底。**首轮红在 `card.syllable.id` 断言**：真实 id 是 `${initial}_${final}_${tone}` 而不是 `${base}_${tone}`，改为从 `BY_BASE` 取真实音节并断言 base/tone/pinyin。
  - `src/screens/minigame/MoleRush.test.tsx`（8 例）：冒出 3 只且只播一次目标音、敲中加分并立刻进下一只、敲错只灰牌不扣分且仍可敲对、超时逃跑后下一只重新冒出、8 只全中出「收工！/金牌侦探/得分 65」且 `localStorage.length === 0`、8 只全跑掉出「见习侦探」并能再来一局、返回回调。**红过一次**：重开用例原来用一次 `tick(MOLE_UP_MS + MOLE_REST_MS)`，但 rest 定时器是在 effect 里、时钟推进结束后才挂上，所以只推动了逃跑没推动下一只；改成每轮 `tick(up)` + `tick(rest)` 两次 `act()`（测试夹具的时序问题，不是改断言迁就实现）。
  - `src/screens/Home.test.tsx` +2 例（无 `onMinigame` 不渲染入口卡；有则文案含「声调打地鼠 / 试玩原型」并回调一次）、`src/App.test.tsx` +1 例（点入口进原型看到 5 个洞，点返回回到案件地图，`tone-detective-v1` 始终为 null）。
- **基线**：`npm run build` 通过（`tsc --noEmit` + 83 模块，`index-*.js` 274.89 kB / gzip 99.83 kB，CSS 52.10 kB / gzip 10.43 kB）；`vitest run` **46 文件 / 413 测试全绿**（`NODE_OPTIONS=--localstorage-file=<临时文件>`，见 §10.51）。
- **生产构建实测（`PORT=4344 npm start` + Browser Connector，主视口 888×858）**：
  - 首页「今日」Tab 声调冒险下方出现「小游戏试玩 / 原型 · 不存进度」卡，点进原型：标题「声调打地鼠」带 `试玩原型 · 不存进度` 标签、`第 N / 8 只`、四项 HUD、题干「听一听，敲出 第 X 声 的那只地鼠」、5 个洞（3 张牌 + 2 个土堆）；
  - 敲错 `mā`（目标三声）：该牌 `is-miss`、边框变灰 `rgb(139,152,163)`、`animation-name: mole-shake`、提示「不是这一声，再听一次。」，HUD 四项全 0（无惩罚）；接着敲对 `mǎ`：HUD 变「得分 5 / 连对 1 / 敲中 1 / 最长连对 1」、提示「敲中了！+5 分」、立刻进「第 2 / 8 只」并换成 `bā / bá / bà`；
  - 不点任何牌、让 8 只全部跑掉：收工面板出「收工！/ 见习侦探 / 先听清声调再出手，下一只一定跑不掉。/ 敲中 0 / 8 只 · 得分 0 · 最长连对 0」+「再来一局 / 返回首页」；点再来一局比分归零、洞重新冒牌；点返回首页回到案件地图；
  - **存档零写入**：进出原型与敲中敲错全程，`tone-detective-v1` 内容字节级不变（270 字符，`score: 200 / dailyStreak: 5` 等既有值原样）；控制台 0 条消息（无报错）；
  - **窄屏**：用同源 360×740 iframe 载入生产构建（media query 真实生效）：`document.scrollWidth = 357 = innerWidth`，壳内元素逐个核对无横向溢出，`@max-width:380px` 生效（洞高 100、牌 66 高 / 23px、HUD 11px、gap 8），整屏高 737 < 740 不需要竖向滚动，返回按钮 63×41；收工面板两个按钮各 139×49 并排、底边 345。再把同一 iframe 改 375×667 与 390×844：均无溢出、整屏分别 664 / 841 高落在视口内。
- **原型里已知的粗糙点（等用户确认后再打磨，不在本轮偷偷改逻辑）**：① 敲中后**立刻**换下一只，所以 `is-hit` 的绿色 bumps 动画在真实浏览器里看不到，敲中的确认只靠 HUD 与提示文案；② 提示文案会留到下一只（逃跑提示会出现在新题干下面）；③ 没有倒计时条，孩子看不到"这只还剩多久"；④ 洞口固定 3 列 5 洞，最后一行只有 2 个洞，视觉上偏空。**→ 2026-11-10 状态：①②③ 已在正式化时修掉（420ms 命中定格 / `advance()` 清提示 / `.mole-timer` 倒计时条），④ 已于同日稍后修掉（棋盘改 flex 居中，末行 2 洞左右留白相等，见 §7.M）。四个粗糙点全部关闭。**
- **未验证**：`take_screenshot` 仍报 `NATIVE_BROWSER_VIEWPORT_UNAVAILABLE`，**没有截图级视觉验收**（观感/配色/间距只经 DOM + 计算样式核对）；真机手指敲击手感、录音与提示音的实际听感、低端机动画性能、以及"5–8 岁孩子觉不觉得好玩"都未验证——最后一条正是需要用户试玩回答的。
- **分层自检**：新增依赖方向只有 `game/mole.ts → data/syllables + game/tone`（两者都是叶子）、`screens/minigame → components/Celebration + game/mole + game/audio`、`Home/App → screens/minigame`；`mole.ts` 不 import `progress`/`adaptive`/`screens`，无新循环依赖。新增文件行数：`mole.ts` 83、`MoleRush.tsx` 184、`minigame.css` 334，均远低于预警线。

### 7.K 游戏性加强第四项正式化：「声调打地鼠」真实题库 + 成绩入库（2026-11-10，用户确认后 TDD）

- **触发**：用户对 §7.J 的可点原型回复「确认」。按 AGENTS.md §5「用户确认后再实现后端与真实数据接入」，本轮把假数据层整层换掉，**没有再新增任何 fake**。用户未回答 §9 的 5 个打磨问题，故取默认：普通档保留 2600ms / 3 张牌，补上 420ms 命中定格与倒计时条（即粗糙点 ①③），保留收工面板，换只时清掉上一只的提示（粗糙点 ②）。
- **改了什么**：
  - `src/game/mole.ts` 83 → 130 行：删掉写死的 12 音节题库与 `pickMoleTurn`；新增 `molePace`（`UP_MS = { easy: 3600, normal: 2600, hard: 1800 }` + `rulesFor(difficulty).speechRate`）、`moleTurn(question: ToneQuestion, index, rand)`（目标取 `question.target`，干扰取 `question.options` 里前两个异 id，`pinyin` 一律走 `markTone`，洞号用注入 `rand` 洗牌）、`moleRecord(outcome) → { attempt, result }`。常量 `MOLE_HOLES/MOLE_TURNS/MOLE_CARD_COUNT/MOLE_REST_MS/MOLE_HIT_MS`。
  - `src/screens/minigame/MoleRush.tsx` 184 → 244 行：props 改 `config/progress/onExit/onFinish/onReplay`；`useState` 初值用 `buildRound(config, progress)` 生成 turns；四态 `play/hit/duck/end`；计时 effect 依赖 `[phase, index]`；结算 effect 依赖 `[phase]` 且经 `finishRef` 调用（App 每次 render 都换新闭包，依赖回调身份会重复入库）；`total = turns.length` 而非 `MOLE_TURNS`（App.test 把 `buildRound` mock 成 1 题）；`firstWrong` 与 `wrongTaps` 用 ref（逃跑结算在计时器闭包里，state 会读到旧值）。
  - `src/App.tsx`：`Screen` 的 `minigame` 带 `config + roundId`；新增 `startMinigame`；把原 `finish()` 的档案写入抽成共享 `record(summary)`，`finish()` 与新增的 `finishMinigame()` 都调它，后者只 `setProgress + saveProgress`、**不跳 Result**。
  - `src/screens/Home.tsx` 432 → 436 行：入口卡改「小游戏 / 听音快手 · 计入积分」，传 `{ mode: 1, count: MOLE_TURNS, filter, difficulty }`。
  - `src/styles/minigame.css` 334 → 349 行：删 `.mole-prototype` 整块，新增 `.mole-timer` + `@keyframes mole-countdown` 与 `.end-saved`。
- **先红后绿（三层各自观察到红）**：
  1. 数据层 `src/game/mole.test.ts`：14 → 18 例，**首轮 12 失败**（旧题库断言整片红），实现后 18 绿。
  2. 页面层 `src/screens/minigame/MoleRush.test.tsx`：8 → 11 例重写，**11 失败 → 11 绿**（自适应出牌、倒计时条时长、命中定格、敲错不扣分、逃跑、轻松档、8 全中入库、敲错一题的分数与 attempt、8 全跑、退出确认、收工面板回调）。
  3. 接线层 `Home.test.tsx` +3 例 / `App.test.tsx` 换 2 例，**4 失败 → 绿**。
  4. **同日第二次红→绿（mastery 接线缺口）**：并发落地的 `mastery.ts` 会跳过 `attemptsUsed` 缺省的 attempt，导致打地鼠进不了错项池、速度分布全落「升级前记录」。先在 `mole.test.ts` 加 5 例（精确 attempt 形状、敲错次数→attemptsUsed、逃跑→timedOut、错项登记与 learned 推进、速度分桶），**观察到 5 失败 / 18 通过**；实现 `moleRecord` 三个新字段后 23 绿。再在 `MoleRush.test.tsx` 加「两张干扰牌都敲错 → attemptsUsed 3」，**观察到 1 失败（expected 2 to be 3）/ 11 通过**；补 `wrongTaps` ref 后 12 绿。最后 `App.test.tsx` 加端到端一例（敲错→`mastery.ma_tone_2` active；干净重开→`firstTrySessions: [2]`）。
- **基线**：本轮自测 `vitest run` **50 文件 / 493 测试全绿**；`tsc --noEmit` 0 错；`npm run build` 通过（86 模块，`index-MbA1wDUd.js` 282.20 kB / gzip 102.12 kB，`index-BzErHgBi.css` 52.77 kB / gzip 10.57 kB，Phaser 仍独立 chunk 381.69 kB gzip）。**合流复测（2026-11-10 11:16，工作区同时含 §7.L 的声音报错批次）**：`vitest run` **52 文件 / 533 测试全绿**（10.03s，exit 0，含本轮两个 App 端到端用例）；`npm run build` 通过（`tsc --noEmit` 0 错 + 88 模块，`index-Da_eIVz7.js` 285.44 kB / gzip 103.15 kB，`index-DcuzZnAl.css` 53.39 kB / gzip 10.68 kB，Phaser 独立 chunk 381.69 kB gzip）。多出的 2 文件 / 40 用例与构建体积增量属 §7.L，不是本轮产物。
- **生产构建浏览器实测（`PORT=4344`，Browser Connector）**：
  - 用后台 driver 在真实时钟下按毫秒偏移采样，确认：敲错 `liǎo` 后 HUD 四项仍全 0、该牌 `is-miss`、目标 `liāo` 仍可敲；敲对后 **+150ms 仍停在「第 1 / 8 只」**且 `is-hit` 可见、倒计时条停止（`cls: ''`）、HUD「得分 5 / 连对 1 / 敲中 1 / 最长连对 1」；+450ms 才进「第 2 / 8 只」并换 `kān/kán/kǎn`、重新播目标音；不点让第 2 只跑掉 → 0 张牌 + 「这只跑掉了，再听一声。」+ 连对归零，600ms 后第 3 只冒出；
  - 8 只跑完 → 收工面板「收工！/ 熟练侦探 / 敲中 7 / 8 只 · 得分 50 · 最长连对 6 / 本局成绩已保存到本机…」，`tone-detective-v1` 写入 8 条 attempt、score 50、badges `['first_case']`、`dailyCount 0`、`lastDaily null`、`caseStars {}`、`perfectRounds 0`（有敲错有逃跑，不算完美）、`sessions 1`；
  - **mastery 修复后再跑 3 局**（driver 故意先敲干扰牌）：24 条 attempt / score 131 / sessions 3 / **14 条 active 错项**（如 `hai_tone_1`、`ci_tone_1`、`mu_tone_1`），样本 attempt 的 `attemptsUsed` 为 3（敲错两张）与 1（干净敲中），`npcUsed: false`、`timedOut: false`；`dailyCount` 仍 0、`caseStars` 仍 `{}`；
  - 题目确实来自适应题库：`liǎo/liáo/liāo`、`kān/kán/kǎn`、`xiǎ/xiā/xiá`、`sēng/séng/sèng`、`qióng/qiōng/qiǒng`、`chuī/chuí/chuǐ` 等，远超旧写死池；标签为「普通档 · 计入积分」，`.mole-prototype` 已不存在；
  - **窄屏**：同源 iframe 依次 360×667 / 375×667 / 390×667 载入生产构建（media query 真实生效），每档都进小游戏并跑完整局到收工：棋盘与收工面板 `documentElement.scrollWidth === clientWidth`，逐元素核对**横向溢出 0**；5 洞 / 3 张牌 / 倒计时条 2600ms 三档一致；收工两个按钮各高 49px，底边分别 393 / 374 / 377，**完整落在 667px 视口内**；
  - 控制台 **0 条消息**（无报错）。验收后已清掉 iframe 与测试存档。
- **未验证**：`take_screenshot` 仍报 `NATIVE_BROWSER_VIEWPORT_UNAVAILABLE`，**没有截图级视觉验收**（观感只经 DOM + 计算样式 + 溢出核对）；真机手指敲击手感、录音与提示音实际听感、低端机动画性能、以及"5–8 岁孩子觉不觉得好玩"仍未验证。困难档 1800ms 是否对儿童过赶，只有真人试玩能回答。
- **分层自检**：`game/mole.ts` 只 import `data/syllables` 类型、`game/adaptive` 类型、`game/difficulty`、`game/progress` 类型、`game/round` 类型、`game/tone`——全是更低层或叶子，不 import screens/components；`screens/minigame → components/Celebration + game/*`；`Home/App → game/mole`（只取 `MOLE_TURNS`）与 `screens/minigame`。**无新循环依赖**。改动文件最大 436 行（`Home.tsx`），全部低于 600 预警线；`play.css` 599 / `home.css` 564 本轮未动。
- **已知差距**：① ~~3 列 5 洞末行偏空（粗糙点 ④）~~ **已于同日修掉，见 §7.M**；② 牌数固定 3 张，未按难度档加牌或混不同音节；③ 小游戏没有专属徽章（复用通用徽章），需求文档曾提「专属徽章」，本轮未做；④ 敲中定格 420ms 与三档冒头时长是拍脑袋默认值，未经儿童试玩校准。

### 7.L 答题页声音报错 + 答对后可重听（2026-11-10，TDD + 本地 HTTP 实测）

- **先红后绿**（本次新增/改动的用例都是先观察到失败再实现）：
  - `server/report.test.js`（22 例，先红在模块不存在）：白名单校验 12 组非法输入、超长字段截断、未知字段丢弃、未配置 503、issue 标题/正文/复现步骤、无播放记录时的说明（最后一条补写时也是先红后绿）、`GITHUB_ISSUE_LABELS` 标签、GitHub 422 与网络异常 → 502、token 不出现在 issue 正文。
  - `src/game/issue.test.ts`（6 例，先红在模块不存在）：载荷含题目字段 + 音频来源 + 页面/UA/时间、未播放时不带音频字段、空字段被裁掉、`POST /api/report` 的请求体与回执、503 错误码透传、网络异常归一化为 `network`。
  - `ToneRound.test.tsx`（+3 例）：重听次数用完后答对仍可再次播放（`playSyllable` 第 4 次调用）；点「报错」回传 `mode/questionId/m_a_2/tone/difficulty/caseId` 并显示「已报错」；失败时显示「报错失败」且按钮可再点。
  - `WordRound.test.tsx` / `SpellRound.test.tsx`（各 +1 例）：词关回传 `word_mama` / 妈妈，拼写关回传 `m_a_2` 与声母韵母声调。
  - `server/app.test.js`（+4 例）：`/api/report` 400、503（未配置）、第 6 次 429、`/api/health` 的 `report` 状态。
  - `src/game/audio-playback.test.ts`（+3 例）：`lastPlaybackInfo()` 分别记录 `file` / `speech`（带汉字）/ `tone` 三种来源。**这三条是实现在前、断言在后补的**（访问器本身是只读状态），如实记录在此。
- **实现**：`useListenSession` 放行答题后的播放；`audio.ts` 加 `lastPlaybackInfo()`；新增 `src/game/issue.ts`、`src/screens/play/ReportButton.tsx`、`server/report.js`；三关题干包进 `.question-row`；`server/app.js` 抽出 `createRateLimiter(limit)`，NPC 30/分、报错 5/分，`/api/health` 增加 `report` 字段。
- **基线与构建**：`tsc --noEmit` 0 错；`vitest run` **52 文件 / 533 测试全绿**；`npx vite build --outDir .tmp-dist-report` 通过（88 模块，`index-Da_eIVz7.js` 285.44 kB / gzip 103.15 kB，`index-DcuzZnAl.css` 53.39 kB / gzip 10.68 kB），临时产物已清理。
- **真实 HTTP 链路实测（本地 mock GitHub，端口 4511）**：`/api/health` → `{ok:true,npc:"fallback",report:"configured"}`；空 body → 400 `invalid_report`；合法报错 → 201 `{ok:true,issue:{number:42,url:...}}`；mock 收到的请求为 `POST /repos/demo/tone-detective/issues`、`Authorization: Bearer test-token`，标题 `[声音报错] má（m_a_2） · 二声`，正文包含参数表、`复现步骤` 与原始 JSON。
- **未验证**：没有真实 `GITHUB_TOKEN`，**没有真的在 GitHub 仓库里建过 issue**；没有可视浏览器，题干行与按钮的 360px 观感、点击后的视觉反馈只经 DOM/测试确认，未截图。
- **分层自检**：`screens/play → game/issue → game/audio`，`game/issue` 不 import `screens`/`components`；`server/app.js → server/report.js`，`report.js` 不 import app/index；无新循环依赖。新增文件行数 `issue.ts` 149、`report.js` 199、`ReportButton.tsx` 35，均远低于预警线。
- **2026-11-10 15:14 用户实机复现「点报错 → 报错失败」（纯环境/配置问题，非代码 bug，未改任何代码）**：
  - 现象：Vite 开发服务器（5173）把 `/api` 代理到 `http://127.0.0.1:7860`（[vite.config.ts:14](vite.config.ts#L14)），控制台报 `http proxy error: /api/report — ECONNREFUSED 127.0.0.1:7860`。说明**后端没在 7860 上跑**（只起了 `npm run dev`，没起 `npm run server`）。
  - 链路：`reportQuestion` 的 `fetch('/api/report')` 走 Vite 代理 → 代理连不上 7860 → 前端拿到网络错误 → `catch` 归一化为 `{ ok:false, error:'network' }` → `ReportButton` 进入 `failed` 态显示「报错失败」（可再点重试）。**这一步与 §7.L 设计一致，属正常兜底，不是崩溃/白屏。**
  - 复核（2026-11-10 15:19，本机 Node 26）：确认 7860 当时无监听（`Get-NetTCPConnection -LocalPort 7860` 为空）；后台起 `node server/index.js` 后 `GET /api/health` → `{ok:true,npc:"fallback",report:"fallback"}`；带合法 body `POST /api/report` → **503**（`report:"fallback"`，未配 `GITHUB_TOKEN`/`GITHUB_REPO`）。
  - **结论：即便后端起来了，未配 `GITHUB_TOKEN`/`GITHUB_REPO` 时 `/api/report` 仍按设计返回 503 `report_not_configured`，按钮仍显示「报错失败」（§6 / §9 P0：未配置时如实 503、不伪造成功）。要真正让「报错」成功，需先配置 GitHub token（见 §9 P0 第 1 条）。** 本机 7860 后台进程是我验证时起的，正常开发应在终端 A 跑 `npm run server`、终端 B 跑 `npm run dev`。
  - **可选改进（未做，需用户拍板）**：`ReportButton` 现在只笼统显示「报错失败」，用户分不清是「后端没起」还是「没配 GitHub token」。可考虑把 `reportQuestion` 返回的 `error`（`network` / `report_not_configured` / `report_failed` / `http_5xx`）透到按钮 `title`/文案，便于自助排查。属 UI 微调，按 TDD 先补 `ReportButton.test.tsx` 失败用例再实现。
  - **2026-11-10 15:23 端口错配（15:42 已解决）**：用户跑 `npm run server` 实际落在 **4344**（其 PowerShell 会话里 `PORT=4344`，`server/index.js` 读 `process.env.PORT || 7860`），但 `npm run dev`（5173）的 `/api` 代理写死 **127.0.0.1:7860**（[vite.config.ts:14](vite.config.ts#L14)），两者对不上 → 代理仍 `ECONNREFUSED` → 报错仍失败。修法：让后端落在 7860（清掉 PORT 覆盖或显式 `$env:PORT='7860'; npm run server`）。
  - **2026-11-10 15:42 进展（端口已对上，卡到限流）**：用户按指引把后端对准 7860，代理通了、请求真打到了 `/api/report`，返回 **429 `{"error":"rate_limited"}`**——`server/app.js` 里 `REPORT_LIMIT = 5 次/分/IP`，内存计数、按 `req.ip` 限流，这是此前连点「报错」重试累计超过 5 次/分触发的设计行为（§6 / §7.L），等约 1 分钟或重启 `npm run server` 即可解除。即便解除限流，当前 `/api/health` 是 `report:"fallback"`（未配 `GITHUB_TOKEN`/`GITHUB_REPO`），`/api/report` 仍会 503 `report_not_configured`、按钮仍「报错失败」；要真正显示「已报错」需配 token 后重启后端（§9 P0）。429 与 503 在按钮上同为「报错失败」无法自助区分，正是 15:14 记录里那条可选 UI 改进（把 `error` 码透到按钮文案/tooltip）的价值所在。
  - **2026-11-10 16:19 端口抢占（WSL study-studio 截胡 7860，仍未解决）**：用户等过限流窗口后再点「报错」，收到的不再是我们后端的 `{"error":...}` 而是 **401 `{"detail":"未登录或登录已过期"}`**——这是 FastAPI 风格的响应体，**不是本项目任何接口会返回的形状**（§6：我们的 `/api/report` 只会给 `rate_limited / report_not_configured / report_failed / http_5xx`）。定位证据链（2026-11-10 16:30 本机实测，Node 26 + WSL2 Ubuntu-24.04）：
    - 7860 上**同时**有两方：我们的 node 后端（pid 28212，`0.0.0.0:7860` LISTEN，15:40 `npm run server` 起的，进程仍活着）和 **WSL 的 `wslrelay.exe`**（pid 49804，持有 `127.0.0.1:7860` 连接）。
    - WSL `ss -ltnp` 查到 `python3`（pid 21944）正占 `0.0.0.0:7860`，`/proc/21944/cmdline` 是 `/home/developer/demo/study-studio/.venv/bin/python3 main.py`——**用户在 WSL Ubuntu-24.04 里跑的 `study-studio` 项目**（WSL2 通过 wslrelay 把它的 7860 发布到 Windows 环回口，且抢在 node 之前绑定 `127.0.0.1:7860`）。
    - 所以 Vite 代理（`http://127.0.0.1:7860`，[vite.config.ts:14](vite.config.ts#L14)）的请求被 study-studio 截走 → 401 `detail`；我们的 node 被 WSL 的发布端口"盖住"，`127.0.0.1` 这条环回路根本没落到 node 上。
    - **对照验证**：把我们的后端临时改绑到空闲的 **7861**（`$env:PORT='7861'; node server/index.js`），`/api/health` 正常返回 `{"ok":true,"npc":"fallback","report":"fallback"}`（验证完已 `Stop-Process` 停掉），证明后端本身没问题，纯粹是 7860 被 WSL 抢占。
    - **解法（两条，任选；都不改本仓库代码）**：① 让 Vite 代理指向一个**没被 WSL 占的端口**并让后端落在同端口——把 `vite.config.ts` 的 proxy 改成 `http://127.0.0.1:7861`、后端 `$env:PORT='7861'; npm run server`（但 §6 魔搭硬约束要求线上容器监听 7860，**这是本机开发端口冲突，不是改线上端口**，改完开发代理记得别把 7861 写进部署文档）；或 ② **停掉 WSL 里那个 study-studio 服务**（`wsl -d Ubuntu-24.04 -- bash -lc "sudo pkill -f 'study-studio/.venv/bin/python3 main.py'"` 或停掉对应 systemd/容器），释放 7860 后我们的 node（pid 28212）自然接管，前端无需改动。**推荐 ②**，因为 §6/§2 都把 7860 定为本项目魔搭约定的唯一端口，改动仓库 proxy 会增加本地/线上口径分叉。
    - **仍未验证**：401 出现的那次是 study-studio 的登录态问题还是它本身就在裸听 7860 未鉴权，未深究；与本仓库功能无关，不属 P0。

### 7.M 打地鼠棋盘末行居中（2026-11-10，纯样式修正，关闭粗糙点④）

- **触发**：§7.J 粗糙点④ / §7.K 已知差距①——`.mole-board` 原为 `display:grid; grid-template-columns:repeat(3,1fr)`，5 个洞排成 3 + 2，末行 2 洞左对齐、右侧空出一整列，视觉偏空。用户已确认交互，属确认后的打磨，不改任何玩法参数（时长 / 牌数 / 洞数一律未动）。
- **改了什么**：只动 [src/styles/minigame.css](src/styles/minigame.css)（349 → 353 行）。`.mole-board` 改 `display:flex; flex-wrap:wrap; justify-content:center`，间距抽成 `--mole-gap`（默认 10px，`@max-width:380px` 改 8px）；`.mole-hole` 加 `flex: 0 0 calc((100% - 2 * var(--mole-gap)) / 3)`，保证每行仍恰好 3 洞、末行 2 洞居中。用 flex 而非 grid 的原因：grid 无法居中不满的末行（已写进代码注释）。全局 `box-sizing:border-box`，故 basis 含边框与 padding，不需额外补偿。
- **未自动化验证（如实声明）**：jsdom 没有布局引擎，`getBoundingClientRect` 恒为 0，**纯视觉断点无法写成 Vitest 断言**，本轮没有新增测试（按 AGENTS.md §4 末条与 §5「纯样式修正不适用 UI 先行」）。验证靠生产构建 + 同源 iframe 实测，见下。
- **基线**：`npm run build` 通过（`tsc --noEmit` 0 错 + 88 模块，`index-DH4q8OZq.js` 289.27 kB / gzip 104.27 kB，`index-sM21fCbB.css` 53.48 kB / gzip 10.72 kB，Phaser 独立 chunk 381.69 kB gzip）；`vitest run` **52 文件 / 535 用例全绿**（9.31s，exit 0）。535 比 §7.K/§7.L 记的 533 多 2 例，来自并发落地的 Step 9 补弱项批次（`3a23f9c`），不是本轮产物；本轮零新增测试。JS 从 §7.L 的 285.44 kB 涨到 289.27 kB 同样来自 Step 9 的 `MasteryRound`（本轮只改 CSS，CSS 仅 53.39 → 53.48 kB / gzip 10.68 → 10.72 kB）。
- **生产构建浏览器实测（`PORT=4344`，同源 iframe 依次 360×667 / 375×667 / 390×667，media query 真实生效）**：
  - 三档都进小游戏并测到棋盘：`display:flex / flex-wrap:wrap / justify-content:center`；洞数恒为 5，**按 y 坐标分组恒为 3 + 2 两行**（360/375 是 `{191:3, 299:2}`，390 是 `{194:3, 316:2}`），没有因 flex 舍入退化成每行 2 洞；
  - **末行左右留白完全相等**：360 → 55.3 / 55.3px，375 → 57.9 / 57.9px，390 → 60.7 / 60.7px（首行恒为 0 / 0，即撑满）；洞宽三档分别 102.7 / 107.7 / 111.5px，洞高 100 / 100 / 112px；
  - 断点生效：360 与 375 的 `gap` 为 **8px**、洞高 100；390 的 `gap` 为 **10px**、洞高 112；
  - **横向溢出 0**：三档 `documentElement.scrollWidth === clientWidth`（360/375/390），逐个核对壳内元素无一越界；**竖向也不需滚动**：三档 `scrollHeight === clientHeight === 667`，棋盘底边 398.8 / 398.8 / 427.6px 远在视口内；
  - 控制台 **0 条消息**。验收用的 iframe 与探针全局变量已删除；探针期间跑完的 4 局测试存档（32 条 attempt、`sessions 4`、`score 27`、时间戳全部落在本次验收窗口内、`dailyCount 0` / `caseStars {}` / `dailyStreak 0`）已确认为本轮产物后从 `tone-detective-v1` 清除，`localStorage` 归零。
  - 附带验证：这 32 条几乎全是逃跑（`attemptsUsed 4`），`mastery` 的 active 数为 **0**——真实浏览器里再次确认「逃跑按 `timedOut` 过滤、不进错项池」是生效的。
- **未验证**：仍无截图级视觉验收（`take_screenshot` 报 `NATIVE_BROWSER_VIEWPORT_UNAVAILABLE`），"居中后是否真的更好看"只经几何留白相等推断，没有观感确认；真机（iOS Safari / 微信）下的 flex 舍入与亚像素表现未测。
- **分层自检**：纯 CSS，无新增 import、无依赖方向变化、无循环依赖。`minigame.css` 353 行远低于预警线；`play.css` 599 / `home.css` 564 本轮未动。

### 7.N 补弱项 10 题轮的页头计数与末题按钮（2026-11-10，TDD，Step 11 验收发现）

- **触发**：Step 11 浏览器验收补弱项入口时发现，`MasteryRound` 逐题把 `[question]`（单元素数组）交给子关渲染，子关里 `index === questions.length - 1` 恒为 0 === 0，于是 **10 题每一题的页头都写「第 1 / 1 题」、主按钮都写「查看侦查结果」**。这是 `3a23f9c` 的功能缺陷，不是测试环境问题：同一现象在 jsdom（`第 1 / 1 题`）与生产构建浏览器（`headerCounter: "第 1 / 1 题"` ×10）都复现。
- **先红后绿**：新增 [src/screens/Play.test.tsx](src/screens/Play.test.tsx)（先 2 例，退出确认补到 3 例），先跑出红——`expected '…第 1 / 1 题…' to contain '第 1 / 2 题'`、`expected <button>查看侦查结果</button> to be null`；再实现转绿。测试只 mock 音频 / NPC / 报错三个外部边界，出题与结算走真实代码。
- **改了什么**：
  - [src/screens/play/types.ts](src/screens/play/types.ts) 的 `RoundProps` 新增可选 `progress?: { index; total }`；
  - 三关（Tone/Word/Spell）用 `progress?.index ?? index` / `progress?.total ?? questions.length` 喂给 `PlayChrome`，按钮文案改用 `lastOfRound`（有外层进度时按外层判末题，否则退回 `isLast`）；**`next()` 里的 `isLast` 不动**——子关只有 1 题，必须继续靠它把结果交回 `onFinish`；
  - [src/screens/Play.tsx](src/screens/Play.tsx) 的 `MasteryRound` 计算 `progress = { index, total }` 并传给三个子关；顺带删掉已被正确页头取代的重复进度行 `<p className="mastery-progress">`（原先是给 1 / 1 页头打的补丁，无样式、无测试引用）。
- **同一轮验收还修了退出确认**：`MasteryRound.exit()` 原来只弹 `window.confirm`、**不接返回值**，点「取消」也照样退出（三关子关与打地鼠、家长重置都接了返回值，只有这里漏了）。改为 `if (results.length > 0 && !window.confirm(...)) return`；先补失败用例（`Play.test.tsx` 第 3 例）再实现，浏览器实测点取消仍停留 `第 2 / 10 题`、点确定回首页，且中途退出不写存档（attempts 保持 8 条）。
- **基线**：`vitest run` **53 文件 / 538 用例全绿**（9.09s / 8.63s / 8.77s 三次实测，exit 0；比 §7.M 的 535 多出的 3 例是本轮新增）；`tsc --noEmit` 0 错；`npm run build` 通过（89 模块，`index-DEde9w10.js` 289.60 kB / gzip 104.44 kB，CSS `index-sM21fCbB.css` 53.48 kB / gzip 10.72 kB 未变）。
- **生产构建浏览器实测（`PORT=4344`，360×667 同源 iframe，bundle 确认为 `index-DEde9w10.js`）**：
  - 页头逐题 `第 1 / 10 题 … 第 10 / 10 题`（10 条全对）；按钮前 9 题「下一题」、第 10 题「查看侦查结果」；
  - 重复进度行 `.mastery-progress` 数量 **0**；`scrollWidth === clientWidth === 345`（360 视口减滚动条），无横滚；
  - 整轮结束出结算页（`侦查报告`），存档从 7 条 attempt 增到 **17 条**、`sessions 1`，控制台 0 错误；
  - 家长报告：算术门禁 `8 × 7` 通过后「答题速度分布」渲染出 5 行（一次就答对 0 / 第 2 次答对 0 / 第 3 次答对 0 / 全错被提示 10 / 升级前记录 0），与这轮 10 题全部首答错、`attemptsUsed 4` 完全一致；
  - 一次探针曾读到保存前快照（速度分布只有种子 8 条、结算页未出现），用同一种子复跑两次均为 7 → 17 条且无异常，判定为探针点击丢失，已排除产品缺陷；
  - 退出确认两分支：`confirm` 返回 false 时停留原题（页头仍 `第 2 / 10 题`），返回 true 时回首页；家长报告在 360px 下 `scrollWidth = clientWidth = 345`，卡片宽 309、右边界 327，未越界。
  - 探针期间写入的测试存档已还原为进入验收前的原值（13 条 attempt、`sessions 1`），iframe 与 `window.__probe*` 全部删除。
- **未验证**：仍无截图级视觉验收（`take_screenshot` 报 `NATIVE_BROWSER_VIEWPORT_UNAVAILABLE`）；ToneRound / WordRound 两种 kind 的补弱项子关只经单测覆盖，浏览器里这轮 10 题恰好全是 spell 题。
- **分层自检**：`Play.tsx` 与 `screens/play/*` 同属 screens 层，只多传一个展示用 prop；无新增跨层 import、无循环依赖。`SpellRound 345 / WordRound 298 / ToneRound 254 / Play.tsx 121` 行，均远低于预警线。

---

### 7.O 补 `lǎi`（l_ai_3）录音缺失（2026-11-10，数据修复 + TDD）

- **现象**：用户反馈 `lǎi` 对应的音频没有播放出来；实际是**整条链路都没有声音素材**——`l_ai_3.mp3` 不存在（磁盘 / 清单 / 录音计划三处都没有），`audioTextFor('lai',3)` 也返回 `undefined`（`single-char-fallbacks.ts` 的 `lai` 行是 `'...赖'`，第 3 声是 `'.'`），所以 `playSyllable` 只能走到 Web Audio 调型提示音，孩子听到的是"叮——"的调型 beep，不是汉语拼音 `lǎi`。
- **根因**：`lai` 只做了二、四声录音（`lai2 = 来`、`lai4 = 赖`），**三声 lǎi 没有任何基础汉字可读**（pinyin-pro 反查 U+4E00–U+9FFF 全部基础 CJK 区，只有 `襰 U+8970` 一条 `lai3`）；而 `襰` 经 edge-tts 合成出的 F0 轮廓是**降调**（span −4.09，与 `l_ai_4` lài 完全相同），直接当录音源会误导孩子以为 lǎi 是四声，所以 11-05 首次生成录音时就漏了这条。
- **修法（TDD，先红后绿）**：
  - 数据层：[src/data/audio-plan.ts](src/data/audio-plan.ts) 的 `AUDIO_CHAR_OVERRIDES` 新增 `'lai:3': '䂾'`——`䂾`（石部，U+40BE，康熙字典「里亥切，来上声，磨也」）是 lǎi 的正规单音字，edge-tts 合成出的 F0 是**低平**轮廓（start 23.35 → 谷 23.01 → 尾 23.58，span +0.23，全组最低），与二声升（+3.23）与四声降（−4.09）都可区分。它落在 CJK 扩展 A 区（U+40BE），`pinyin-pro` 字典未收录，无法自动验证首读音，参考读音**按康熙字典手工登记**在测试里。
  - 测试层：[src/data/audio-plan.test.ts](src/data/audio-plan.test.ts) 加 `MANUALLY_VERIFIED_OVERRIDES` 白名单（key → 期望拼音，例如 `'lai:3' → 'lai3'`），两条主 guard（override 首读音必须等于目标音节 / 每个已计划音节参考读音必须一致）对白名单内的条目**改按登记值校验、其余照旧走 pinyin-pro**；再补一条独立测试「白名单里每条 override 都必须是单字且登记值与目标 key 一致」。先在 `audio-plan.test.ts` 跑出红（旧实现 2 条失败：`lai:3 → '䂾'` 被 pinyin-pro 判为不匹配；`l_ai_3` 被 `SYLLABLES` 全量校验判为不匹配），实现 `MANUALLY_VERIFIED_OVERRIDES` 后转绿。
  - 音频层：重跑 `npm run audio:plan`（1970 → 1971 条，多出 `l_ai_3.mp3 → 䂾`）+ `python scripts/generate_audio.py --only "l_ai_3.mp3"`，`public/audio/manifest.json` 同步刷新到 1971。
- **F0 轮廓核验**：用 [scripts/check_tone_contours.py](scripts/check_tone_contours.py) 的自相关 F0 方法抽 `l_ai_2` / `l_ai_3` / `l_ai_4`：`l_ai_3`（䂾）低平 span +0.23、全组最低；`l_ai_2`（来）升 span +3.23；`l_ai_4`（赖）降 span −4.09。**三声轮廓与二、四声可清楚区分**，符合"三声最低"的教学目标。之前误探过的 `襰` 因轮廓完全等同于 lài 已弃用，未进入代码或录音。
- **基线**：`vitest run` **53 文件 / 539 用例全绿**（比 §7.N 记的 538 多 1 例，来自 `audio-plan.test.ts` 新增的白名单校验）；`tsc --noEmit` 0 错；`npm run build` 通过（90 模块，CSS 未变）。
- **未验证**：`䂾` 是 CJK 扩展 A 的**生僻字**，edge-tts 合成听感可能有个体差异（本机只核过 F0 轮廓，未做真人试听）；若魔搭/Windows 上音色有偏差，按 §2.6 复听工具单独处理。真机试听 5–8 岁是否能从这条录音区分"三声 = 最低"仍未做（同 §7.K 遗留项）。
- **分层自检**：改动只在 `src/data/` 内部（`audio-plan.ts` 与 `audio-plan.test.ts`）+ 数据文件 `public/audio/l_ai_3.mp3` 与 `manifest.json`，无新增 import、无跨层调用、无循环依赖。`single-char-fallbacks.ts` 保持原状（`lai: '...赖'`），因为 `lǎi` 走的是 `AUDIO_CHAR_OVERRIDES` 而非 fallback 表。

---

### 7.P 补 `nōu`（n_ou_1）录音缺失 + 真人录音入管线（2026-11-10）

- **现象与根因（与 §7.O 同型但有一个关键区别）**：用户反馈 `nōu` 对应音频没播放。实际 `n_ou_1.mp3` 在磁盘 / 清单 / 录音计划三处都没有，兜底表 `nou: '...耨'` 一声位是 `'.'`，所以也只会发调型提示音。根因：`nou` 一声（nōu）在基础 CJK 区没有任何汉字可读，唯一候选是 `𱞆`（心部，U+31786，zdic.net 简/繁字典"读音 nōu，愤恨，厌恶"）。
- **与 lǎi 的关键区别**：`䂾`（扩展 A 区 U+40BE）edge-tts 合得出 mp3；但 `𱞆`（扩展 **H** 区 U+31786）比 lǎi 生僻得多——实测 **edge-tts 全部 8 个中文音色都报 "No audio was received"，合不出 mp3**；且字典里 nōu 一声只有 `𱞆` 一个字，没有能替代录音的常用字。所以 nōu **没法像 lǎi 那样自动拿到合成录音**。
- **解法（用户 17:12 提供真人录音 `D:\tmp\talk\nōu_f6c7a7.wav`，走 §7.B1 / §10.49 认可的"人声替换、保留文件名"路径）**：
  - `ffmpeg` 把 0.48s / 24 kHz 单声道 wav 转成 `public/audio/n_ou_1.mp3`（libmp3lame -qscale 2，16 kHz，3,500 字节 ≥500 通过）。
  - 数据层 [src/data/audio-plan.ts](src/data/audio-plan.ts)：`AUDIO_CHAR_OVERRIDES` 加 `'nou:1': '𱞆'`（同时作为浏览器 speechSynthesis 兜底字）；新增集合 **`NO_EDGE_TTS = new Set(['nou:1'])`** 与助手 `hasRecordingText()`——把这条**真人录音**排进 edge-tts 计划之外，防将来 `--force` 全量重录时 edge-tts 失败把磁盘人声文件删掉（它仍照常进 manifest，因为磁盘上真有 mp3）。`export-audio-plan.ts` 的计划生成循环改用 `hasRecordingText` 把关，所以 `audio-plan.json` 是 1971 条（不含 n_ou_1），而 `manifest.json` 是 1972 条（含磁盘上的 `n_ou_1.mp3`）。
  - 测试层：`audio-plan.test.ts` 的 `MANUALLY_VERIFIED_OVERRIDES` 登记 `'nou:1' → 'nou1'`（pinyin-pro 未收录 𱞆，按 zdic.net 手工登记）；「单字」断言用**码点数**（`[...char]`）而非 `string.length`——𱞆 在 JS 里是代理对（length 2），直接 `toHaveLength(1)` 会误判，这是本轮踩到的坑。`server/audio-manifest.test.js` 的"有可读汉字就该有 mp3"守卫改用 `hasRecordingText`（已内含 NO_EDGE_TTS 豁免），不再要求 n_ou_1 必须有 edge-tts 合成。
- **F0 轮廓核验**：`check_tone_contours.py` 方法抽 `n_ou_1`（人声）与 `n_ou_4`（耨）：`n_ou_1` **span +0.08**（几乎完全平，一声 ✓），`n_ou_4` span −2.33（降调四声 ✓），两者清晰可分，人声确为一声 nōu。
- **基线**：`vitest run` **53 文件 / 539 用例全绿**（与 §7.O 持平，本轮净增 0 例——`audio-plan.test.ts` 的 nōu 断言并入既有用例、manifest 守卫是改写非新增）；`tsc --noEmit` 0 错；`npm run build` 通过。
- **未验证**：真人 nōu 录音的实际**听感**（音高、清晰度、与录音库其它条目的响度一致性）未做真人试听，只核了 F0 轮廓；5–8 岁孩子能否从这条录音把 nōu 认成一（一声），仍属 §7.K 遗留的"真机试玩"未验证项。
- **分层自检**：改动集中在 `src/data/audio-plan.ts`（+测试）、`scripts/export-audio-plan.ts`（计划生成器，仍只 import `data/audio-plan`，不越层）、数据文件 `public/audio/n_ou_1.mp3` 与 `manifest.json`；`NO_EDGE_TTS` / `hasRecordingText` 都是 `audio-plan.ts` 的叶子导出，无新增循环依赖。

---

### 7.Q 删除不存在的声调组合 `ruō` / `diú`（2026-11-10，数据修正 + TDD）

- **触发**：用户确认"ruō、diú 没有这两个音，删除"。这两个是"声母 + 韵母 + 声调"在**现代标准汉语里并不存在**的组合：`若/弱` 都读 `ruò`，普通话没有 `ruō`；`丢` 读 `diū`，普通话没有 `diú`。它们此前混在 402×4=1608 的"全量覆盖"里，出题 / 自适应 / 打地鼠干扰牌 / 补弱项都可能抽到不存在的音节，必须删。
- **改了什么（数据层一处 + 测试三处 + 文档同步）**：
  - [src/data/syllables.ts](src/data/syllables.ts)：新增 `EXCLUDED_TONE_SYLLABLE_IDS = new Set(['r_uo_1','d_iu_2'])`，在 `SYLLABLES` 末尾 `.filter(...)` 精确剔除这两个**音节 id**（只删指定声调，同 base 的合法声调保留：`ruo` 剩 2/3/4 声、`diu` 剩 1/3/4 声）。`BASES` 仍是 402，`SYLLABLES` 由 1608 → **1606**，`COVERAGE.syllables` 随之变 1606（首页/家长页的覆盖数字是动态读 `COVERAGE`，自动更新，无需改 UI）。
  - [src/data/syllables.test.ts](src/data/syllables.test.ts)：覆盖断言 1608→1606；新增"excludes non-existent tone combinations (ruō, diú)"用例（`r_uo_1`/`d_iu_2` 不存在、邻居 `r_uo_4`/`d_iu_1` 仍在）；"每 base 四声"用例改为按 base 期望声调（`ruo→[2,3,4]`、`diu→[1,3,4]`、其余 `[1,2,3,4]`），不再是"恰好四声"。
  - [src/App.test.tsx](src/App.test.tsx) / [src/screens/Home.test.tsx](src/screens/Home.test.tsx)：写死的覆盖数字 `'1608'` → `'1606'`。
  - 文档同步：[AGENTS.md](AGENTS.md) §6 硬约束、[README.md](README.md)、[docs/游戏需求文档.md](docs/游戏需求文档.md)、[docs/部署文档.md](docs/部署文档.md) 的"1608"→"1606"（注明剔除 2 个不存在的 `ruō`/`diú`）；§1 与 §4.1/§4.5 的 1608 数字一并改为 1606。
- **影响面核查（为什么是"只删 2 条"这么简单）**：
  - **音频**：`r_uo_1.mp3` / `d_iu_2.mp3` 本就没有（`audio-plan.json` 与 `manifest.json` 里都查不到这两个 id），磁盘上也无对应 mp3，所以**无需删文件、无需重生成录音**；`npm run audio:plan` 仍写出 1971 条不变。
  - **词库**：`丢` 只用 `diu1`（丢失/丢人），`弱/若` 只用 `ruo4`（弱小/若干），**没有任何词用 `ruo1` 或 `diu2`**，删除不影响词表覆盖与逐音节校验。
  - **兜底表**：`single-char-fallbacks.ts` 里 `ruo`/`diu` 的 1/2 声位本就是 `'.'`（无字），删除后这两个"不存在的组合"也不再需要兜底字，无回归。
  - **出题链**：`toneOptionsFor` / `pickTargetTone` / `moleTurn` / 案件池 `caseBases` 全部从 `BY_BASE`/`SYLLABLES` 取值，删除后 `ruo`/`diu` 各剩 3 声，干扰牌与选项自然变 3 张（UI 兼容，`pickOptions` 按池取数）；**目标音节绝不会被抽成被删的 `ruo1`/`diu2`**。
  - **拼写题**：`spellOptionsFor` 的 `toneOptions: [1,2,3,4]` 是固定选项面板（孩子选错 tone 即判错），不依赖 `SYLLABLES` 里存在 `r_uo_1`；若题目 base 是 `ruo`，选"一声"会被判错——正确，因为 ruo 没有一声。
  - **旧存档 mastery**：`mastery` 的声调错项 key 是 `${base}_tone_${tone}`，若旧存档里有 `ruo_tone_1`/`diu_tone_2`，删除后 `masteryQuestionFor` 的 `lookupSyllable` 反查不到该音节会返回 null、该条被静默跳过（`buildMasteryRound` 已 `filter(q => q !== null)`），不崩、不报错，只是这条错项不能再出题——可接受的行为（该音节本就不该存在）。
- **TDD**：`syllables.test.ts` 的 1606 / excludes 两条先跑红（实现前 `SYLLABLES` 仍是 1608、`r_uo_1` 仍存在），加 `.filter(...)` 后转绿。
- **基线**：`npx vitest run` **53 文件 / 540 用例全绿**（比 §7.P 记的 539 多 1 例，来自 `syllables.test.ts` 新增的"excludes non-existent combinations"用例；净增的 word-candidates.test.ts 属并发 WIP、未纳入本次基线）；**排除无关 WIP 文件 `src/game/word-candidates.test.ts` 后 `tsc --noEmit` 0 错**（该未跟踪 WIP 文件 import 了尚不存在的 `./word-candidates` 模块，会单独让 `npm run build` 失败，属既有 WIP，与本次改动无关）；`vite build` 模块 90 通过。
- **未验证**：无。纯数据删除，540 用例 + tsc（排除 WIP）+ 构建全绿；音频/词库/兜底影响面已逐项静态核对。
- **分层自检**：改动集中在 `src/data/syllables.ts`（叶子数据）+ 三处测试 + 文档；无新增 import、无跨层调用、无循环依赖。`BASES` 保持 402（`VALID_SYLLABLES` 未动），只是 `SYLLABLES` 在生成后精确滤掉 2 条。

---

### 7.R 「生成游戏词」加音频文件存在性守卫（2026-11-10，纯叶子模块 + TDD）

- **需求**：生成游戏词时，**先确认该词拼音对应的音频文件存在，不存在就跳过、选一个新（下一个）候选**。确认范围（与用户对齐，按推荐来）：Q1 = 从候选词表挑选可播放词（纯叶子模块，`availableAudioIds` 由调用方注入，测试可复现）；Q2 = **只查词级录音 `word_<id>.mp3`**（词语辨调关卡真正播放的就是它，见 §4.4 与 §5.1；音节级 `<base>.mp3` 不由本守卫管）。
- **为什么要有守卫**：`src/game/audio.ts` 的 `playWord` 在清单缺 `word_<id>.mp3` 时会回退到 `speechSynthesis` 读整个词（§4.5 兜底阶梯）。语音合成与录音听感不等价（§10.5），尤其词级兜底会把整词念成普通话而非"录音里那个词"，对 5–8 岁孩子不友好。所以生成词时若词级录音缺，就该**跳过这个候选词、换下一个**，而不是硬塞给合成兜底。
- **改了什么**：
  - **新纯叶子模块** [src/game/word-candidates.ts](src/game/word-candidates.ts)（57 行，只 import 同层 `game/tone.ts` 的 `markTone`/`Tone`，不 import `progress`/`screens`/`components`/`data`，满足 §1.3 叶子约束）：
    - `wordAudioFile(candidate)` → `word_<id>.mp3`（与 `words.ts` 的 `audioId` 规则一致）；
    - `wordPinyin(candidate)` → 用 `markTone` 由 `parts` 渲染带调拼音（与 `words.ts` 的 `pinyin` 生成方式一致，满足 §6「标调唯一入口」）；
    - `hasAudio(candidate, available)` → 该词级录音是否在传入的音频集合里（`available` 支持 `Set` 与普通数组两种）；
    - `selectPlayableWords(candidates, available, count)` → **按候选顺序挑可播放词**：逐个检查词级录音是否存在，缺失就跳过、继续下一个，凑满 `count` 为止；无随机、顺序确定，结果可复现（测试不依赖随机）。
  - **配套入口脚本** [scripts/select-playable-words.ts](scripts/select-playable-words.ts)（53 行）+ `package.json` 的 `words:select`（`vite-node`）：读 `public/audio/manifest.json` 的真实文件清单当 `availableAudioIds`，默认喂全部 770 词库，可选喂一个 `WordCandidate[]` JSON 候选文件与 `--count=N`；打印「选了哪些 / 因缺录音跳过了哪些」。这是"生成游戏词"的可用入口，把守卫真正跑起来。
  - **测试** [src/game/word-candidates.test.ts](src/game/word-candidates.test.ts)（78 行 / 10 例，与被测模块同目录，走 §4 TDD）：词级录音名、`markTone` 拼音渲染、按序挑 + `count` 封顶、缺录音跳过选下一个、`count≤0` 返回空、无可选返回空、接受数组而非 Set、逐候选可用性、**全 770 真实词库喂入仍全部可选**（把 `WORDS` 直接喂进 `selectPlayableWords`，逐词断言词级录音存在）。
- **TDD**：先写 `word-candidates.test.ts` 跑出红（`Failed to load url ./word-candidates ... Does the file exist?`，模块不存在），再实现模块转绿（10/10）。
- **基线**：该文件 10 例全绿；全量 `vitest run` **54 文件 / 550 用例全绿**（含那条偶发超时的 Phaser `Adventure.test.tsx`，本次恰好通过）；`tsc --noEmit` 0 错；`npm run build` 通过（89 模块）。
- **真实清单实测（`npm run words:select`）**：`candidates 770 | available recordings 1972`（清单里 770 个 `word_*.mp3` + 1202 个单音节）→ `picked 770`、`skipped 0`（当前 770 词全有词级录音，故 0 跳过，符合现状）。**跳过路径用 `.agnes/work/word-candidates-demo.json` 候选文件演示**（含一个磁盘上没有录音的 `brand_new_word`）：`candidates 3 | picked 2 | skipped 1`，跳过的正是 `brand_new_word`（`missing word_brand_new_word.mp3`），`mama`/`hushi` 递补选中——正是"如果不存在就跳过，选一个新的"。
- **未验证 / 风险**：① 本守卫**只管词级 `word_<id>.mp3`**，不检查每个非轻声音节的 `<base>.mp3`；若将来某词有词级录音但缺个别音节级录音，单音节关/拼写关仍会按 §4.5 走兜底——这是设计边界（Q2 明确只查词级），需要更严时再扩展 `selectPlayableWords` 的可用集合构造；② `words:select` 脚本与 `word-candidates.ts` 都在 `scripts/` 与 `src/game/`，脚本不在 `vitest`/`tsc` 的 include 范围内（同 §10.47 的本地 QA 脚本待遇），行为只靠手动 `npm run words:select` 验证；③ 真机听感仍属 §7.K 遗留未验项。
- **分层自检**：新增依赖方向只有 `game/word-candidates.ts → game/tone.ts`（叶子），`scripts/select-playable-words.ts → data/words + game/word-candidates`（脚本，不 import screens/components）。无跨层调用、无循环依赖。`word-candidates.ts` 57 行、`word-candidates.test.ts` 78 行、`select-playable-words.ts` 53 行，均远低于 600 预警线；`play.css` 599 / `home.css` 564 本轮未动。

---

### 7.S server HTTP 冒烟：health / NPC / report / 限流 / 静态缓存（2026-11-10，只读验证）

- **环境**：当前生产构建（`dist` 的 `index-BWMGNZu1.js`，304,932 B，2026-11-10 18:15）+ `PORT=4344 npm start`；本机没有 `MODELSCOPE_API_KEY` / `GITHUB_TOKEN`。全部用 curl 实测，**未改任何代码、测试或构建产物**。
- **健康检查**：`GET /api/health` → `200 {"ok":true,"npc":"fallback","report":"fallback"}`（未配置 Key 时如实标 fallback）。
- **NPC `POST /api/npc`**：
  - 合法 payload（`errorType:"medial"`、`hintLevel:1`、`tone:3`）→ `503 {"error":"npc_not_configured"}`。**注意**：§0 旧待办写的「medial 入参 200」是配置 Key 后的期望；未配置时正确行为就是 503（前端走本地提示，不假装成功）。
  - `errorType:"bogus"` / `hintLevel:9` / `questionId:""` → 均 `400 {"error":"invalid_context"}`。
  - 限流 30 次/分：干净窗口下第 1–30 次 503，第 31 次 `429 {"error":"rate_limited"}`。
- **报错 `POST /api/report`**：
  - 合法 payload → `503 {"error":"report_not_configured"}`（无 token，不伪造 issue）。
  - `reason:"spam"` / `mode:9` / `questionId:""` / `tone:9` / `rate:3` / `label:"   "` / `audioSource:"bogus"` → 均 `400 {"error":"invalid_report"}`。
  - 限流 5 次/分：窗口内第 6 次 `429 {"error":"rate_limited"}`。
- **静态与回退**：
  - `/assets/index-BWMGNZu1.js` → 200，`Cache-Control: public, max-age=3600`；`/` → 200，`Cache-Control: public, max-age=0`；
  - `/sw.js` 与 `/audio/manifest.json` → `Cache-Control: no-cache`；
  - 全站 `X-Content-Type-Options: nosniff`、`Referrer-Policy: no-referrer`；**没有** `X-Powered-By` 与 `X-Frame-Options`（符合魔搭 iframe 嵌入约束）；
  - `GET /detective/any` → 200 且返回 `index.html`（SPA 回退）；`GET /api/nope` → `404 {"error":"not_found"}`。
- **发现的小粗糙点（未改，记入 §10 第 64 条）**：向 `/api/npc` 或 `/api/report` 发送**非法 JSON** 时，返回的是 Express 默认 HTML 错误页（本机因 `NODE_ENV` 未设而带堆栈；Docker 设了 `NODE_ENV=production` 不显示堆栈，但仍是 HTML），不是 `{"error":...}` JSON。前端只会发合法 JSON，当前不影响功能。
- **未验证**：真实 `MODELSCOPE_API_KEY` 下的 NPC 200、真实 `GITHUB_TOKEN` 下的 issue 201（§9 P0/P1 用户侧项）、公网 HTTPS、真机与截图级视觉。

---

### 7.T 补 sě（s_e_3）录音缺失 —— 拼音串直录（2026-11-10，数据修复 + TDD）

- **现象**：`s_e_3.mp3` 在磁盘 / 清单 / 录音计划三处都没有，`characterFor('se',3)` 也是 `undefined`（se 的 TTS 兜底只有 4 声"色"，`single-char-fallbacks.ts` 的 se 一行一声/二声/三声位都是 `'.'`），所以 `playSyllable` 只能走到 Web Audio 调型提示音，孩子听到的是"叮——"不是汉语拼音 sě。
- **与 §7.O / §7.P 同型但更罕见**：lǎi 有扩展 A 区 䂾、nōu 有扩展 H 区 𱞆 可喂 edge-tts；**sě 在任何字典区都没有汉字**——pypinyin（TONE3，扫基础 CJK + 扩展 A + 兼容区）与 pinyin-pro 双源独立反查都是 0 字，汉语拼音网也注明"新华字典暂未收录 sě 的字"。所以 §7.O 的"选一个单音字"路径不可用。
- **解法（edge-tts 直接合带调拼音串，走 §7.B1 / §10.49 认可的"给磁盘补一条 mp3"路径）**：
  - 数据层 [src/data/audio-plan.ts](src/data/audio-plan.ts)（73 行）：新增 `AUDIO_PINYIN_RECORDINGS = new Set(['se:3'])` + `recordingTextFor(base, tone)`（拼音源用 `markTone` 生成带调拼音串作 edge-tts 源文本，其余回落 `audioTextFor` 的汉字）；`hasRecordingText` 改用 `recordingTextFor`。**关键约束**：拼音串**绝不进 `AUDIO_CHAR_OVERRIDES`**（那是浏览器 speechSynthesis 兜底用的，会把 "sě" 读成英文字母——§7.H 修过的事故），浏览器侧 se:3 仍走调型提示音，不变。
  - 计划生成 [scripts/export-audio-plan.ts](scripts/export-audio-plan.ts)：门槛 `hasRecordingText`、源文本 `recordingTextFor`，`s_e_3.mp3` 条目 `text="sě"` 进计划（1971 → 1972 条）。
  - 清单守卫 [server/audio-manifest.test.js](server/audio-manifest.test.js)（46 行）："有录音源该有 mp3"的判定从 `audioTextFor` 换成 `recordingTextFor`，s_e_3 从此受清单一致性保护（同 nōu 的处理）。
  - 音频层：`npm run audio:plan && npm run audio:gen --only s_e_3.mp3`（默认音色 `zh-CN-XiaoxiaoNeural`），`public/audio/s_e_3.mp3` 6768 字节（≥500 通过），`manifest.json` 1972 → **1973** 条、与磁盘一致。
- **TDD（先红后绿）**：`src/data/audio-plan.test.ts`（76 行）先加 2 例并跑红（`AUDIO_PINYIN_RECORDINGS` / `recordingTextFor` 不存在，2 failed / 5 passed），实现后 7/7 全绿。断言：`se:3` 在拼音录音集、`recordingTextFor('se',3) === 'sě'`、`audioTextFor('se',3)` 仍为 undefined（浏览器兜底不变）、非拼音源回落汉字（`zang:4 → 葬`）、两者都无的条目 undefined（`dei:3`）。
- **F0 轮廓核验（项目自己的自相关方法，`check_tone_contours.py`）**：`s_e_3`（新）span −0.09、mean 22.65，序列 23.0→22.6（谷底）→22.8 低平/浅 V，**三声最低判据 PASS**（mean 22.65 < s_e_4 的 28.51）；对照 `s_e_4`（sè）span −5.39 一路降、四声判据 PASS。两者轮廓可分。
- **基线**：`vitest run` **54 文件 / 552 用例全绿**（比 §7.R 的 550 多 2 例，来自 `audio-plan.test.ts` 新增的两条）；`tsc --noEmit` 0 错；`npm run build` 通过（89 模块）。
- **未验证**：edge-tts 合 "sě" 的**真人听感**（本机只核了 F0 轮廓，未试听）；5–8 岁孩子能否从这条录音认得三声仍属 §7.K 遗留的"真机试玩"未验证项。若魔搭/Windows 上音色有偏差，按 §2.6 复听工具单独处理。
- **分层自检**：改动集中在 `src/data/`（`audio-plan.ts` + 测试）+ `scripts/export-audio-plan.ts` + `server/audio-manifest.test.js` + 数据文件 `public/audio/s_e_3.mp3` 与 `manifest.json`。新增依赖方向只有 `data/audio-plan.ts → game/tone.ts`（叶子），无跨层调用、无循环依赖。`audio-plan.ts` 73 行、`audio-plan.test.ts` 76 行、`audio-manifest.test.js` 46 行，均远低于 600 预警线；`play.css` 599 / `home.css` 564 本轮未动。

### 7.U 声调冒险界面美化（2026-11-11，TDD + 生产构建截图验收）

- **起因**：用户看截图反馈「声调冒险的界面太丑了」——原画面是黑底 + 两个纯色三角山 + 绿线地面 + 紫方块玩家 / 黄方块金币，外层 HUD 是红字加方按钮。
- **纯绘制层（不动任何判定）**：新 [src/screens/adventure/palette.ts](src/screens/adventure/palette.ts)（113 行）放配色与静态装饰纯函数，新 [src/screens/adventure/scenery.ts](src/screens/adventure/scenery.ts)（414 行）放全部 Phaser 绘制；[PlatformerScene.ts](src/screens/adventure/PlatformerScene.ts)（409 行）只留状态、手动 AABB 物理与帧循环，游戏对象由 `Rectangle` 改 `Container`。画布内包括：56 条横带模拟三段黄昏渐变（`skyColorAt`）、确定性星空 + 月牙、三层不同 `scrollFactor` 的山与云、低矮树丛、峡谷雾；草岛平台（草皮 / 砖纹 / 浮岛垂坠 / 花与蘑菇）、浮动旋转金币、带眼睛腮红的小怪、琥珀拱形音叉门（音叉 + 招牌 + 两侧灯）、终点旗、戴帽小侦探；`+5` / `★` / `开门！` 浮字由 `updateFloaters` 自己算 age，不用 tween 抢物理状态。
- **一个已修的坑**：远景层统一 `setScrollFactor(x, 0)`，**绘制 y 必须直接用屏幕坐标 0..520**；初版误按世界坐标加了 200 的相机偏移，山和云落到视口外，是浏览器截图发现的。近景山色也调亮了一档以拉开层次。
- **页面层**：[Adventure.tsx](src/screens/adventure/Adventure.tsx)（442 行）顶栏改关卡名牌、HUD 改三张卡（心形体力 / 金币 / 积分）、画布加观察窗内缘与关卡 chip、门答题改玻璃拟态卡（`TONE_SYMBOLS` 声调符号 + `TONE_PATHS` 调型曲线；符号用 `aria-hidden`，按钮可访问名仍是「第N声」）、虚拟按键与结算横幅重做。Phaser 内的 `coinText` 删除，改由 React 叠加层用 `coins` state 显示，不再维护两套数字。
- **样式**：`adventure.css` 重写为页面外壳（335 行），画布内浮层拆到新 `adventure-gate.css`（293 行），`index.css` 按原顺序引入。合并版一度 623 行超 600 预警线，拆开后全部达标。
- **TDD**：`palette.test.ts`（9 例）先因模块不存在跑红，再实现转绿；覆盖颜色插值 / clamp、渐变端点与亮度单调、星空确定性与范围、浮台判定、装饰点不越界。Phaser 绘制与 CSS 属纯视觉，无法在 jsdom 自动化，改由生产构建浏览器截图验收。
- **测试稳健性**：`Adventure.test.tsx` 增加 `waitForBoot`（`waitFor(..., { timeout: 3000 })`）替换 4 处默认 1s 等待，关闭 §10.53 记录的偶发超时；**所有断言未改**。
- **验证**：`vitest run` 55 文件 / 561 用例全绿、`tsc --noEmit` 0 错、`npm run build` 通过（91 模块，Phaser 仍独立 chunk gzip 381.69 kB）。生产构建（`PORT=4344 npm start`）用 Chrome（playwright-cli，390×844 与 360×780）实测并截图：首屏、门前、听音答题卡、答对开门后场景共 4 张；键盘右移 + 跳越过第一个缺口 → 触发 g1 答题叠层 → 点「第2声」后 `overlay=0`、血量仍 3；`document.documentElement.scrollWidth === 360 === innerWidth`；控制台仅 1 条 Phaser 启动日志，0 错 0 警。
- **未验证**：真机触屏按键手感、iOS Safari / 微信内置浏览器、低端机 WebGL 帧率、5–8 岁孩子对黄昏夜空风格与门的辨识度（需真人试玩）。
- **分层自检**：`screens/adventure/* → game/platform.ts + game/tone.ts + palette.ts`，`scenery.ts` 只被 `PlatformerScene.ts` 引用，`palette.ts` 不依赖 Phaser / DOM，无反向 import、无环；screen 未直接碰存储、网络、音频。最大改动文件 442 行，均低于 600 预警线；`play.css` 599 / `home.css` 564 本轮未动。

### 7.V 报案单 / 线索卡 / 装备卡 / 打地鼠棋盘截图验收 + 两处视觉修复（2026-11-12，生产构建 + Chrome 实拍）

- **范围**：§9 点名的四处——今日悬案报案单、结算页线索卡、装备卡、打地鼠棋盘；答题页答对态也在复拍中发现并修了缺陷。冒险页见 §7.U。
- **方式**：Playwright 驱动系统 Chrome（headless，DPR 2）打开 `PORT=4344 npm start` 的生产构建；主视口 360×780 / 390×844，报案单另测 350×667 与 375×667。答题用 React fiber 从 `.tone-trace` 读目标声调再按调型画线（1606 个带调音节里只有 1203 个有录音，其余走合成，不能靠音频请求判断题目）。截图与实测数据在 [docs/screenshots/2026-11-12/](docs/screenshots/2026-11-12/)，`report.json` 记录每屏 `scrollWidth`、标题行数、线索与装备数量、棋盘几何。
- **定时动画误判**：首轮拍到了 `PlayChrome` 开场横幅（1500ms，§10.56）与结算宝箱（约 2.1s 消失），看起来像遮挡缺陷；复拍改为进关等 1900ms、结算等 2600ms，两者都恢复干净态。首轮过程文件已清理，只保留最终 16 张。
- **修复①：360px 报案单标题折行**。今日悬案标题 `「展墙上的声调曲线，被人擦成一片空白！」` 在 15px 时一行差约 4px，把 `白！」` 折到第二行（孤立 45px），350px 同样。现在 [src/styles/cases.css](src/styles/cases.css) 增加 `@media (max-width: 380px) { .brief-line { font-size: 14px } }`（346 → 353 行）。复验 350/360/375px 均 1 行 14px，390px 保持 15px 1 行。
- **修复②：答对后的 `+N 分` 飘字跑到屏幕外，并造成横向溢出**。ToneRound 的 `.points-chip` 在 `.answer-strip` 里，但 `.answer-strip` 没有定位（`position: static`），飘字实际以视口为定位祖先：`top: -8px` 让它出现在 y ≈ −17px（看不见），`right: -4px` 让文档 `scrollWidth` 比视口多 4–7px（360 实测 365–367、390 实测 394），答完每题都能横向拖动。现给 [src/styles/play-game.css:301](src/styles/play-game.css#L301) 的 `.answer-strip` 加 `position: relative`（439 → 440 行），飘字回到答案条右上角。复验：360/390 答对后 0–1800ms 每 150ms 采样，`scrollWidth` 始终等于 `innerWidth`，截图中 `+10 分` 可见且不越界。Word / Spell 的飘字本来就在 `.question-panel`（已有 `position: relative`）里，不受影响。
- **其余结论**：线索卡 2 找到 / 2 未找到混合态正常；装备卡滚到页底时最后一张卡底 658 < Tab 顶 740（360×780）、722 < 804（390×844），无遮挡，4 张未解锁卡与解锁条件正常；打地鼠 5 洞 3 牌、360/390px 无横滚，棋盘底 398（780 高）/ 427（844 高），高视口下下方留白偏多但 667px 布局是此前验收过的样子，不改间距。
- **网络与报错**：答题时 2 条 `503 /api/npc` 是未配置 `MODELSCOPE_API_KEY` 的预期回退（§10.4），`pageErrors` 0，其余控制台 0。
- **验证**：改动后 `tsc --noEmit` 0 错、`npx vite build` 通过（`index-DIzQv7Cj.css` / `index-CYlytjx8.js`），按 §10.51 的临时目录方式更新 `dist` 后再截的图；`vitest run` 55 文件 / 561 用例全绿。两处都是纯样式，无逻辑改动。
- **未验证**：真机（iOS Safari / 微信内置浏览器）与系统字体差异；标题 14px 的余量基于 Windows Chrome 字体，换字体仍需复测；真机触屏手感、录音听感未验收。截图是 headless Chrome 渲染，不是真机。

### 7.W 补弱项 10 题轮 / 家长报告截图验收 + 开场横幅重播修复（2026-11-12，TDD + 生产构建 + Chrome 实拍）

- **范围**：§9 剩下的两块——补弱项「调调的挑战」10 题轮（练习 Tab 入口、题内页头、拼写子关、末题按钮、结算页）与家长报告「答题速度分布」。冒险页见 §7.U，报案单等四屏见 §7.V。
- **方式**：同一套 Playwright 脚本（`.agnes/work/visual-check-2026-11-12-r3.cjs`，本地过程文件不提交）驱动系统 Chrome（headless，DPR 2）打开 `PORT=4344 npm start` 的生产构建，视口 360×780 / 390×844。补弱项用种子存档预置 9 个 active 错项（6 个声调 key + 3 个拼写 key），让 10 题同时覆盖 ToneRound 与 SpellRound；拼写题从 React fiber 读 `questions[0].target` 后按声母/介母/韵母/声调点正确卡片。家长报告用 24 条种子 attempt 铺满 5 个速度档（12 / 5 / 4 / 2 / 1，含 1 条旧数据 unknown），再通过算术门禁进入。
- **截图与数据**：新增 12 张截图与 `report-mastery-parent.json`，与 §7.V 的 16 张同在 [docs/screenshots/2026-11-12/](docs/screenshots/2026-11-12/)，JSON 记录每屏 `scrollWidth`、页头文案、答题结果、横幅重播次数与 5 档条宽。
- **修复：补弱项每题都重播全屏开场横幅**。`MasteryRound` 用 `key={index}` 逐题重挂子关卡，`PlayChrome` 的 `intro` 状态每次初始为 true，于是第 2–10 题都会再盖一次「单音节辨调 / 听音拼写 → 开始侦查」1500ms 横幅（首轮实测 9/9 次，第 10 题截图被整屏遮住）。修法：`PlayChrome` 的 `intro` 初始值改为 `index === 0`，只有轮次首题展示；普通关卡本来只在 index 0 挂载，行为不变。TDD：先补 `src/screens/Play.test.tsx`「does not replay the round intro banner on every mastery question」，观察到第 2 题仍渲染 `.stage-banner` 的失败，再改实现转绿。
- **其余结论**：10 题页头依次 `第 1 / 10 → 第 10 / 10 题`，末题才出现「查看侦查结果」；整轮 10 条 attempt 落库、`sessions` 10 → 11、9 个 active 错项仍在池中；结算页 100% / 100 分，无案件结案区块（补弱项不挂案件，预期）。家长报告速度分布 5 档数值与种子一致（12 / 5 / 4 / 2 / 1），条宽 97 / 41 / 32 / 17 / 0 px（360）与 112 / 48 / 37 / 19 / 0 px（390），逐档递减，unknown 档不出条；360/390 均 `scrollWidth === innerWidth`，无横滚、无遮挡。
- **网络与报错**：本轮 `httpErrors` / `pageErrors` / 控制台错误均为 0（补弱项无 NPC 请求；家长报告纯本地）。
- **验证**：`tsc --noEmit` 0 错、`npx vite build` 通过（`index-DY_53GRt.js` 291.83 kB / gzip 105.04 kB，CSS `index-DIzQv7Cj.css` 58.82 kB），按 §10.51 的临时目录方式更新 `dist` 后复拍；`vitest run` 55 文件 / 562 用例全绿。
- **未验证**：真机、系统字体差异与真机触屏；补弱项按严重度 × 近期度加权，同一 base 可能出现多题，出题权重与重复度是否适合 5–8 岁仍待真人试玩。截图是 headless Chrome 渲染，不是真机。

### 7.X SPA 回退对缺失静态文件返回 404（2026-11-12，TDD + 生产构建 curl + Chrome 实测）

- **问题**：`server/app.js` 的 SPA 回退对所有非 `/api` 路径返回 `index.html`，缺失的 `/audio/*.mp3` 或 `/assets/*.js` 会得到 `200 text/html`；`public/sw.js` 的静态分支只判断 `status === 200 && type === 'basic'` 就写入缓存，可能把 HTML 当作录音或脚本长期留下（§10.45 记录的风险路径）。
- **改动**：`app.get('*')` 在 `/api` 判断之后、`sendFile` 之前增加守卫——`req.path !== '/index.html' && path.extname(req.path)` 时返回 `404 text/plain`。无扩展名的客户端路由（如 `/case/1`、`/parent`）与显式 `/index.html` 仍回退外壳。`public/sw.js` 的 `CACHE_NAME` 由 `tone-detective-shell-v2` 升到 `-v3`，激活时清掉可能已污染的旧缓存；`src/game/offline-sw.test.ts` 的缓存名常量同步。
- **附带**：补 [public/favicon.svg](public/favicon.svg)（黄昏夜空 + 金色放大镜 + 二声上升线），在 [index.html](index.html) 用相对路径 `./favicon.svg` 声明，兼容 `base: './'` 的子路径部署；SW 预缓存解析 HTML 时会一并缓存它。
- **TDD**：先在 `server/app.test.js` 补「returns 404 for missing asset files instead of the html shell」，覆盖 `/assets/index-old.js` 与带查询串的 `/audio/missing.mp3?cache=1`；实现前实测失败（200 → 期望 404），实现后 `server/app.test.js` 18 条、`offline-sw.test.ts` 11 条全绿。
- **验证**：`tsc --noEmit` 0 错；`npx vite build --outDir .tmp-dist-1112d` 通过（hash 与 §7.W 相同：`index-DY_53GRt.js` 291.83 kB / gzip 105.04 kB、CSS 58.82 kB），只把 `public/sw.js` 同步到 `dist/sw.js`。按用户指示查清并终止 4344 上的旧服务（PID 72204，`node server/index.js`，2026-11-10 19:30 启动），用当前源码在 4344 重启：缺失 mp3 / js 均为 `404 text/plain`（body 为 `Not Found`），`/case/1` 与 `/parent` 200 HTML，`/index.html` 200，`/api/missing` 404 JSON，`/sw.js` 200 + `no-cache` + `shell-v3`，现有 hash JS 200 JS、`b_a_1.mp3` 200 `audio/mpeg`。系统 Chrome（headless，360×780）实测：首页标题与正文正常、无横向滚动（`scrollWidth 360 === innerWidth 360`）、SW `controller === true` 且 `activated`、缓存只有 `tone-detective-shell-v3`；再预置一个含 `/audio/poison.mp3` 的旧 `shell-v2` 缓存并重载，v3 激活后 `shell-v2` 被整条清掉。补图标后复测：`/favicon.svg` 200 `image/svg+xml`，浏览器不再请求 `/favicon.ico`，控制台 0 报错、无 page error。全量 `vitest run` 55 文件 / 563 用例全绿。
- **未验证**：iOS Safari / 微信内置浏览器上的真实升级流程（headless Chrome 已验证 v2 → v3 清理，但不是真机）；旧版 SW 在锁屏/后台长期存活时的极端升级路径。

### 7.Y 用当前源码重建镜像 + 容器在线/离线验收（2026-11-12，Podman + curl + Chrome）

- **依赖瘦身**：首建镜像 310 MB，运行阶段 `npm ci --omit=dev` 把 phaser / react / react-dom（约 146 MB）装了进去，而前端已由 Vite 打进 `dist`，服务端只需要 express。把三者移到 `devDependencies`（`npm install --package-lock-only --ignore-scripts` 同步 lockfile），Dockerfile 运行阶段加注释说明，重建后 **168 MB**。
- **镜像**：`localhost/tone-detective:latest`，多阶段 `node:20-alpine`，以 uid 1000 的 `node` 用户运行。2026-11-12 的验收镜像为 `74d59064601b`（168 MB）；2026-11-13 补 API 请求体错误统一 JSON 后复建为 `7901cfef4ced`，同日稍晚加 gzip 压缩后复建为 `d0769af3f7a8`（168 MB）；2026-11-16 用含 §7.AE–AH 前端的当前源码复建为 `8de6ebca32ce`（168 MB）；2026-11-18 含 §7.AJ/AK 新录音复建为 `2bbdd1eba846`（168 MB，当前 `latest`，见 §2.4 / §7.AL）。分层约 base 138 MB + `dist` 25.3 MB + 生产依赖 4.37 MB + `server` 48.1 kB；容器内 `node_modules` 4.9 MB、`dist` 25.2 MB。旧 `localhost/tone-detective:local`（`57128b6e9259`，172 MB）保留未删。
- **HTTP 验收**（容器 `td-verify-1112`，17862:7860，验收后已删除）：`/api/health` 为 `{"ok":true,"npc":"fallback","report":"fallback"}`；`/` 与 `/favicon.svg` 200；缺失 `/audio/*.mp3`、`/assets/*.js` 均 `404 text/plain`（§7.X 的守卫在镜像内生效）；`/case/1` 200 HTML；`/api/missing` 404 JSON；`/sw.js` 200 + `no-cache` + `shell-v3`；`/audio/manifest.json` 200 + `no-cache`；现有 hash JS 与 `b_a_1.mp3` 200；响应头无 `X-Frame-Options`。
- **浏览器验收**（系统 Chrome headless，360×780）：在线时首页正常、无横向滚动、SW `controller` 成立且缓存为 `shell-v3`（含 favicon、manifest 与 2 个 assets）、控制台/页面/HTTP 错误均为 0；停掉容器后重载，首页从缓存加载（不是离线错误页），`/parent` 返回缓存外壳（`App` 无 pathname 路由，深链只验证 SW 回退，属既有设计）。
- **未验证**：魔搭平台侧实际上传、公网 HTTPS 下的 SW 激活与首次加载耗时；真机断网与 iOS/微信内置浏览器。镜像本身已就绪，剩下的全是平台与设备环节。

### 7.Z `/api/*` 请求体错误统一返回 JSON（2026-11-13，TDD）

- **问题**：`express.json()` 的解析失败与超限错误此前没有 API 级错误中间件，落到 Express 默认错误页——`/api/npc`、`/api/report` 收到非法 JSON 时返回 `400 text/html`，超过 `8kb` 时返回 `413 text/html`，与 API 一律 JSON 的约定不一致（§10.64）。
- **改动**：在 `server/app.js` 的 SPA 回退之后注册 4 参数错误中间件：`res.headersSent` 时交回 `next(error)`；`/api/*` 的 `entity.parse.failed` 返回 `400 {"error":"invalid_json"}`、`entity.too.large` 返回 `413 {"error":"payload_too_large"}`；其余错误继续交给默认处理。
- **TDD**：先在 `server/app.test.js` 新增「returns json for malformed request bodies」（发送 `{"broken":`）与「returns json when the body exceeds the size limit」（发送 9000 字符填充的合法 JSON）；两条实现前均实测 `text/html` 失败，实现后 `server/app.test.js` 20 条全绿。
- **验证**：全量 `vitest run` 55 文件 / 565 用例全绿，`tsc --noEmit` 0 错。本地 4344 用当前源码重启（旧 PID 45856 / 71852 先后终止）：非法 JSON → `400 application/json`（`{"error":"invalid_json"}`）、超限 → `413 application/json`（`{"error":"payload_too_large"}`）、`/audio/missing.mp3` 仍 `404 text/plain`、`/sw.js` 仍 `shell-v3`、`/api/health` 200。镜像重建为 `7901cfef4ced`（168 MB，见 §2.4），容器 `td-api-1113b` 复验两条 API 路由的 400/413 均为 JSON，缺失 mp3 / 未知 API / 首页结果不变，容器已删除。
- **未验证**：真实反向代理/网关在请求体被截断或超限时的行为；本机与容器直连均已覆盖。

### 7.AA 本地首屏与离线加载耗时基线（2026-11-13，Playwright + 系统 Chrome）

- **目的**：§9 P1 第 3 项要求“记录首次加载耗时”。平台冷启动与公网 HTTPS 无法在本机测，先用本地生产服务（`PORT=4344 npm start`，当前源码 + `dist`）测一个下界。
- **方法**：Playwright-core 驱动系统 Chrome（headless，360×780，`--mute-audio`），全新 context（无缓存/无存储）访问首页，等 SW 接管后采集 `performance` 导航/资源条目与 `caches` 状态；再 reload 采集热加载。脚本为临时文件，测完已删，未入库。
- **冷加载**：`DOMContentLoaded` / `load` 均 **41 ms**；页面资源 3 条（`index-DY_53GRt.js` 307,427 B、`index-DIzQv7Cj.css` 59,118 B、`favicon.svg` 1,072 B），合计传输 **367,617 B（≈359 KB）**；SW `activated`、`controller === true`，缓存 `tone-detective-shell-v3` 共 **5 条**（外壳 + JS + CSS + favicon + manifest）；含等待 SW 接管的墙钟 **210 ms**。
- **热加载（reload）**：`DOMContentLoaded` / `load` 均 **25 ms**；资源 2 条（JS / CSS）`transferSize` 均 **0**（全部命中 SW 缓存），合计传输 **0 B**；SW 状态不变；墙钟 **40 ms**。
- **重要观察（已被 §7.AB 取代）**：本轮测时本地 `express.static` **未启用压缩**，`transferSize` ≈ 原始体积（JS 307 KB 对应构建产物 291.83 kB / gzip 105.04 kB）。**2026-11-13 稍晚已给服务端加 `compression` 中间件（§7.AB）**，冷加载合计传输降到 120,856 B；下面这组 367,617 B 数字保留作未压缩时的历史基线。
- **未验证**：平台冷启动、公网 HTTPS 下的真实首屏耗时与压缩行为；答题音频的首次拉取耗时（本轮只测首页外壳，未进入关卡）；真机与弱网。

### 7.AB 服务端启用 gzip 压缩（2026-11-13，TDD）

- **问题**：§7.AA 实测本地 `express.static` 未压缩，冷加载首屏按 ~359 KB 传输（JS 307 KB 原样下发）；若平台反向代理也不做 gzip，公网首屏会偏大。构建产物早已给出 gzip 估算（JS 105.04 kB），但服务端没真正压。
- **改动**：`server/app.js` 在安全头中间件之后加 `app.use(compression())`（新增运行依赖 `compression`）；对可压缩响应（JS/CSS/HTML/JSON 等）超过 1kb 阈值才压，mp3（`audio/mpeg`）等已压缩类型自动跳过。`Dockerfile` 运行阶段注释与 `docs/部署文档.md` §6.4 骨架同步加 compression。
- **TDD**：先在 `server/app.test.js` 新增「gzips static responses when the client accepts gzip」（写入 4096 字节临时 CSS，带 `Accept-Encoding: gzip` 请求，断言 `content-encoding === 'gzip'`）；实现前实测 `content-encoding` 为 undefined 失败，`npm install compression` + `app.use(compression())` 后转绿，`server/app.test.js` 21 条全绿。
- **验证**：全量 `vitest run` 55 文件 / 566 用例全绿，`tsc --noEmit` 0 错。镜像重建为 `d0769af3f7a8`（168 MB，见 §2.4），容器 `td-gzip-1113`（17865:7860）实测：JS 带 gzip → `Content-Encoding: gzip`、`size_download` 105,043 B（不带 gzip 为 307,127 B，约省 66%）；`b_a_1.mp3` 仍 `audio/mpeg` 且无 `Content-Encoding`（正确不压）；非法 JSON 400 JSON、超限 413 JSON、缺失 mp3 404 text/plain、`/sw.js` shell-v3、health 200 均不变；容器已删除。本地 4344 终止旧服务（PID 31364 / 75120 及 npm 包装进程）后用当前源码重启，curl 复验同上全部一致。
- **首屏复测（Playwright + 系统 Chrome，360×780）**：冷加载合计传输 **120,856 B**（§7.AA 未压缩时为 367,617 B，约省 67%）；JS `decodedBodySize` 307,127 B → `encodedBodySize` 105,510 B（gzip），`transferSize` 105,810 B；导航 HTML 772 B 低于阈值不压；SW 预缓存仍 5 条。热加载 3 条子资源全部命中 SW（`transferSize` 0），仅 no-cache 的导航 HTML 重新验证（1,072 B）。墙钟含脚本固定 1500 / 500ms 等 SW 接管的等待，不与 §7.AA 的墙钟直接可比，传输体积才是同口径对比。
- **未验证**：平台反向代理是否叠加自己的 gzip（双重压缩通常无害但需公网实测）；公网 HTTPS 首屏真实耗时；真机与弱网。

### 7.AC 首页「今日悬案」重做为互动案件档案板（2026-11-13，TDD + 生产构建截图验收）

- **问题**：用户反馈首页「今日悬案」是纯文本卡片（待侦破角标 + 报案人 + 案情 + 3 个嫌疑人名字药丸），与下方案件地图 / 冒险 / 小游戏的游戏感不连贯，幼儿看不出能玩什么、没有引导和互动。
- **改动**：新组件 [src/components/DailyCaseBoard.tsx](src/components/DailyCaseBoard.tsx)（157 行）替换旧 `.daily-case-card`：档案夹标签「📁 案件档案 · 代码」+ 横格纸档案板 + 旋转「待侦破 / 已破案」印章；调调（戴当前等级帽与已装备外观）引导气泡按进度换文案（先听报案 → 还差 N 个嫌疑人 → 都查完出发破案 → 已破案明天再来）；报案条带场景 emoji「照片」与「🔊 听报案」朗读按钮；3 张嫌疑人拍立得可点按——揭示特点气泡 + `speakNpc` 朗读 + 「已查 n/3」计数 + 🔍 已查徽标（重复点不重复计数）；「破案三步」路径（👂 听声音 5 题 / 🔍 集线索 N 张 / 🎯 抓真凶 1 个）；底部「🔍 出发破案！」CTA 走原 `startDaily`，已破案时禁用改「✅ 今日已破案 · 明天换新案」。数据层 [src/game/case-stories.ts](src/game/case-stories.ts) 给 9 案各加场景 emoji、27 名嫌疑人各加脸部 emoji（测试保证同案互不相同且不同于场景 emoji）；[src/screens/CaseBrief.tsx](src/screens/CaseBrief.tsx) 报案单嫌疑人头像同步换 emoji。
- **样式**：新文件 [src/styles/daily-case.css](src/styles/daily-case.css)（515 行，`index.css` 在 `cases.css` 与 `play.css` 之间导入），沿用贴纸语言（2px 墨线 + 硬投影 + 纸色变量）与既有动效约定（`prefers-reduced-motion` 回退）；`cases.css` 删旧 `.daily-*` 死样式（354 → 266 行）、`.suspect-face` 改 emoji 尺寸；`base.css` 加主题色滚动条（track 纸色 / thumb 纸深 / hover 琥珀）。`home.css` 564 与 `play.css` 599 本轮未动。
- **TDD**：先红后绿——`src/components/DailyCaseBoard.test.tsx`（7 例：档案板全要素渲染、点嫌疑人揭示特点并朗读、重复点计数一次、引导文案三段推进、听报案朗读、CTA 回调、已破案禁用态）与 `case-stories.test.ts` 新增 emoji 唯一性 1 例；实现前实测 import 解析失败与 `story.emoji` undefined 红灯。
- **验证**：全量 `vitest run` **56 文件 / 574 用例全绿**，`npm run build` 通过（`index-DYR39wvZ.js` 295.14 kB / gzip 106.15 kB，CSS 65.41 kB / gzip 12.94 kB）。Playwright + 系统 Chrome 对 `PORT=4344` 生产服务跑 **58 项断言全过**：360×740 / 375×667 / 390×844 首页与报案单无横滚、旧卡片已移除、点嫌疑人 / 双点去重 / 引导推进 / 听报案 / CTA→报案单→开始侦查进答题页、已破案种子态（印章 / 禁用 CTA / hero 禁用 / 连签药丸）、各视口控制台 0 错误；13 张截图存 [docs/screenshots/2026-11-13/](docs/screenshots/2026-11-13/)（home / home-full / brief ×3 视口 + board-inspected-390 + play-daily-390 + solved-360 / 390）。4344 端口为既往验收遗留的服务进程，实测其静态目录已指向新构建（资源哈希一致）后直接复用，未杀进程。
- **未验证**：真机触感与 `speakNpc` 真机发声（headless 静音跑）、幼儿是否理解「点一点查一查」引导（需真人试玩）、emoji 在低端安卓字体下的渲染差异。

---

### 7.AD 补 `rí`（`r_i_2`，二声）缺失的真实录音（2026-11-13，TDD + 内容核验）

用户问「rí 有没有对应音频文件」→ 纠正为第二声 → 要求补齐。三层核对确认：`rí` = 声母 `r` + 韵母 `i` + 第二声 = 数据 id **`r_i_2`**；数据层存在（`ri` 整体认读生成 1–4 声，`EXCLUDED_TONE_SYLLABLE_IDS` 只剔除 `r_uo_1`/`d_iu_2`，不含它），但磁盘与 `manifest.json` 均无 `r_i_2.mp3`，`recordingTextFor('ri',2)` 返回 undefined（词库种子只带 `ri:4`、单字兜底表无 `ri` 条目），故该音节此前走调型提示音兜底、没有真实录音。

**内容核验（优先于机制选型）**：经检索确认 `rí`（第二声）**没有任何规范汉字**——`rī/rí/rǐ` 三个声调都无通用汉字，只有 `rì` 有「日」。因此 `rí` 与 §7.T 的 `sě` 是同一类：字典区无源字，**不能**用 `AUDIO_CHAR_OVERRIDES` 喂字（浏览器 speechSynthesis 会把「rí」读成英文字母，正是 §7.H 修过的坑），只能把**带调拼音串**喂给 edge-tts。

**实现（TDD 先红后绿）**：
- 机制：把 `ri:2` 加进 `src/data/audio-plan.ts` 的 `AUDIO_PINYIN_RECORDINGS`（原只有 `se:3`）。该集合只作为 edge-tts 的录音源文本（`recordingTextFor` 取 `markTone` 带调拼音串「rí」），绝不进浏览器兜底；`hasRecordingText('ri',2)` 因此为 true。
- 测试：`audio-plan.test.ts` 先加「ri:2 在 `AUDIO_PINYIN_RECORDINGS`、`recordingTextFor('ri',2)==='rí'`、`hasRecordingText` 为 true、`audioTextFor('ri',2)` 仍 undefined」断言并**观察到失败**，再实现转绿（`audio-plan.test.ts` 7/7）。
- 生成：`npm run audio:plan`（`export-audio-plan.ts`）重新导出计划，`r_i_2.mp3`（text=`rí`）进 `scripts/audio-plan.json`；`python scripts/generate_audio.py --only r_i_2.mp3` 精准合成（edge-tts `zh-CN-XiaoxiaoNeural`，需网络）并刷新 `manifest.json`。`r_i_2.mp3` 落地 11,232 字节（≥500），清单 1973 → **1974** 条。
- 守卫：`server/audio-manifest.test.js` 的「每个有录音源的音节都要有对应 mp3」用例随之覆盖 `r_i_2`，转绿（5/5）。

**验证**：`vitest run` 56 文件 / 574 用例全绿；`server/audio-manifest.test.js` + `src/data/audio-plan.test.ts` 12/12；`tsc --noEmit` 0 错；`vite build` 通过。**未验证**：`r_i_2.mp3` 的声调轮廓未做 F0 复核（`scripts/check_tone_contours.py`）——`rí` 是二声，edge-tts 合「rí」的升调轮廓理论正确，但本环境未跑 F0 校验，正式交付前建议补一次与 `r_i_4`（降）的可区分性核对；真实发音也未经人耳复核。

---

### 7.AE 结算页「需要再听一次」错题复习发声（2026-11-13，TDD + 构建）

- **诉求**：用户指结算页红框内的「需要再听一次」错题清单（`Result.tsx` 的 `.review-list`），要求每行加声音播放功能用于复习错题。
- **实现**：`Result.tsx` 在每条错题行左侧加一个「再听」圆角按钮（喇叭 SVG + 「再听」文案，`aria-label="再听 <题面>"`）。点击经唯一音频入口 `src/game/audio.ts` 的 `playSyllable` / `playWord` 重听该题：
  - 对象还原按 `summary.results[i].id` 走两条路：先查 `SYLLABLE_BY_ID`（辨调 / 拼写题的 id 形如 `m_a_2`，即真实音节 id），命中就 `playSyllable(syllable, rate)`；否则查词表 `WORD_BY_ID`（词语题 id 形如 `mama`，即词 id），命中就 `playWord(word, rate)`。二者都以 id 为准，**天然兼容补弱项轮次（MasteryRound）的混合 kind**（同一轮里既有音节题也有词题），无需改 `round.ts` 的 `QuestionResult` 或三个关卡组件。
  - 语速跟 `summary.config.difficulty`：`rulesFor(config.difficulty).speechRate`（轻松 0.9 / 普通 1 / 困难 1.1），与孩子答题时听到的语速一致。
  - 未知 / 旧数据里的 id 两条路都查不到时**静默跳过**，不发声也不报错（复习页不该白屏或抛错）。
  - 按钮先 `unlockAudio()` 再发声，与 `App.tsx` 进入答题页时的解锁约定一致（浏览器自动播放策略下首次交互解锁 AudioContext / speechSynthesis）。
- **TDD**：`Result.test.tsx` 先 mock `../game/audio` 并新增 3 例——① 点「再听 má」→ `playSyllable` 被调 1 次且对象 id `m_a_2`、语速 1（默认普通档）；② 词语题（`mode:2` + `difficulty:'hard'`）点「再听 妈妈」→ `playWord` 被调 1 次、对象 id `mama`、语速 1.1；③ 未知 id `not-a-real-id` 点击不触发任一发声且不崩。三例先红后绿。
- **验证**：`npx vitest run src/screens/Result.test.tsx` 17/17 绿；全量 `vitest run` **56 文件 / 578 用例**全绿；`tsc --noEmit` 0 错；`vite build` 通过（`index-CfcAO42T.js` 295.80 kB / gzip 106.32 kB）。样式 `.review-replay` 加在 `result.css`（432 → 466 行，远低于 600 预警线）。
- **未自动化验证**：真机 / 真浏览器里的实际发声与听感（录音文件 `Audio.play` 与 `speechSynthesis` 合成、iOS Safari 自动播放策略）；本机测试以 mock 音频模块验证「点击 → 正确还原对象 → 正确语速 → 未知 id 不崩」的逻辑链，不含真实音频。360px 下按钮与题面排布未做像素级断言（纯新增一行内按钮，`flex` 布局，理论无横滚，建议真机看一眼）。
- **分层自检**：`Result.tsx`（screen）只调用 `src/game/audio.ts` 的公开函数 `playSyllable` / `playWord` / `unlockAudio` 与 `src/game/difficulty.ts` 的 `rulesFor`，数据查 `src/data/syllables.ts` 的 `SYLLABLE_BY_ID` 与 `src/data/words.ts` 的 `WORDS`，未直接碰 `new Audio` / `speechSynthesis`，无越层、无新增环。

### 7.AF 用户 QA 批次：7 个「没声音 / 音调错」音节补齐与重录（2026-11-13，TDD + F0 复核）

用户 QA 报告 7 个音节，分两类：

- **没声音 5 个**（此前无 mp3，播放走调型提示音而非人声，孩子听感即"没声音"）：`sí`（s_i_2）、`lǎ`（l_a_3）、`kà`（k_a_4）、`tá`（t_a_2）、`cē`（c_e_1）。
- **音调没读对 2 个**（有 mp3 但源字是多音字、被 edge-tts 读歪；F0 脚本实测坐实）：`wǎ`（w_a_3，旧源「佤」多音 wà/wǎ，span +0.22 轨迹太平）、`hā`（h_a_1，旧源「哈」多音，span **−2.56** 明显下降，一声判据 >−2.0 不达标）。

**机制选型（内容正确性优先，§7.T/§7.AD 同口径）**：先用 `pinyin-pro` 扫基础 CJK + 扩展 A 区找"只有一个读音"的候选字（`find-tone-chars.ts` 同法）：

| 音节 | 单音字扫描结果 | 机制 |
| --- | --- | --- |
| sí / kà / tá / cē | 全字典区无单音字 | 加入 `AUDIO_PINYIN_RECORDINGS`（edge-tts 直接合带调拼音串，绝不进浏览器兜底，守 §7.H） |
| lǎ | 藞（基础区，同 §7.O 䂾 路径） | `AUDIO_CHAR_OVERRIDES` `la:3 → 藞` |
| wǎ | 瓦（基础区单音） | `AUDIO_CHAR_OVERRIDES` `wa:3 → 瓦` |
| hā | 紦（基础区单音） | `AUDIO_CHAR_OVERRIDES` `ha:1 → 紦` |

**实现（TDD 先红后绿）**：`audio-plan.ts` 加 4 个拼音源 + 3 个 override（`ri:2` 已在 §7.AD）；`audio-plan.test.ts` 新增 1 条 QA 批次用例先观察到失败再实现转绿（8/8）。override 的参考读音由既有「keeps every planned syllable on its reference reading」用例自动校验（pinyin-pro 能解析藞/瓦/紦，无需手工登记）。

**生成与 F0 复核**：`npm run audio:plan` 重导计划（1978 条）→ `python scripts/generate_audio.py --only "s_i_2.mp3,k_a_4.mp3,t_a_2.mp3,c_e_1.mp3,l_a_3.mp3,w_a_3.mp3,h_a_1.mp3"` 精准合成 7 个并刷新 `manifest.json`（1974 → **1979** 条）。F0 轮廓复核（`check_tone_contours.py` 的 `f0_track`/`contour_features` 方法，聚焦 7 个 base）：

| 文件 | 关键指标 | 判定 |
| --- | --- | --- |
| h_a_1（新「紦」） | span **−0.12**（旧 −2.56） | ✅ 已修平直一声 |
| s_i_2（新「sí」） | span +3.20 | ✅ 上扬二声 |
| l_a_3（新「藞」） | mean 23.58，la 四声最低 | ✅ 三声最低判据 PASS |
| k_a_4（新「kà」） | span −5.36 | ✅ 下降四声 |
| t_a_2（新「tá」） | span +2.78 | ✅ 上扬二声 |
| c_e_1（新「cē」） | span +0.44、mean 30.01 | ✅ 平直一声（c_e_4 对比 −6.03） |
| w_a_3（新「瓦」） | span +0.22、mean 23.79 | ⚠️ 与旧「佤」轮廓一致（edge-tts 对两字发音相同）；三声最低判据 PASS（同底四声里最低），但三声渲染偏平是 TTS 固有特征，非读错 |

**验证**：`vitest run` 56 文件 / 578 用例全绿（含 `audio-manifest.test.js` 5/5「每个有录音源的音节都要有对应 mp3」守卫覆盖新增 5 个）；`tsc --noEmit` 0 错；`vite build` 通过。**未验证**：7 个 mp3 的真实听感（尤其 w_a_3 三声低 V 形是否够明显、c_e_1 与 c_e_4 听感区分度），F0 数值已核但建议交付前人工听一遍；edge-tts 合成依赖网络。

### 7.AG 「我的」Tab 新增「音频检查」页（2026-11-13，TDD + 生产构建浏览器验收）

用户要求：在「我的」Tab 加一个按钮，进入新页面按分类显示全部音频文件，可逐个点击播放，用于检查是否学会。

**分层实现（守 §1 分层规则）**：
- 纯逻辑层 `src/game/audio-catalog.ts`（100 行，叶子模块，只 import `data/syllables` + `data/words`）：`buildAudioCatalog(files)` 把 manifest 文件名映射回 `SYLLABLE_BY_ID` / 词表，按「零声母 → 拼音表声母顺序 → 词语 → 其他」分组，组内按 base+声调排序；每项带 `text`（带调拼音 / 词）+ `sub`（声调名 / 词拼音）；匹配不到数据层的文件落 `other` 组（页面里禁用不可播）。
- 清单读取走唯一入口 `src/game/audio.ts` 新增的 `loadManifestFiles()`（复用既有 `getManifest` 缓存，失败返回空数组，页面降级为"清单为空"）。播放仍只走 `playSyllable` / `playWord`，页面不碰 `new Audio`。
- UI `src/screens/AudioReview.tsx`（91 行）+ 新样式 `src/styles/audio-review.css`（108 行，`index.css` 追加导入）；`App.tsx` 加 `audio-review` 屏幕，`Home.tsx`「我的」Tab 在 `GearPanel` 前加 `mode-card` 入口（复用今日 Tab 的小游戏卡样式类，`onAudioReview` 回调可选、不传则不渲染——与现有 `onAdventure`/`onMinigame` 惯例一致）。

**测试（TDD 先红后绿）**：`audio-catalog.test.ts` 7 例（分组/声母顺序/组内排序/带调文本/词组/other 组/空清单/真实 manifest 全映射）+ `audio.test.ts` 补 `loadManifestFiles` 3 例（成功/失败降级/缓存命中只 fetch 一次）+ `AudioReview.test.tsx` 6 例（分组渲染、点放只走对应播放路径、空清单提示、返回、播放态切换、other 禁用）。测试全绿。

**浏览器验收**（生产构建 + 系统 Chrome，`PORT=4345`）：360×780 与 390×844 下从首页「我的」Tab 进「音频检查」，1979 条全部渲染、点「妈妈」出 `is-playing` 高亮、**两宽度均无横向滚动**；截图存 [docs/screenshots/2026-11-13/audio-review-w360.png](docs/screenshots/2026-11-13/audio-review-w360.png) 等 2 张。

**验证**：`vitest run` 58 文件 / 594 用例全绿；`tsc --noEmit` 0 错；`vite build` 通过；HTTP 冒烟 `manifest.json` / 新增 mp3 均 200。**未自动化验证**：真实听感（1979 条逐个听完不现实，抽查了 §7.AF 的 7 条 + 妈妈/零声母样本）、iOS 自动播放策略；`other` 组在当前真实 manifest 下为空（7.AG 测试用例已覆盖非空场景的禁用渲染）。

### 7.AH 互动档案板覆盖全部案件 + 案件地图场景贴纸（2026-11-14，TDD + 生产构建浏览器验收）

用户要求：「所有案件都处理了」——首页今日悬案的互动档案板不能只服务每日一案，全部 9 案（主线 1–6 + 专项 A–C）开局前的报案单也要是同一块可玩档案板。

**实现（复用而非复制）**：
- `DailyCaseBoard.tsx`（157 → 169 行）加三个可选 props：`ctaLabel`（默认「🔍 出发破案！」）、`stampLabel`（默认「待侦破」）、`detail`（默认 false，展开 `story.brief` 与 `story.opening` 两段详情）。三步路径 `ol/li` 改 `div[role=group][aria-label=破案三步]` + `div.case-board-step`，样式选择器全是 class 与 nth-child，视觉不变；改动机是 `CaseBrief` 既有测试要求页面只有一个 `role=list`（嫌疑人 ul）。
- `CaseBrief.tsx`（68 → 52 行）重写：页头（返回 + 案件名 + 题数 + 调调）+ `DailyCaseBoard`（`daily={{ id, def, story }}`、`solved=false`、`questionCount=config.count`、`ctaLabel="开始侦查"`、`stampLabel` 每日「今日悬案」/普通「报案单」、`detail`）+ 「返回地图 / 返回首页」软按钮。旧纯文本报案单 markup 全删；`cases.css` 随之删约 110 行死样式（`.brief-card/.brief-stamp/.brief-line/.suspect-row/...`，266 → 175 行），只留页外壳 `.brief-screen/.brief-heading/.brief-actions/.brief-mascot`。
- `CaseMap.tsx`（80 → 87 行）：解锁卡片渲染 `storyFor(item.id).emoji` 场景贴纸（`span.case-card-emoji[aria-hidden]`，不进无障碍名字），未解锁保留 `CaseSilhouette`。`cases.css` 加贴纸样式：右列预留 48px（`is-open` padding-right）、26px emoji 旋转 6°、`case-foot` 窄屏 `flex-wrap`；z-index 选择器改 `:not(.case-silhouette):not(.case-card-emoji)`。
- `daily-case.css`（515 → 534 行）加 `.case-board-brief/.case-board-note` 详情块样式。

**验收中发现并修掉的两个真实缺陷**：① emoji 字形实际包围盒约 1.4em（30px 字号实测 45px 宽）加旋转后压到标题文字——预留列从 40px 加到 48px、字号降 26px，并加「贴纸与卡片文字零重叠」几何断言；② `stamp-in` 开场 `scale(2.2)` 在 360px 瞬时把印章甩出视口右缘造成 9px 横滚——峰值改 `scale(1.6)`（360px 全时段 `scrollWidth === clientWidth`）。

**测试（TDD 先红后绿）**：新建 `CaseMap.test.tsx` 3 例（解锁贴纸/未解锁剪影与禁用、onStart 回传定义、贴纸不进无障碍名字）；`CaseBrief.test.tsx` +3 例（互动档案板点嫌疑人出特点+朗读+计数、听报案朗读 line+brief、每日印章与单一 list）；`DailyCaseBoard.test.tsx` +2 例（自定义印章/CTA/detail 与 group 语义、默认行为不变）。先观察到 6 例失败再实现转绿；全量 59 文件 / 602 用例。

**浏览器验收**（生产构建 `PORT=4344` + 系统 Chrome headless）：54 项断言全过——390 全解锁地图 9 贴纸 0 剪影、case1/case6/专项 C 报案单（印章/档案夹/详情/题数 10 与 8/点按计数/引导推进/听报案）、每日印章「今日悬案」→「开始侦查」→ 答题页、360 与 375 窄屏无横滚、1024 桌面、锁定态 1 贴纸 8 剪影且 case2 禁用、贴纸与文字零重叠（390/360/375/1024）、各上下文控制台 0 错误。7 张截图存 [docs/screenshots/2026-11-14/](docs/screenshots/2026-11-14/)（map-all-unlocked-390、map-locked-390、brief-case1-390、brief-case4-360、brief-case2-375、brief-case1-1024、play-from-case-brief-390）。

**提交纪律**：进场时工作区叠着 §7.AC/AD/AF/AG 四个已验收未提交批次，且与本案共享 `Home.tsx`/`index.css`/`DailyCaseBoard.tsx`/文档，无法按批拆分暂存；先把共享文件回退到旧批次状态、实测 58 文件 / 594 用例全绿 + 构建通过后以 `83b8108` 补提交四批次（多批次合并有先例 `3555b07`），再恢复本案改动单独提交 §7.AH。

**未自动化验证**：真机朗读听感、iOS 自动播放策略、真实儿童试玩；emoji 字形宽度依赖系统 emoji 字体（本机 Chrome/Segoe UI Emoji 实测，其它平台字形略异但 48px 预留列有余量）。

### 7.AI Docker 镜像重建到当前源码 + 容器验收（2026-11-16，部署准备）

**背景**：镜像 `d0769af3f7a8` 建于 2026-11-13（gzip 批次），其后落地的 §7.AE–AH 前端（结算页「再听」、今日悬案与全部 9 案互动档案板、案件地图场景贴纸、「音频检查」页、rí 与 QA 音节补录）都不在镜像里；上传魔搭前镜像必须与仓库一致。本轮为纯部署批次，**不改任何源码**。

**重建**：Podman WSL 机器未运行，先 `podman machine start`；`podman build -t tone-detective:latest .` 产出 `8de6ebca32ce`（168 MB，分层与 §7.Y 记录一致：base ≈138 MB + dist 25.3 MB + 生产依赖 4.37 MB）。同 commit `f64e431` 的全量基线 59 文件 / 602 用例全绿、`npm run build` 通过（上一任务实测），容器内构建产物哈希与本地 dist 一致。

**HTTP 冒烟**（容器 `tone-accept`，4345:7860）：`/api/health` 200 `{"ok":true,"npc":"fallback","report":"fallback"}`；index 引用 `index-rwAlKirw.js` / `index-C2BIUKOg.css`；`/audio/m_a_1.mp3` 200 `audio/mpeg`；缺失 mp3 与缺失 assets 均 404；`/case/1` SPA 回退 200 HTML；`/api/missing` 404 JSON；`/sw.js` 含 `shell-v3`；JS 带 `Accept-Encoding: gzip` 返回 `Content-Encoding: gzip` 且 `Cache-Control: public, max-age=3600`，mp3 无压缩头；`manifest.json` 1979 条；响应头无 `X-Frame-Options`、有 nosniff 与 Referrer-Policy。

**浏览器验收**（系统 Chrome headless 390×844，全程同一 context 以保持 SW 注册）：23 项断言全过——首页互动档案板在镜像中渲染、地图 9 贴纸 0 剪影且与文字零重叠、案件 1 报案单档案板（3 嫌疑人、印章「报案单」、点按计数 1/3）→「开始侦查」→ 答题页无横滚、「我的」→「音频检查」页分组 ≥20 / 行 >1500 且点按出播放态、SW 接管页面且 `shell-v3` 预缓存含外壳、**`podman stop` 停容器后同上下文 reload** 首页与案件 1 报案单仍从 SW 缓存渲染（过滤网络噪声后无应用层错误）、`podman start` 恢复后首页正常。4 张截图存 [docs/screenshots/2026-11-16/](docs/screenshots/2026-11-16/)（container-map-390、container-brief-390、container-audio-review-390、container-offline-brief-390）。

**收尾**：验收容器 `tone-accept` 已 stop + rm；旧镜像 `d0769af3f7a8` 无 tag 悬空保留未删；本机 4344 的 `npm start` 服务不受影响。

**工作区外部改动（2026-11-17 进场发现，已由外部批次结案）**：`public/audio/m_u_2.mp3` 与 `public/audio/w_o_4.mp3` 曾于 2026-11-16 下午被替换（11232 → 6192 / 6336 字节），本会话当时未确认来源、未暂存未回退；随后外部会话以 §7.AJ（`28b8e03`）/ §7.AK（`3c01756`）两笔提交结案：根因均为「数据层自根提交即正确、磁盘 mp3 为 11-05 旧 edge-tts 产物听感读歪」，`generate_audio.py --only` force 重合成，manifest 仍 1979 条。本会话 §7.AL 独立 F0 复核确认两条新录音声调判据 PASS（m_u_2 span +3.59 升、w_o_4 span −4.13 降），并发现**新旧版 F0 轮廓完全一致**（同字同音色 force 重合成不改音高轨迹，与 §10.43 一致），听感改善仍只到人耳验收为止；镜像在 §7.AL 重建后才含新录音。

**未验证**：公网 HTTPS 与魔搭冷启动（168 MB 镜像 / 25 MB 静态首屏）、平台反向代理是否叠压缩、真机断网与 iOS/微信 SW 行为——本轮离线等价于「源站断开」，不等价于公网链路验收；真实儿童试玩仍待用户侧。

---

### 7.AJ 重录 `mú`（`m_u_2`）录音：磁盘旧文件读歪，force 重合成（2026-11-16，无代码改动）

用户报「`mú`（mu 第二声）对应的音频文件读音不对，应该是毪」。逐层核对后确认：**数据层从根提交起就已是对的，问题只在磁盘上的旧文件**。

**根因**：`single-char-fallbacks.ts` 的 `mu` 行是 `'.毪..'`（第二声 → 「毪」），`recordingTextFor('mu',2)` 一直返回「毪」，`scripts/audio-plan.json` 里 `m_u_2.mp3` 的 text 也确实是「毪」（pinyin-pro 复核「毪」U+6BEA 单音读 `mú`）。但磁盘上的 `m_u_2.mp3` 是 **2026-11-05 批量生成的旧文件**（mtime 11-05、11232 B），听感读得不干净（F0 二声轮廓 span +3.59 虽合格，但 mean 24.02 离三声 22.87 太近，正是「读不准」的听感来源）。后续批次只重录过 §7.AF 的 7 个文件，`m_u_2` 一直没被 `--only` 覆盖到。

**处理（纯重录，不改任何代码/数据/测试）**：
- `python scripts/generate_audio.py --only m_u_2.mp3`（force 重合成，edge-tts `zh-CN-XiaoxiaoNeural`，需网络）→ 新文件 6192 B（旧 11232 B），`manifest.json` 条数不变仍 **1979**（`generate_audio.py` 只刷清单不增删条目）。
- 对照实验：edge-tts 合拼音串 `"mú"` 与合「毪」产物字节与 F0 **逐位相同**（edge-tts 内部把生僻字「毪」归一化成 mú 音素），说明当前"汉字源 + 兜底字"机制是对的、**不必**改走 §7.AD 的 `AUDIO_PINYIN_RECORDINGS` 拼音串机制——那套是为"无汉字"音节准备的，`mu:2` 一直有「毪」这个字源。
- F0 复核（`f0-mu.py`，`check_tone_contours.py` 同法）：新 `m_u_2` span +3.59（> 二声判据 +1.5），同底三声 mean 最低，轮廓 PASS。

**验证**：`server/audio-manifest.test.js` 5/5（清单与磁盘一致、每个有源音节都有 mp3）；全量 `vitest run` 59 文件 / 602 用例全绿；`npm run build` 通过。纯音频产物改动，无源码/测试/文档行为变化，**测试数与文件数不变**。

**未验证 / 风险**：edge-tts 对生僻字「毪」的合成质量受限于上游模型，F0 数值合格（span +3.59）但**真实听感未经人耳复核**——若交付后仍觉得 mú 发闷/含糊，根治办法是给 `mu:2` 配一条**真人录音**并加入 `NO_EDGE_TTS`（§7.P 的 nōu 同型，防将来 `--force` 全量重录时被 edge-tts 覆盖删掉），届时需用户提供 wav。

### 7.AK 重录 `wò`（`w_o_4`）录音：旧文件读歪，force 重合成（2026-11-16，无代码改动）

用户报「`wò`（wo 第四声）对应的音频文件读音不对，应该是卧」。与 §7.AJ 的 `mú` **完全同型**：逐层核对后确认**代码/数据层从根提交起就是对的，问题只在磁盘上的旧文件**。

**根因**：`word-seeds-expansion.ts` 的词种子映射让 `CHAR_BY_SYLLABLE` 里 `wo:4 → 卧`（`single-char-fallbacks.ts` 无 `wo` 行，兜底表未覆盖，字源来自词库），`recordingTextFor('wo',4)` 一直返回「卧」，`scripts/audio-plan.json` 里 `w_o_4.mp3` 的 text 也确实是「卧」（pinyin-pro 复核「卧」U+5367 单音读 `wò` 第四声，内容正确）。但磁盘上的 `w_o_4.mp3` 是 **2026-11-05 批量生成的旧文件**（11232 B），旧 edge-tts 合得读歪了，后续批次没 `--only` 覆盖到它。

**处理（纯重录，不改任何代码/数据/测试）**：
- `python scripts/generate_audio.py --only w_o_4.mp3`（force 重合成，edge-tts `zh-CN-XiaoxiaoNeural`，需网络）→ 新文件 6336 B（旧 11232 B），`manifest.json` 条数不变仍 **1979**。
- F0 复核（`check_tone_contours.py` 同法）：新 `w_o_4` span **−4.13**（四声判据 <−2.5 PASS），同底三声 mean 最低（24.86），轮廓合格。
- **顺带发现（未在本批处理，待用户确认）**：同组 `w_o_1`（蜗）F0 span −5.09，一声平直判据（>−2.0）**不达标**、轮廓偏下降，听感可能也发四声；`w_o_2` 无录音。若交付后听 `wō` 也有问题，同法 force 重录 `w_o_1.mp3` 即可（无代码改动），或配真人录音进 `NO_EDGE_TTS`（§7.P 同型）。

**验证**：`server/audio-manifest.test.js` 5/5（清单与磁盘一致、每个有源音节都有 mp3）；全量 `vitest run` 59 文件 / 602 用例全绿；`npm run build` 通过。纯音频产物改动，无源码/测试/文档行为变化，**测试数与文件数不变**。

**未验证 / 风险**：edge-tts 对「卧」的合成质量受上游模型限制，F0 数值合格（span −4.13）但**真实听感未经人耳复核**；`w_o_1` 的 F0 异常仅数值发现、未重录也未听。

### 7.AL 镜像重建含 AJ/AK 新录音 + 独立 F0 复核（2026-11-18，部署准备）

**背景**：§7.AJ/AK（外部会话，提交 `28b8e03` / `3c01756`）替换了 `m_u_2` / `w_o_4` 的磁盘录音但未重建镜像；`8de6ebca32ce`（§7.AI）仍含这两条 11-05 旧文件，「上传前不必再重建」的结论失效。本轮重建镜像并独立复核新录音轮廓，纯部署 + 复核批次，**不改源码与音频**。

**独立 F0 复核**（`check_tone_contours.py` 同法：autocorrelation F0 + 去首尾 25% + 斜率 span；旧版取 `5b26f4d` 的 blob）：新 `m_u_2` span +3.59 / rise +3.25（二声升判据 PASS，同 base 三声 mean 22.87 最低、四声 −3.51 降，相对形状正确）；新 `w_o_4` span −4.13 / rise −3.42（四声降判据 PASS）。**新旧版 F0 轮廓逐项完全一致**（start / end / mean / span / voiced 全同）：同字同音色 force 重合成不改音高轨迹，与 §10.43「合成参数修不了轮廓」互证；两次重录实际改变的是编码与字节数（11232 → 6192 / 6336），「听感读歪→重录改善」的主张与 §7.AJ/AK 一样只到人耳验收为止，数值层看不出差异。`w_o_1` 一声异常（span −5.09）的证据与待用户确认登记已在 §7.AK / §10.43（语速 ±20% 实测无效、轮廓类只能真人重录），本轮不重复调查、不改音频。

**重建与冒烟**：`podman build -t tone-detective:latest .` 产出 `2bbdd1eba846`（168 MB）；容器 `tone-accept2`（4345:7860）实测——health 200 fallback、index 哈希不变（`index-rwAlKirw.js` / `index-C2BIUKOg.css`，前端本批零改动）、**`m_u_2.mp3` / `w_o_4.mp3` 传输字节数 6192 / 6336 与磁盘一致**、manifest 1979 条、`/sw.js` shell-v3、JS gzip、缺失 mp3 404；验收后容器已删除。当前 HEAD `3c01756` 复跑全量 `vitest run` **59 文件 / 602 用例全绿**。

**未验证**：公网 HTTPS / 魔搭冷启动 / 真机听感（同 §7.AI）；本批未重跑浏览器断言——前端哈希与 §7.AI 验收时完全一致，23 项断言结论沿用。

### 7.AM 2026-11-19 复听判定落库 + 双源候选合成 F0 筛选 + 对比复听页（无生产改动）

**判定落库**：用户 2026-11-19 在复听页（`docs/audio-review.html`）导出判定，**取代 2026-11-06 的 32/27 版**：59 条可疑中 **20 需重录 / 37 判定保留 / 2 待判定**。

- 需重录 20 条：已重写进 [scripts/audio-retake.txt](scripts/audio-retake.txt)——d_i_1、g_a_1、g_u_1、g_uai_1、h_a_1、h_eng_1、l_e_1、q_ie_4、w_a_1、w_ai_1、w_o_1、w_u_1、zero_a_1、zero_ai_1、zero_ang_1、zero_ao_1、zero_e_1、zero_en_1、zero_o_1、zero_ou_1。
- 判定保留 37 条（不再复听，**不进** retake.txt，`--only` 会收集文件里所有 .mp3 名）：ch_ou_4、f_an_2、f_eng_2、h_ou_2、h_ui_2、k_ui_2、l_an_2、l_an_3、l_ang_2、l_ang_3、l_iang_2、l_uan_2、m_an_2、m_ao_4、m_eng_2、m_ian_2、m_o_4、n_an_2、n_ian_2、n_ong_2、q_van_2、t_iao_4、t_uan_2、t_un_2、t_uo_2、w_a_4、w_ai_4、w_an_2、y_an_2、y_ang_2、y_ang_3、y_ou_4、y_uan_2、z_an_2、z_ao_2、z_ao_3、z_e_2。
- 待判定 2 条：zero_ai_4、zero_o_4。F0 证据（本轮实测）：zero_ai_4 与 zero_ai_1 轨迹距离 **0.28**、zero_o_4 与 zero_o_1 距离 **0.312**，均低于 0.35 同读阈值——**疑似被读成一声**；两条自身 span（−5.46 / −5.13）满足四声下降判据，绝对判据分辨不出，必须与一声对比听。注意 zero_ai_1 / zero_o_1 本身在 20 条重录清单里，一声替换后四声的对比对象会变，建议一声处理完再判这两条。证据卡已放进对比复听页。

**双源候选测试（新 QA 工具，不碰生产）**：`scripts/test_audio_candidates.py`（`npm run audio:candidates`）为 20 条各合成两个候选到 `docs/audio-candidates/`（40 条共 336 KB，已入库）：① **拼音源**——带调拼音串（plan 的 `label`，由 `export-audio-plan.ts` 经 `markTone` 生成，已核对 20 条全一致）直接喂 edge-tts 晓晓，与 §7.T 的 sě 同机制；② **小艺候选**——`zh-CN-XiaoyiNeural` 读原字。F0 同法筛选（`check_tone_contours.py` 的 `analyze` + `TONE_RULES`），结果写 `scripts/audio-candidates.json`（UTF-8）；已存在的候选跳过合成，重跑只重分析。**public/audio、manifest、镜像本批全部未动**。

**筛选结果**：拼音源 **3/20 达标**（l_e_1 −2.07→+1.18、q_ie_4 +0.46→−5.81、h_a_1 −0.12→−0.65）；小艺 **11/20 达标**（全是一声：d_i_1、g_a_1、g_u_1、g_uai_1、h_a_1、h_eng_1、w_ai_1、zero_ai_1、zero_ang_1、zero_e_1、zero_o_1）；**7 条双法不达标**（w_a_1、w_o_1、w_u_1、zero_a_1、zero_ao_1、zero_en_1、zero_ou_1，全是零声母/w- 一声），候选听感若也不行只能真人录音（§7.P 的 `NO_EDGE_TTS` 保护）。

**三个关键发现**：

1. 拼音源能修「多音字读错调」类：q_ie_4 现版把「切」读成 qiē（span +0.46 不降），拼音串 "qiè" 强制正确声调（−5.81）；l_e_1 同型。其余条目拼音候选轨迹与现版逐项一致——edge-tts 把拼音串归一成同一读音，**轮廓类缺陷拼音源修不了**。
2. 小艺音色能改一声轮廓（11/20 达标），但四声仍不达标（q_ie_4 −0.48），与 §10.43 旧结论「小艺一/二/三声更标准、四声下降变弱」一致；接收它会在全库引入第二套音色，需用户整体听感确认。
3. **F0 达标 ≠ 听感达标**：h_a_1 现版 span −0.12 满足一声判据，仍被用户判重录——验收以人耳为准，F0 只是粗筛。因此本批**不自动接收任何候选**。

**对比复听页**：`scripts/build_candidate_review.py`（`npm run audio:candidates:review`）生成 [docs/audio-candidates.html](docs/audio-candidates.html)：逐条三版连听（现用→拼音→小艺，截尾部静音）、span/mean 与 F0 达标 chip、与现用轨迹距离（<0.35 标「≈同读，替换无改善」）、四选一判定（用拼音候选 / 用小艺候选 / 真人重录 / 保留现用，localStorage `tone-detective-audio-candidates-v1`）与导出；待判定 2 条的同底证据卡含同读 chip。headless Chrome 14 项断言全过（20+2 卡、判定计数、导出文本、筛选、真实播放 d_i_1.mp3、重置、控制台 0 错），截图 [docs/screenshots/2026-11-19/candidates-review.png](docs/screenshots/2026-11-19/candidates-review.png)。

**下一步（用户侧）**：打开对比复听页逐条判定 20 条并导出交回；待判定 2 条与一声对比听后判定。判定后的接收路径：拼音候选 → `AUDIO_PINYIN_RECORDINGS` 登记（TDD，§7.T 同机制）+ `audio:plan` + `--only` force 重录；小艺候选 → 需新增「按文件指定音色」机制（当前不存在）并确认整体音色；真人 → 文件名不变替换 + `NO_EDGE_TTS`。7 条双法不达标优先安排真人。

**未验证**：候选听感（待用户复听）、小艺全库音色一致性、真人录音；两个 Python QA 脚本不在 vitest/tsc 覆盖内（§2.6 约定），本轮以实际运行 + 浏览器断言验证。本批复跑全量 `vitest run` **59 文件 / 602 用例全绿**、`npm run build` 通过（未改 src/server，基线不变）。

---

### 7.AN 首次发布到魔搭创空间（2026-11-29，Docker SDK 实部署）

**结果**：创空间 `shoucuohulu/tone-detective`（Docker SDK，免费 `platform/2v-cpu-8g-mem`，`app_port` 7860，可见性 `public`）构建成功、容器 `Running`。

- 访问页：https://www.modelscope.cn/studios/shoucuohulu/tone-detective
- 直连域名：https://shoucuohulu-tone-detective.ms.show（浏览器访问会被平台转回空间页）

**创建方式**（无网页点击，走 OpenAPI）：`GET /openapi/v1/users/me` 取 owner → `POST /openapi/v1/studios`（`sdk_type: docker`、`visibility: private`、`hardware: platform/2v-cpu-8g-mem`、`display_name: 声调侦探`）。**实测免费硬件只有 `platform/2v-cpu-8g-mem`**，部署文档写的 `2v-cpu-16g-mem` 在本账号不可用。

**推送流程**（`main` → 远端 `master`，魔搭默认分支是 `master`）：

1. `git remote add modelscope https://oauth2:<token>@modelscope.cn/studios/<owner>/<repo>.git`（token 只在 URL 里，push 后立刻 `git remote remove modelscope`，已复查 `.git/config` 无残留）
2. `git fetch modelscope master` → 远端只有 `README.md` + `.gitattributes`（平台生成，LFS 规则只覆盖模型/压缩包类，**不含 mp3**）
3. `git merge modelscope/master --allow-unrelated-histories` → `README.md` add/add 冲突，`git checkout --ours README.md` 保留本地说明，`05b4435` 完成合并
4. `git push modelscope main:master` 成功（`daea151..05b4435`，2284 文件 / 约 36 MB，未用 LFS）
5. `POST /openapi/v1/studios/<owner>/<repo>/deploy` 触发构建，`logs/build` 轮询到 `run step successfully`（约 1 分钟，构建机在阿里云香港）

**线上验收（curl，必须带桌面浏览器 UA）**：默认 `curl` UA 会被阿里云网关拦成 `403`（响应体提示「不支持通过 SDK Token 直接访问」），带 Chrome UA 后全部正常：

| 路径 | 结果 |
| --- | --- |
| `/api/health` | 200 `{"ok":true,"npc":"fallback","report":"fallback"}` |
| `/` | 200 `text/html` 772 B |
| `/audio/manifest.json` | 200 42228 B |
| `/sw.js` | 200 5449 B |
| `/audio/word_mama.mp3` | 200 `audio/mpeg` 11232 B |
| `/audio/nope.mp3`、`/assets/nope.js` | 404 `text/plain`（§7.X 行为保持） |
| `/parent` | 200 HTML（SPA 回退） |
| `assets/index-rwAlKirw.js`（带 `Accept-Encoding: gzip`） | 200 `Content-Encoding: gzip`，无 `X-Frame-Options` |

镜像内 `dist` 资产哈希与本地 `npm run build` 产物一致（`index-rwAlKirw.js` / `index-C2BIUKOg.css`），说明平台构建用的就是当前源码。运行日志：`声调侦探已启动：http://0.0.0.0:7860`、`AI 陪练：未配置，使用本地提示`。

**未验证 / 平台侧遗留**：

- **浏览器端到端：已由用户确认真实可用（2026-11-29）**。自动化侧仍无证据——headless Playwright 打开 `ms.show` 会被重定向到 `modelscope.cn/studios/...?mode=full`，未登录 headless 下 `body.innerText` 为空（只有 401 `users/login/info` 报错），无法在里面点进答题页；后续回归仍需人工或带登录态。
- **凭据轮换（2026-11-29）**：首个魔搭访问令牌在配置完 GitHub 密文后失效（`/users/me` 返回 401），换新令牌后已把本地 `3738d6b`、`9b8aa96` 两个文档提交同步到远端 `master`；GitHub PAT 由用户主动删除，创空间 `GITHUB_TOKEN` 密文仍是旧值（需替换或删除后重新部署）。
- Service Worker 在公网 HTTPS 下是否激活、断网重载是否可用未测。
- 真机 4G 首屏耗时、平台反向代理与自带 gzip 是否双重压缩未测。
- 未配置 `MODELSCOPE_API_KEY`，NPC 仍是 fallback（`report` 已于 2026-11-29 二次部署后转 `configured`，见下）。
- 创空间简介与 Tags 已于 2026-11-30 通过 `PATCH /settings` 写入（`description` 一句话介绍 + `tags: 教育/游戏/语音/儿童/React`）；**封面仍是平台默认图**——`cover_image` 只接受公网可访问的 HTTP(S) 直链，用仓库 `resolve/master/...` 地址会被 400 拒绝（`cover image URL must point to a public HTTP(S) address`），需在创空间设置页本地上传 [docs/screenshots/2026-11-30/studio-cover.png](docs/screenshots/2026-11-30/studio-cover.png)（820×400，本地生产构建 zoom 0.78 截图）。

**二次部署：配置 GitHub 报错链路（2026-11-29）**：用户提供 fine-grained PAT（`taoistwar/ngy-pinyi-game`，Issues: Read and write，到期 2026-12-10），经 OpenAPI 写入创空间 —— 密文 `GITHUB_TOKEN`（`POST /secrets`，列表只回 key、值不可读回）、明文 `GITHUB_REPO=taoistwar/ngy-pinyi-game`（`POST /variables`）→ `POST /deploy` 重新构建，约 2 分钟后 `/api/health` 从 `report:"fallback"` 变为 `"configured"`。**真实链路已实测**：`POST /api/report`（合法 payload，`m_a_2` / má / 二声）返回 **201** + `{"issue":{"number":2,"url":"https://github.com/taoistwar/ngy-pinyi-game/issues/2"}}`，issue 标题 `[声音报错] má（m_a_2） · 二声`，验证后已 PATCH 为 `closed` 留档。`GITHUB_ISSUE_LABELS` 未配置，代码默认不打标签，不会因仓库缺标签而 422。注意：`Invoke-WebRequest` 在非交互 PowerShell 下必须加 `-UseBasicParsing`，否则报「朗读和提示功能不可用」且请求未发出。

**三次部署：NPC 接真实模型（2026-11-30）**：用户轮换 GitHub PAT 后，用新令牌重新配置并实测通过。

- **覆盖已存在 key 的正确姿势**：`POST /secrets` 对同名 key 返回 `409 DuplicateEntity`，必须 `DELETE /secrets`（body `{"key":"GITHUB_TOKEN"}`）后再 `POST`；`variables` 同理。
- 写入：密文 `GITHUB_TOKEN`（新 PAT）、`MODELSCOPE_API_KEY`（ms- 令牌）；明文 `GITHUB_REPO=taoistwar/ngy-pinyi-game`、`LLM_MODEL=Qwen/Qwen3.8-Flash-Next`、`AI_TIMEOUT_MS=8000`。
- **模型可用性实测**（`POST https://api-inference.modelscope.cn/v1/chat/completions`）：`Qwen/Qwen2.5-7B-Instruct`、`Qwen/Qwen3-8B` 都返回 400 `has no provider supported`（旧默认模型已下线）；`GET /v1/models` 当前 38 个可选，实测 `Qwen/Qwen3.8-Flash-Next` 3.4s 最优、`Qwen/Qwen3.5-122B-A10B` 10.5s、`Qwen/Qwen3.5-35B-A3B` 17.5s（后两者都超过 8s 超时），`deepseek-ai/DeepSeek-V4.1-Flash` 直接 400。
- **线上实测**：部署后 `/api/health` → `npc:configured` / `report:configured`；`/api/npc`（`m_a_2` / tone / hintLevel 1）200 / 7045ms → `{"emotion":"point","line":"跟着小火箭往上飞，声音要扬起来。","hintLevel":1,"highlight":"tone_curve"}`；换题（`l_i_4` / initial / hintLevel 2）200 / 7959ms → 提示合规（未泄题、未超 45 字）。`/api/report` 用新 PAT 返回 **201**，issue #3 建出后已关闭。
- **延迟结论**：7–8 秒是当前模型的实际体验边界，贴 `AI_TIMEOUT_MS=8000`；再慢会 abort 并回退本地提示（`src/game/npc.ts` 有本地分层兜底，不会白等）。要更快只能换更小模型或接受流式，属后续优化。

**本地基线**（发布前复跑）：`vitest run` 59 文件 / 602 用例全绿；`tsc --noEmit` + `vite build` 通过（94 模块，`index-rwAlKirw.js` 298.50 kB / gzip 107.70 kB，`phaser.esm` 1.69 MB / gzip 381.69 kB，CSS 66.35 kB / gzip 13.24 kB）。本批未改 `src/`、`server/`、录音与清单。

### 7.AO 音频真人录音迁移批次（2026-11-30，在途）+ biē 复听定版

**批次状态（已提交并上线，未逐条听感验收）**：`public/audio` 有 **1213 条 mp3 已替换**，与两份清单精确对齐——`migrate-log.json` 1209 条（`status` 全为 `OK`，来源目录全部 `github-hugolpz/audio`，取自汇总仓 `zispace/hanyu-pinyin-audio`）+ `plan.json` 47 条 TTS 重录计划，交集 43、并集正好 1213。该迁移批次**未改** `public/audio/manifest.json`（文件名集合不变，条数仍 1979）；随后 dián 补录使其变为 **1980**（见下）。**整批未逐条听感验收；2026-11-30 已 `npm run build` 通过、已按内容拆分提交并部署上线。**

**本批唯一定版：biē（`b_ie_1.mp3`）**

- 现用版本即迁移批次装入的 `github-hugolpz`（MD5 与候选 `cand_bie1_hugolpz.mp3` 完全一致，`migrate-log` 也记为 `dir: github-hugolpz/audio`）。客观指标：0.89 s / 有效语音 **230 ms** / 前后静音 280·340 ms / 音高跨距 **+1.78 半音**（一声不该带扬）——短且拖尾。
- 用户复听 11 个公开源（digmandarin、gitcode、davinfifield、hugolpz、shikangkai 男女声、lost-theory、mandarintemple、studycli、yabla、yoyochinese）后选定 **yoyochinese**：有效语音 420 ms、前后静音 30 / 100 ms、跨距 +0.74（平）。
- 入库方式：按现网 40 条抽样峰值中位 −1.8 dBFS 做 −1.4 dB 归一，24 kHz / 单声道 / 48 kbps 与其它生产文件一致（该来源原始峰值 −0.4 dBFS，比全库偏热 20 dB 区间的高端）。
- 入库后实测：0.586 s、峰值 −1.7 dBFS、前 30 ms / 后 100 ms 静音、跨距 +0.74，与 `public/audio` 全库 MD5 比对无重复内容。
- `b_ie_2.mp3`（bié）经同一批复听**判定保留现用**（hugolpz，跨距 +4.56 上扬，二声方向正确）。
- 验收：`vitest run` 59 文件 / 602 用例全绿（WSL `node v24.22.1` + 仓库内 `node_modules/vitest`）。文件名未变故 `manifest.json` 与 `server/audio-manifest.test.js` 均不受影响。

**补齐缺失录音：dián（`d_ian_2.mp3`）——已推翻，见 §7.AP**

- 当时的判断：`dián` 是拼音表里的合法组合但没有汉字，`characterFor('dian', 2)` 与 `recordingTextFor` 都给不出文本，既不在 `plan.json` 也没有 mp3，答题只落到调型提示音，于是去汇总仓找了录音。
- 调研结果（留着备查）：`zispace/hanyu-pinyin-audio` 里 `dian2` 有 **10 条**（digmandarin / davinfifield / hugolpz / shikangkai 男女声 / lost-theory / mandarintemple / studycli / yabla / yoyochinese，gitcode 无此条）；其中 `github-hugolpz/audio/dian2` 与现用 diān/diǎn/diàn **逐字节同源**（MD5 相等），曾据此写入 `d_ian_2.mp3` 并把清单加到 1980。
- **作废原因**：用户随即指出这类音节本来就不该出现在题目里（§7.AP）。`d_ian_2.mp3` 已删除，名单与清单改为 1321 / 1972。

**复听基建（临时目录 `.qa-words/`，未跟踪、不入库）**：`fetch-bie.mjs`（11 源 × bie1/bie2 候选下载并转 24 kHz mp3）、`analyze-bie.py`（时长 / 有效语音 / 前后静音 / 峰值 / F0 跨距）、`norm-bie.py`（峰值归一至 −3 dBFS 的对比副本，避免响度偏袒）、`build-bie-review.py` → `bie-review.html`（双击可听、可「选它」、可复制结论）。22 条候选与这些脚本**不提交**。上述文件在 2026-11-30 18:23 被清空（目录仍在、文件全无），随后按 dián 的需要重写为 `find-syllable.py`：`python find-syllable.py dian2` 会缓存仓库文件树（`hpa-tree.json`）、按文件名收集全部来源、转 24 kHz mp3 并打印时长 / 有效语音 / 前后静音 / F0 均值与跨距。

**遗留**：整批 1213 条仍需**听感抽查**（本批只处理了 bie 的 1 条与 dián）。`b_ie_4`（biè）在 `SYLLABLES` 里合法但无录音、也不在 `plan.json`，走既有兜底字 / 语音合成路径，不在本批范围。

**上线记录（2026-11-30）**：`5e5c8b6`（1212 条替换）+ `3293738`（b_ie_1）+ `5ac5db5`（文档）共 3 个提交，本地复跑 `vitest run` **59 文件 / 602 用例全绿**（含 `server/audio-manifest.test.js` 的清单与磁盘一致性校验）、`npm run build` 通过（资产哈希未变，`index-rwAlKirw.js` 298.50 kB / gzip 107.70 kB，说明只有音频变化）；`git push main:master`（`c446e79..5ac5db5`）+ `POST /deploy` 重建，约 2 分钟后 `/api/health` → `npc:configured` / `report:configured`。**线上抽查字节数与磁盘逐条一致**：`b_ie_1.mp3` 4124、`zh_uo_1.mp3` 7227、`zh_uo_2.mp3` 7803、`m_a_2.mp3` 7223，`/audio/manifest.json` 200（42228 B，条数仍 1979），首页 200。`public/audio` 体积从 21.2 MB 降到 **17.4 MB**（真人录音普遍比 TTS 短），镜像随之变小。

### 7.AP 剔除「字典里没有任何汉字」的 285 个声调组合（2026-11-30，1606 → 1321）

**触发**：用户指出 dián 没有对应音频、zē 出现在案件地图里却「播放声音时什么也没有」——这类音节本来就不该出现在题目中，要求同类组合一律不进题库。

**为什么会出现**：题库按「有效音节 × 4 声」机械生成（402 × 4 = 1608，再减 2），其中大量组合在现代标准汉语里根本不存在（`dian` 的二声、`ze` 的一声…）。它们既没有规范汉字也没有常用词，`characterFor` 给不出字 → `recordingTextFor` 返回 undefined → 既不进录音计划也没有 mp3 → 播放时落到调型提示音（§7.H 规定不读拼音串），孩子听到的就是"没有声音"。

**判定方法（这次不靠手感）**：扫描 CJK 基本区 U+4E00–U+9FA5 每个字，用 `pinyin-pro` 的 `multiple` 取**全部**读音（不是首读音，否则「着 zháo」「切 qiē」「舍 shě」会被误判成不存在），按 base+tone 建集合后反查题库：

- **285 条**组合在整个基本区找不到任何汉字 → 剔除，名单在 `src/data/nonexistent-tone-syllables.ts`；
- **117 条**组合确实有汉字、但 `characterFor` 查不到（数据缺映射，如 qiē=切、zháo=着、shě=捨、nàn=难）→ 保留，但它们目前既无录音也无兜底字，同样会落到提示音，属下一个要补的洞。

**规则边界**：判定口径是「字典里有没有**任何**汉字」，不是「有没有常用字」。像 `nōu` 的 𱞆、`lǎi` 的 䂾 这类生僻字仍算"有字"（至少能合成发音）；要做更严的常用字门槛，得先引入字频表，本轮没做。

**改动清单**：

- `src/data/nonexistent-tone-syllables.ts`（新增，57 行）：285 条 id 的 `ReadonlySet`，含来源、重新扫描时机说明。
- `src/data/syllables.ts`：`SYLLABLES` 追加 `.filter(id => !NONEXISTENT_TONE_SYLLABLE_IDS.has(id))`；`BASES` 仍 402（脚本核对：没有基本音节被掏空）。
- 删除 8 条孤儿录音（这些 id 已不在题库，留着会让 `audio-catalog` 出现 "unknown"）：`d_ian_2`、`t_a_2`、`n_ou_1`、`k_a_4`、`r_i_2`、`c_e_1`、`s_e_3`、`s_i_2`；`manifest.json` 1979 → **1972**。**`r_i_2`（§7.AD）、`s_e_3`（§7.T）、`n_ou_1`（§7.P）是此前专门补的录音**，按新规则一并撤掉；要恢复可从 `5df37c1` 之前的提交取回。
- 测试：`syllables.test.ts` 覆盖数 1606 → 1321、整体认读 64 → 59，新增「剔除无汉字组合」用例（点名 dián/zē/bán/fǒ/rī/rí/rǐ/sě/nōu 已不在，反向锁定 qiē/zháo/shě/nàn/lǎ/pǎi/hǎ/biè/lǎi/rì 必须保留）；`adaptive.test.ts` 的声调选项断言由「恒等于 [1,2,3,4]」改为「升序、含目标声调、同 base」（`ri` 只剩 rì，`diu` 只剩 diū）；`audio-playback.test.ts` 两处改用合成音节对象（"既无录音又无汉字"的音节已不存在，兜底分支仍要守住）；`App.test.tsx`/`Home.test.tsx` 的覆盖数字改 1321。
- 文档：`AGENTS.md` §6、`README.md`、`docs/游戏需求文档.md`、`docs/部署文档.md`、`docs/创作手记.md` 的数字与规则同步。

**验证**：`vitest run` 59 文件 / **603** 用例全绿（新增 1 例）；`tsc --noEmit` 0 错；脚本核对 285 条中没有一个基本音节被掏空（402 个 base 全留），16 个整体认读 base 剩 59 条带调音节。**未验证**：真机/浏览器实听；线上需重新部署才生效（当前部署仍是 1606 条那版）。

**后续（同日完成）：115 条按 §7.AO 流程补真录音**（`lǎ` l_a_3、`lǎi` l_ai_3 本来就有录音，未动）——这些组合其实有汉字，只是我们的字符表没收录（qiē 切、zháo 着、shě 舍、nàn 难、lǎ 拉、pǎi 排、hǎ 哈、biè 别…），所以之前同样"有题无声"。

- **取源**：优先 `github-hugolpz`（与全库 1209 条音节录音同一人声），缺失或声调不符时依次换 yabla → mandarintemple → yoyochinese → davinfifield → studycli → shikangkai-f/m → losttheory → gitcode → digmandarin。转码参数与全库一致（24 kHz / 单声道 / 48 kbps，不加增益）。
- **核验**：每条算 F0 轮廓，按 `scripts/check_tone_contours.py` 的口径判（一声 span > −2.0、二声 > +1.5、四声 < −2.5、三声取同 base 各声调均值最低）。第一轮 79 条通过、38 条待判（三声比较误按韵母取同组，已修）；修好后 38 条全部有来源可换。
- **额外复核**：4 条三声的 hugolpz 版轮廓陡降（−12～−9 半音，比既有生产文件最陡的 −5.7 还陡），改用其它库的平三声：`zh_uai_3`(yabla)、`zh_ui_3`(mandarintemple)、`s_ai_3`(mandarintemple)、`s_uan_3`(mandarintemple)。**代价是这 4 条不再是 hugolpz 那个人声**，属"声调正确优先于音色统一"的取舍。另外 `lǎ`/`lǎi` 的既有录音（hugolpz，−9.3 / −10.7）同样偏陡，但那是迁移批次已在用的文件，本轮没动，留待人耳判定。
- **结果**：115 条全部入库（111 条 hugolpz + 4 条换源），`public/audio` 1972 → **2087** 条（770 词 + 1317 音节），全库 MD5 无重复内容。
- **遗留**：`m_eng_1`（mēng 擝）有效语音仅 240 ms，偏短但可用；4 个 `AUDIO_SKIP` 音节（`děi`/`juě`/`lī`/`nǐng`）仍无录音、走语音合成；这 117 条依然没有 `characterFor` 映射，播放完全依赖 manifest 命中，录音缺失时会掉回调型提示音。**未做**：人耳听感验收（只做了 F0 客观筛选）。

**上线记录（2026-12-01）**：`cb0c372`（题库 1606 → 1321）+ `ceac040`（补 115 条、删 8 条孤录音）+ `ec88952`（文档）推送 `master`（`5df37c1..ec88952`）并 `POST /deploy` 重建，约 2 分钟后容器就绪。发布前本地复跑：`vitest run` **59 文件 / 603 用例全绿**、`npm run build` 通过（资产哈希变为 `index-DSvNKN0P.js`，说明题库改动确实进了 bundle）。线上核对：

| 检查 | 结果 |
| --- | --- |
| `/api/health` | `{"ok":true,"npc":"configured","report":"configured"}` |
| `/audio/manifest.json` | **2087 条**，与本地清单逐条比对 `missing=0` |
| 已删 8 条抽查 | `r_i_2` / `s_e_3` / `n_ou_1` / `d_ian_2` 全部 **404**，本地也不存在 |
| 现存录音字节数 | `b_ie_1` 4124 / `zh_uo_1` 7227 / `m_a_2` 7223 / `l_i_4` 7511，与磁盘一致 |
| 首页与资产 | `/` 200；线上 `index-DSvNKN0P.js` 与本地构建同名且 200 |

**仍未做**：115 条补录音的人耳听感验收（只过了 F0 客观筛选）；真机浏览器实听。

---

## 8. 需求文档 vs 当前实现（重要）

需求文档里的验收标准**并非全部完成**。下一次接手不要默认"文档写了就等于做了"。

| 需求 | 当前实现 | 状态 |
| --- | --- | --- |
| 案件 1–6 + 专项 A/B/C 的案件地图与解锁 | 首页 3 列案件卡片；主线 1–6 + 专项 A/B/C，前一案 ≥1 星解锁下一案，专项按案件 2/4/6 解锁；解锁卡片贴场景贴纸、未解锁卡片显示侦探剪影（§7.AH）；开局报案单为互动档案板（§7.AH） | 已完成 |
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
| 真实录音音频 | 2087 条录音覆盖全部 770 个词与 1317 / 1321 个音节（音节取自公开真人录音库，词语 edge-tts）；剩下 4 个 `AUDIO_SKIP` 音节走浏览器语音合成，287 个「没有汉字能读」的组合已从题库剔除（§7.AP） | 已完成（真机听感未验收） |
| LLM 动态提示 | 2026-11-30 线上已接真实模型（`Qwen/Qwen3.8-Flash-Next`，`/api/npc` 实测 200，单次 7–8 秒），配置见 §7.AN | 已联调（延迟偏高，超 `AI_TIMEOUT_MS=8000` 会回退本地提示） |
| 案件地图、星级、徽章、每日侦查（MVP 列表） | 案件地图、星级、徽章（9 枚案件专属徽章 + 5 枚成就）、每日均有；未解锁案件显示剪影 | 已完成 |
| 每日侦查要有游戏性 | 已升级为「今日悬案」：首页互动案件档案板（听报案 / 点嫌疑人 / 三步引导，§7.AC）+ 报案单 + 3 名嫌疑人 + 5 题辨调 + 线索卡 + 指认凶手 + 结案文案，9 个故事按日期轮换；不写案件星级 | 已完成（新增玩法） |
| 新增小游戏模式（游戏性加强第四项） | 「声调打地鼠」正式玩法：5 洞 3 牌、听一声敲同调、8 只一局、420ms 命中定格 + 倒计时条、收工评级；题库走 `adaptive`（吃范围筛选与错题加权），节奏按三档，成绩经 `App.finishMinigame` 写积分/徽章/attempts/sessions/mastery，不计每日打卡、不写案件星级 | 已完成（2026-11-10，见 §7.K）；专属徽章与按档位加牌未做 |
| 答题页声音报错（2026-11-10 新增） | 三关题干行右侧「报错」按钮；载荷含题目 + 音频来源 + 页面/构建信息，`POST /api/report` → GitHub Issue（标题、参数表、复现步骤、原始 JSON）；未配置 token 返回 503 且按钮显示「报错失败」 | 已完成（真实 token 未联调）；答对后仍可重听 |
| 个人错项「调调的挑战」（补弱项 10 题轮） | 练习 Tab 卡片（active 错项 ≥5 才显示，卡面「N 处待加强 · 10 题」）；混合 10 题逐题委托三关渲染，页头按外层进度显示 `第 N / 10 题`、仅末题按钮为「查看侦查结果」，整轮合并结算写入 `sessions` / `mastery`；家长报告含答题速度分布 | 已完成（2026-11-10，缺陷修复见 §7.N） | 
| 单文件不超过 700 行（AGENTS.md） | 已完成拆分；2026-11-12 复核最大仍为 `src/styles/play.css` 599 行（贴 600 预警线，下次改前先拆）、`src/styles/home.css` 564 行，其后 `daily-case.css` 515 行、`Home.tsx` 459 行、`Adventure.tsx` 442 行、`play-game.css` 440 行、`result.css` 432 行、`scenery.ts` 414 行；冒险页样式已拆成 `adventure.css` 335 + `adventure-gate.css` 293（合并版曾 623 行） | 达标 |

案件地图已补齐剪影与案件专属徽章，离线缓存已接入并完成停服重载验证，真实录音已生成并在浏览器中实际播放，比赛版的对齐重点转为：真实模型联调、魔搭实际上传、真机试听。词库已扩到 770 个常用词并做到 396 / 402 个基本音节各有至少 2 个词，剩余 6 个音节（`o / ei / eng / chua / nou / shei`）没有两个常用词，需在 README/参赛说明中如实说明。积分已接入，但评星仍按首答正确率而非积分；其余未对齐项还有"拖拽卡片"交互方式。不要声称"完全按需求文档完成"。

---

## 9. 下一步建议（按优先级）

### 游戏性加强第二批（四项都已落地：前三项成品见 §7.I，第四项原型见 §7.J、正式化见 §7.K）

- **第四项已解除阻塞（2026-11-10）**：用户回复「确认」，打地鼠已按 TDD 正式化（真实题库 / 三档节奏 / 成绩入库 / 假数据层与原型标签全删），详见 §7.K。当时问的 5 个打磨问题用户只回了「确认」未逐条回答，故取默认值：保留普通档 2600ms 与 3 张牌、补 420ms 命中定格（问题③）、补倒计时条（问题④）、保留收工评级与再来一局（问题⑤）。**仍待真人试玩回答的**：① 2600ms（困难档 1800ms）对 5–8 岁是太赶还是太松；② 3 张同音节异调牌够不够干扰，要不要加到 4 张或混不同音节；⑤ 收工评级够不够爽。这三条只能靠儿童试玩校准，不要再自行拍值。
- 另外两个候选小游戏（听音配对翻牌、限时声调接力）**没有做**；打地鼠这一版已被确认并正式化，要不要继续铺新小游戏由用户决定。
- 已完成的三块仍有可见收尾项：词语辨调（`WordRound`）没有对应案件，因此拿不到线索点——若要让三个模式都吃到线索系统，得先决定"词关挂哪个案件"，属产品决策，不是纯技术活。
- 视觉层的缺口已于 2026-11-12 全部补齐：**报案单、线索卡、装备卡、打地鼠棋盘已用 Playwright + 系统 Chrome 在生产构建上完成 350/360/375/390px 截图级验收**（§7.V），并顺手修掉两处样式缺陷（360px 报案单标题折行、答对后 `+N 分` 飘字出屏且造成 4–7px 横滚）；**补弱项 10 题轮与家长报告速度分布也已在 360/390px 完成截图级验收**（§7.W），并修掉补弱项每题重播开场横幅的缺陷。冒险页见 §7.U。像素级复核已无点名遗留屏；剩余是真人试玩、真机与字体差异。
- **冒险页下一步只等真人试玩**：确认 5–8 岁孩子喜欢黄昏夜空风格、能认出音叉门、触屏虚拟按键手感；不要再自行往画面里堆装饰（§7.U 已把装饰密度调过一轮）。
- **首页案件档案板已重做并完成截图验收（2026-11-13，§7.AC；2026-11-14 推广到全部案件，§7.AH）**：360/375/390 无横滚，点嫌疑人 / 听报案 / 三步引导 / 已破案态均实测通过；全部 9 案开局报案单与地图场景贴纸另过 54 项断言（含贴纸零重叠几何检查）。下一步只等真人试玩——确认幼儿看得懂「点一点查一查」与三步路径、真机朗读可用；不要再自行加装饰或改引导文案结构。
- Step 11 的**功能级**浏览器验收已于 2026-11-10 完成：补弱项 10 题整轮（页头 `1 / 10 → 10 / 10`、末题按钮、整轮落库、家长报告速度分布）与 360px 无横滚均在生产构建上实测通过（见 §7.N）；**截图级像素验收已于 2026-11-12 补齐（§7.W）**，这两个流程无需再重复跑。

### P0 用户侧，不能替用户做

- 若要启用答题页「报错」：在目标 GitHub 仓库建一个能写 Issues 的 token，配置 `GITHUB_TOKEN` 与 `GITHUB_REPO`（`GITHUB_ISSUE_LABELS` 里的标签必须先在仓库存在），并实际点一次「报错」确认 issue 建出来。本机没有真实 token，**这条链路只对着 mock 跑过**。
- 在小红书发布公开参赛帖（游戏创意、核心玩法、AI 工具、预期呈现）。
- 在比赛官网提交帖子链接与作品信息。
- 早期生成的参赛帖文案、100 字作品简介**只存在于历史对话，仓库里没有对应文件**；需要原文时向用户索取，或检索历史会话，不要凭空重写。
- 复听那 59 条已完成两轮：2026-11-06 判定（32/27）已被 **2026-11-19 判定取代：20 需重录 / 37 保留 / 2 待判定**（§7.AM），重录清单仍是 [scripts/audio-retake.txt](scripts/audio-retake.txt)（20 条版）。20 条已做完双源候选合成 + F0 筛选（拼音源 3 达标 / 小艺音色 11 达标 / 7 条双法不达标），**接下来要用户在对比复听页 [docs/audio-candidates.html](docs/audio-candidates.html) 逐条判定并导出交回**（`npm run audio:candidates:review` 生成，双击或静态服务打开）；待判定 2 条（zero_ai_4 / zero_o_4）与各自一声疑似同读（距离 0.28 / 0.312），建议一声替换后再判。判定后的接收路径见 §7.AM（拼音候选 → `AUDIO_PINYIN_RECORDINGS`；小艺候选 → 需新增按文件音色机制并确认整体音色；真人 → `NO_EDGE_TTS`）。7 条双法不达标（w_a_1、w_o_1、w_u_1、zero_a_1、zero_ao_1、zero_en_1、zero_ou_1）优先安排真人录音。同字同音色 `--only` force 已确认修不了轮廓（§7.AL），不要为此重跑合成。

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
3. **创空间已于 2026-11-29 上线（§7.AN）**：`shoucuohulu/tone-detective`（Docker SDK / 免费 `platform/2v-cpu-8g-mem` / 7860）构建成功、容器 `Running`、已转 public，HTTP 冒烟全绿。**剩余验收项**：匿名浏览器/手机能否直接点进答题（headless 打开平台页为空白，未能确认）、公网 HTTPS 下 Service Worker 激活与真实断网重载、真机 4G 首屏耗时与平台代理是否双重压缩；另外创空间简介/封面/Tags 仍是默认值，需手动补。**镜像侧已就绪**：2026-11-18 用当前源码（含 §7.AE–AK：互动档案板、地图贴纸、结算再听、音频检查页、m_u_2 / w_o_4 新录音）重建 `tone-detective:latest`（`2bbdd1eba846`，168 MB，`dist` 25.3 MB，仍在部署文档建议的音频 ≤30 MB 内），容器冒烟确认新录音字节数与磁盘一致（见 §2.4 / §7.AL；浏览器 23 项断言见 §7.AI），上传前不必再重建。**本地首屏基线已测**（§7.AA / §7.AB）：启用 gzip 后冷加载合计传输 ≈118 KB（未压缩时 ≈359 KB）、热加载子资源全命中 SW（0 B）。剩下的都是平台侧：上传后在公网 HTTPS 下确认 Service Worker 已激活、做一次真实断网重载、记录公网首次加载耗时与压缩行为（168 MB 镜像的冷启动与 25 MB 静态资源首屏值得实测一次；服务端已自带 gzip，若平台反向代理再叠一层压缩需确认无双重压缩问题）。
4. 录音已生成（2026-11-05）：`npm run audio:plan && npm run audio:gen` 产出 1970 条，覆盖 770 个词与 1200 个可读单音节；声调轮廓脚本自动复核后仍有 59 个文件标记可疑（58 项检查）。**这 59 条的 2026-11-19 复听判定：20 需重录 / 37 保留 / 2 待判定（§7.AM，取代 11-06 的 32/27 版）**，重录清单 [scripts/audio-retake.txt](scripts/audio-retake.txt)。双源候选合成 + F0 筛选已完成（拼音源 3 / 小艺 11 / 7 双法不达标），待用户在对比复听页 `docs/audio-candidates.html` 判定；同字同音色 force、换语速修不了轮廓（第 10 节第 43、49 条，§7.AL），拼音源只修读错调类、小艺只修部分一声且引入第二套音色。改词库或选字后仍需重新生成（`server/audio-manifest.test.js` 会拦截清单与磁盘不一致）。复听入口：`npm run audio:review` 后打开 `docs/audio-review.html`（用法 §2.6）；候选对比入口 `npm run audio:candidates:review`。
5. 案件地图已完成（2026-11-05）：`cases.ts` + `CaseMap` + `Progress.caseStars`，按 `final` / `initial` 组池，前一案 ≥1 星解锁下一案，专项按案件 2/4/6 解锁；案件剪影与案件专属徽章也已完成。

拆分工作（原 P1 第 1 项）已于 2026-11-05 完成：`Play.tsx` 拆为 `screens/play/` 下三个关卡与共享组件，`styles.css` 拆为 `styles/` 下六个模块；只移动代码，未改行为，构建与浏览器回归均通过。

### P2 打磨

- 答题页（2026-11-08 外观 / 2026-11-09 玩法）：外观层已有网格背景、开场横幅、关卡节点轨道、★ 得分币、监听舱律动；机制层已把单音节辨调从四选一换成「调型涂鸦」。**下一步优先做真人试玩**：5–8 岁孩子能不能在普通档不看参考曲线的情况下画出走向，是本玩法的成败关键。若试玩受挫，按顺序考虑：① 普通档也显示淡参考曲线；② 判定前给一次"再听一遍"的缓冲；③ 退回到"四选一 + 画板二选一"的混合模式。词语辨调和听音拼写仍是点选，若要继续改机制，可参考同一思路（词关改成"给每个字画调型"）。

- 词库覆盖已完成：770 个词，396 / 402 个基本音节各至少 2 个词；剩余 6 个例外音节不再继续硬凑。后续如需增加，优先补充生活主题和常用字，而不是继续堆生僻词。
- 难度档位已完成语速、曲线、10 秒窗口、重听限制、掌握后升档提示与困难档易混声母干扰项。
- NPC 语音已完成：`speakNpc` + `NpcBubble`，与题目音频互斥；剩余为真机听感验收。
- 连击反馈、侦探等级/帽子、案件地图已完成；剩余打磨项见下。
- 积分制已完成（2026-11-05）：每题 10/5/0 分、结算页本局得分、首页累计积分。需求文档写的是"计分仅用于星级"，当前星级仍只按首答正确率，若要把评星改为按积分（会降低案件解锁难度），需先与用户确认。
- 案件专属徽章与未解锁剪影已于 2026-11-05 完成：9 枚案件徽章、旧存档回填、锁定卡片剪影；后续只需按视觉反馈微调剪影位置与透明度。
- 案件地图当前是 3 列网格而非横向滑动卡片；若要改回横向滑动，需先调整 AGENTS.md 的 360px 验收条款。
- 人工复听已完成两轮（2026-11-06 / 2026-11-19）：最新判定 20 需重录 / 37 保留 / 2 待判定（§7.AM），重录清单在 [scripts/audio-retake.txt](scripts/audio-retake.txt)。剩下的不是工具活：用户在对比复听页对 20 条候选逐条判定（拼音 / 小艺 / 真人 / 保留），7 条双法不达标安排真人录音，见 §9 P0。
- §7.C 的验收明细已分两份归档：[docs/验收记录-2026-11-05.md](docs/验收记录-2026-11-05.md)（11-05 及更早）与 [docs/验收记录-2026-11-06.md](docs/验收记录-2026-11-06.md)（11-06 复听工具与 `--only` 那两轮），本文件只留结论与未验证项，归档后为 665 行。以后再有整日的验收明细，按同样方式归档，不要把它堆回本文件。
- 离线缓存已完成基础版（2026-11-05）：生产构建预缓存外壳与静态资源，断网可进入已缓存案件；2026-11-06 在容器构建里补验了"停服重载 + 深链 + 答题 + 录音缓存命中/未命中回退"（见 §7.A）；剩余打磨为真机断网验收、iOS/微信兼容、SW 更新替换流程与录音文件的离线预取策略。
- 静态扩展名 404 硬化**已完成（2026-11-12，§7.X）**：SPA 回退对 `/assets/*`、`/audio/*.mp3` 等带扩展名的缺失文件返回 404，`CACHE_NAME` 升到 `shell-v3`；按 TDD 先在 `server/app.test.js` 补失败用例。§10.45 记录的毒缓存路径自此关闭。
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
36. **修改 SW 缓存策略必须提升 `CACHE_NAME`**：当前是 `tone-detective-shell-v3`（2026-11-12 因 SPA 404 硬化从 v2 提升），激活时只清理同前缀的旧缓存；不提升版本会让已安装的浏览器继续用旧策略。`sw.js` 由服务端以 `Cache-Control: no-cache` 返回（`server/app.js`），不要改回静态长缓存。录音文件只有联网播放过才进缓存，离线预取全部音频会显著增大缓存体积，需单独立项。
37. **SW 测试方式**：`src/game/offline-sw.test.ts` 通过 `?raw` 读取 `public/sw.js`，在测试沙箱里注入假的 `self` / `caches` / `fetch` / `Response` 后执行，不启动真实浏览器；改动 `public/sw.js` 后要同步看这些用例，真机断网仍需人工验收。
39. **改词库或选字后必须重跑录音流水线**：`npm run audio:plan`（`scripts/export-audio-plan.ts`）从 `words.ts` + `audio-plan.ts` 重新导出 `scripts/audio-plan.json`，`npm run audio:gen`（`scripts/generate_audio.py`）只补磁盘上缺失/小于 500 字节的文件，并重写 `public/audio/manifest.json` 为磁盘非空 mp3 的排序列表；不要手改清单，也不要让清单与磁盘不一致（`server/audio-manifest.test.js` 会失败）。扩词后若引入新的多音字选字，先让 `audio-plan` 测试失败再加 `AUDIO_CHAR_OVERRIDES`；`dei:3 / jue:3 / li:1 / ning:3` 在 `AUDIO_SKIP` 里，永远不会有录音，前端会退回 `speechSynthesis`。边跑边生成时，`src/data` 相关清单测试会看到 0 字节临时文件而失败，等生成结束再判定。
40. **edge-tts 产出的每条录音都是约 1.87 秒的定长文件**（语音在 0.25–0.75 秒结束，其余是尾部静音）：不要用文件时长判断长短或语速，语速靠 `playbackRate`；`playFile` 只 `await audio.play()`，不等 `ended`，所以静音不会拖住答题。24 MB 录音不要整体加入 Service Worker 预缓存。
41. **积分与星级是两套口径**：积分（[score.ts](src/game/score.ts)）只用于结算页本局得分和首页累计积分；点过"提示"、答错过或超时后答对都只记 5 分。星级与案件解锁仍按首答正确率（`QuestionResult.correct`），不要把 `points` 接到 `starsFor`，否则 50% 首答正确率可能被提成 2 星，直接降低解锁难度。`Progress.score` 是新增字段，旧存档默认 0，不需要升级 key；`addScore` 只接受正整数。
42. **录音生成器在启动时一次性读取 `scripts/audio-plan.json`**：改完选字覆盖后如果只重跑 `audio:gen`，已存在的文件不会被覆盖，看起来"改了没生效"。只重录指定的几条用 `python scripts/generate_audio.py --only 清单.txt`（`--only` 内部按 `force=True` 覆盖，不需要先删 mp3）；整库改选字后重生成仍走 `audio:plan && audio:gen`。只删部分文件时，清单测试会在生成过程中看到缺失/0 字节而失败，属正常，等生成结束再判定。
43. **声调轮廓问题不能靠换同音字修**：实测同一音节同一声调换任意同音字（如 `āi` 的哀/哎/埃），edge-tts 的 F0 轨迹在两位小数上完全一致，只有文件字节不同；`scripts/check_tone_contours.py` 因此只对换字修复*读错调*有效，对*轮廓可疑*无效。同理不换音色：`zh-CN-XiaoyiNeural` 的一/二/三声更标准，但四声下降明显变弱，会让全库出现两套听感；男声在本 F0 追踪器上不稳定。剩下的可疑文件只能人工复听重录。**2026-11-19 按文件补充（§7.AM）**：① 同字同音色 force 重合成轨迹逐项不变已被 §7.AL 独立复核坐实；② **拼音串源**（带调拼音直接喂 edge-tts，§7.T 机制）能修「多音字读错调」类——q_ie_4 +0.46→−5.81、l_e_1 −2.07→+1.18，但 20 条里其余条目拼音候选轨迹与读字逐项一致，轮廓类修不了；③ **小艺音色**在 20 条重录清单上 11/20 达标且全是一声，四声仍不达标（q_ie_4 −0.48），与本条旧结论一致；④ 7 条零声母/w- 一声（w_a_1、w_o_1、w_u_1、zero_a_1、zero_ao_1、zero_en_1、zero_ou_1）双法都不达标，只能真人。F0 达标 ≠ 听感达标（h_a_1 现版达标仍被判重录），接收以人耳为准。
44. **`check_tone_contours.py` 的判据是绝对阈值，不是打分**：一声 `span > -2.0`、二声 `span > 1.5`、三声均值最低、四声 `span < -2.5`，同字同调复听距离 `< 0.35` 半音；调阈值会让"可疑"数量大幅波动，不要把数量当质量指标。当前 1970 条里标出 58 项 / 59 个文件，全部列为人工复听，不在脚本里自动重录。
45. **缺失的静态资源曾会命中 SPA 回退，被 SW 缓存成毒缓存（2026-11-12 已修，§7.X）**：`server/app.js` 的 `app.get('*')` 以前对所有非 `/api` 路径返回 `index.html`，请求不存在的 `/audio/xxx.mp3` 会得到 `200 text/html`，而 `public/sw.js` 的静态分支只看 `status === 200 && type === 'basic'` 就 `cache.put`，会把 HTML 当作录音永久缓存（2026-11-06 容器验收时实测确认过这条链路）。现在回退只处理无扩展名路径与 `/index.html`，其余带扩展名的缺失文件返回 `404 text/plain`，`CACHE_NAME` 升到 `shell-v3` 清掉旧缓存；`server/app.test.js` 有回归用例。以后新增静态目录仍要保持这个 404 行为，不要为"前端路由好看"放开所有扩展名。
46. **离线深链只能用真实导航验证，不能用 `fetch()`**：`public/sw.js` 的"网络优先回退缓存外壳"只作用于 navigation 请求；`fetch('/parent')` 的 `mode` 不是 `navigate`，会走静态资源分支，服务停掉时返回 `504 text/plain`（`fetch` 抛 `TypeError` 的是 `/api`）。验收离线回退要用浏览器实际导航（或 `navigate_page`），否则会误判成"离线深链坏了"。另外 `reg.controller` 不是标准属性，判断接管用 `navigator.serviceWorker.controller`。
47. **复听页与 QA 脚本没有测试覆盖**：`scripts/check_tone_contours.py` 与 `scripts/build_audio_review.py` 是本地 Python 工具，不在 vitest / `tsc` 范围内，改动只能手动跑一遍验证；`docs/audio-review.html` 是生成产物，**不要手改**，下次 `npm run audio:review` 会覆盖。页面上人工判定的结果只存浏览器 localStorage（`tone-detective-audio-review-v1`），换浏览器或清缓存就没了——要交接必须用页面里的"导出判定清单"，由 AI 把清单写进仓库（2026-11-06 那轮的 32 条需重录已落在 `scripts/audio-retake.txt`，清单纯靠 localStorage 时是拿不回来的）。`scripts/audio-review.json` 一定要带 `groups` 字段（旧版只有 `files` / `byBase`），否则构建脚本会报错退出。`--only-flagged-from`（`audio:review:quick`）只复检上一版标出的组，扩词库或重录之后要跑一次完整 `audio:review` 才能发现新的可疑项。重新生成页面后浏览器可能仍显示旧版（`python -m http.server` 带 `Last-Modified`，实测普通导航拿到的是缓存），验收时要加查询串或强制无缓存重载再判定。
48. **复听页的"保留 / 重录"是切换按钮，再点一次会静默取消判定**：`toneRow` 里 `store[file] = store[file] === kind ? undefined : kind`，所以自动化测试时对着已判定的条目点一次就等于删掉那条判定，页面不弹确认、也无法撤销。2026-11-06 复测时踩过一次，已当场把 `ch_ou_4.mp3`（保留）与 `d_i_1.mp3`（重录）恢复原值并刷新验证。进场时这两条判定已在浏览器里，来源未确认（上一轮记录写"判定已全部清除"，因此更可能是用户已开始试听），不管怎样它们不是测试数据，**后续验收不要再点这两行的按钮**，只读 `localStorage`；要测判定联动请挑仍是"待判定"的行。
49. **重新合成修不了声调轮廓，别再对那 32 条跑 `--only`**：2026-11-06 用户把 59 条可疑录音判成 32 需重录 / 27 保留之后，在临时目录（`AUDIO_DIR` 指向 scratch，不碰 `public/audio`）用同一套 F0 检查复测了 8 条下降型一声（`w_o_1 / zero_o_1 / h_eng_1 / d_i_1 / g_a_1 / w_ai_1 / zero_ai_1 / w_a_1`）：`--rate -20%` 与 `+20%` 的 span 与默认参数同量级甚至更差（`w_o_1`：−5.09 → −5.31 / −5.75），`pitch` 传 `+0Hz` 与默认逐位相同；加上第 43 条的换字、换音色实验，edge-tts 侧没有任何参数能改变轮廓。另一条看似可行的捷径也已否决：只保留 voiced 段的 75% 能让这 19 条在脚本上全过 `flat-tone`，但那 25% 的 RMS 与整段相当（0.83–1.54 倍），是带音的收音，截掉会把鼻韵尾和圆唇韵母切没。结论：轮廓类问题只有真人发音替换、接受现状、或把这些音节退回浏览器语音合成三条路，重跑合成只会拿回同样听感的新文件。
50. **判定清单文件可以直接喂给 `--only`，但里面不能出现别的 `.mp3` 名字**：`generate_audio.py` 的 `resolve_only()` 对输入统一用 `[\w.\-]+\.mp3` 正则扫文件名，不区分注释与列表，所以 `scripts/audio-retake.txt` 只写需重录那 32 条；把"保留"名单混进同一个文件会变成 59 条全被重录。命中 0 条时退出码 1 且不发起合成（实测），部分命中只打印 `skipped, not in plan` 后继续生成命中的那些（用打桩合成验证，未发起真实请求）。
51. **本机 `npm run build` 会失败并留下半残的 `dist`**：IDE 的安全删除 shim 拦下 `emptyDir(dist/audio)`（1970 个文件 > 500 阈值），报 `SAFE_DELETE_BULK_CONFIRM_REQUIRED`；而它**已经先把 `dist/assets` 清空**，所以构建失败后 `npm start` 会 404 掉所有 JS/CSS。本机复现构建请用 `npx vite build --outDir .tmp-dist` + `Copy-Item -Recurse -Force .tmp-dist\* dist\`，再删临时目录（同样可能被批量删除守卫拦住，删不掉就留着并告知用户）。Docker / CI 没有这层 shim，`npm run build` 正常。
52. **`dist` 里残留的旧 chunk 要手工清**：用"构建到临时目录再复制"的方式更新 `dist` 时，上一版的 `index-<hash>.js` / `PlatformerScene-<hash>.js` 不会被清掉（`index.html` 只引用新的），属于无害垃圾，但会让镜像体积变大；`npm run build` 正常时无此问题。
53. **`Adventure.test.tsx` 的 1 秒 `waitFor` 在并行跑全量时会偶发超时**：2026-11-07 抽测中，`npm test`（默认并行）出现过 1 个失败——`hands the level data to the scene so PlatformerScene.init can read spawn` 等「加载闯关画布…」消失超时（动态 `import('phaser')` 在 CPU 争抢下超过 1 秒）；单独跑该文件 5 个用例全绿，`--maxWorkers=1` 串行全量也全绿。属既有测试的时间敏感问题，不是功能回归；要根治需要给这条 `waitFor` 调大 timeout 并单独提交。**2026-11-08 复跑默认并行 39/322 全绿**，说明它是偶发而非必然，别把它当成每次都要串行跑的借口。
54. **今日悬案与案件地图共用故事，但结算口径不同**：`RoundConfig.storyId` 只决定「用哪个故事 + 用哪个出题池 + 显示线索」，`caseId` 才触发 `recordCaseStars` 与案件徽章。给今日悬案传 `caseId` 会让孩子用 5 题解锁案件并跳过前置案件，不要这么改；反过来给案件补 `storyId` 也不会写星级。

55. **答题页样式分三层，import 顺序敏感**：`play.css`（基础布局，599 行，新代码不要再往上加）→ `play-game.css`（场景、开场横幅、HUD、监听舱、底栏）→ `play-cards.css`（声调符卡、词关/拼写关卡牌、卡片动效）。后两个在 `index.css` 里排在 `shared.css` 之后，靠顺序覆盖 `play.css` / `shared.css` 的同名规则（例如 `.tone-card.is-correct` 的配色与动画、`.bubble` 的字号）。把 import 调前会让 `.tone-card.tone-N` 的 `--accent` 盖掉 `.is-wrong` 的红色边框。
56. **`PlayChrome` 的开场横幅是 1500ms 定时器**：进入关卡时 `intro=true`，1.5 秒后从 DOM 移除，`pointer-events: none` 所以不挡点击、也不影响 Testing Library 查找元素；配色动画在 1.08 秒后开始淡出（`banner-out`）。用 fake timers 的用例（10 秒作答窗口那条）会顺带把它推进到期，属预期，不要断言它一直存在。

57. **jsdom 没有 PointerEvent，画板类交互必须补**：`fireEvent.pointerDown` 在 jsdom 里会退化成不带 `clientX/clientY` 的事件，采样点全是 NaN，判定永远失败而且测试会"看起来只差一点"。统一用 `src/test/trace.ts` 的 `installPointerEvent()`（继承 `MouseEvent` 的补丁），不要在每个测试里各写一份。
58. **连续 `pointermove` 会被 React 合批**：真机上 `pointerdown` 后同步连发十几个 `pointermove`，`pointerup` 里读 `points` state 的闭包还停在初始值。`ToneTrace` 用 `trail` ref 攒点、`setPoints` 只负责渲染；新写手势组件时同样处理。
59. **`.tone-card` 没有废弃**：单音节辨调改成了画板，但 `Adventure.tsx` 的开门答题界面仍在用 `.tone-card`（2026-11-11 起配 `.adv-tone-card` / `.adv-gate-overlay`，卡内另有声调符号与调型曲线 SVG）。不要顺手删 `play.css` 里的 `.tone-card` 基础样式。旧的 `.adventure-hud` 类已随视觉重做删除。

60. **`ToneTrace` 必须带 `key={index}`**：画笔轨迹和判定态都活在组件内部，`ToneRound` 换题只改 `index`，不带 key 会复用同一个实例，上一题的线会留在板上（2026-11-09 用户实测反馈）。新增任何"画/拖"类子组件都按这个处理，别用 `useEffect` 监听题目 id 手动清空。
61. **`Adventure.test.tsx` 的画布启动等待已放宽（2026-11-11 关闭抖动）**：Phaser 动态 `import()` 链在 2026-11-11 加了 `scenery.ts` / `palette.ts` 后变长，全量并行时 1s 默认 `waitFor` 反复超时（旧记录写"默认 5s"不准）。现用 `waitForBoot`（`timeout: 3000`）统一替换 4 处等待，**断言一字未改**，当时 55 文件 / 561 用例全绿（当前基线见 §0）。以后再往这条 import 链加模块，先确认 3s 仍够。
62. **全量 `vitest run` 有 6 个"streak/gear"失败是既有 WIP，别误判成回归**：`src/game/gear.ts` / `streak.ts` / `daily.ts` / `progress.ts`（含 `equipped` / `perfectRounds` / `dailyStreak` 字段）是**尚未提交**的进行中功能，其旧测试夹具（`adaptive.test.ts` / `upgrade.test.ts` / 各 Round 测试 / `Adventure` / `Home` / `Parent`）没同步新增字段，导致 `tsc --noEmit` 报 8 处 `TS2739`、`progress.test.ts` 约 14 个与 `Home` / `Result` 的 streak/gear 约 6 个用例红。这些失败**隔离运行同样红、且都不引用音频改动**（2026-11-09 修 `sě`/`zà` 时确认）。本仓库 git 已 `init` 且有大量未提交改动（`git status --short` 全目录 `M`/`??`），接手前先跑一次全量测试把这 6–14 个既有红灯记为基线，只对新功能负责；修 WIP 属另一任务，不要混进音频/标调修复里。

63. **声音报错只走 `src/game/issue.ts`，不要在各页面直接 `fetch('/api/report')`**：载荷必须经白名单裁剪，服务端 `server/report.js` 会再裁一次。三条硬约束：① 只上送题目与音频信息，不接收自由文本/姓名/声音/账号（不要给按钮加输入框）；② `GITHUB_TOKEN` 只在服务端，未配置时如实返回 503、按钮显示「报错失败」，**不要伪造成功**；③ `/api/report` 限流 5 次/分钟，`GITHUB_ISSUE_LABELS` 未在仓库存在的标签会让 GitHub 返回 422 → 502。另外 `lastPlaybackInfo()` 记录的是最近一次播放来源，答题后重听会覆盖它（重听也是真实播放，这正是想报的内容）。
64. **`/api` 请求体错误已统一为 JSON（2026-11-13 修复，§7.Z）**：此前 `express.json()` 的解析失败与超限错误会落到 Express 默认 HTML 错误页；现在 `server/app.js` 末尾的 4 参数错误中间件对 `/api/*` 的 `entity.parse.failed` 返回 `400 {"error":"invalid_json"}`、`entity.too.large`（超过 `8kb`）返回 `413 {"error":"payload_too_large"}`，其余错误继续交给默认处理。回归用例在 `server/app.test.js`「api error handling」（2 条）。非 `/api` 路径的请求体错误仍走默认响应，属预期。
65. **截图验收要等过两段定时动画**：`PlayChrome` 开场横幅 1500ms 后从 DOM 移除（§10.56），结算页宝箱约 2.1s 消失；2026-11-12 首轮截图把两者当成遮挡缺陷。进入关卡至少等 1900ms、结算至少等 2600ms 再拍；两者都不挡交互，只影响截图与几何采样。

66. **`.points-chip` 必须有定位祖先**：ToneRound 的飘字在 `.answer-strip` 内，`.answer-strip` 必须 `position: relative`（2026-11-12 修，写在 `play-game.css`，避免动已 599 行的 `play.css`）；否则它会以视口为定位祖先，出现在屏幕外（y ≈ −17px）并让 `scrollWidth` 多 4–7px。Word / Spell 的飘字在 `.question-panel`（本就 `relative`）内。以后移动飘字位置先确认祖先定位。

67. **补弱项会逐题重挂子关卡，轮次级 UI 不能按「挂载即首题」写**：`MasteryRound` 用 `key={index}` 保证每题状态重置，`PlayChrome` 的开场横幅因此要按 `index === 0` 判断，不能只写 `useState(true)`；否则第 2–10 题各重播一次 1500ms 全屏横幅（2026-11-12 修，§7.W，附带 `Play.tsx` 回归用例）。同类一次性动画/提示在会被重挂的组件里都要按索引或外层状态判断。

68. **客户端依赖不要留在 `dependencies`**：运行镜像执行 `npm ci --omit=dev`，`dependencies` 里有什么就装什么。phaser / react / react-dom 已由 Vite 打进 `dist`，留在运行依赖里会让镜像白装约 146 MB（2026-11-12 首建 310 MB → 移入 `devDependencies` 后 168 MB，见 §7.Y）。新增前端库先确认是否参与服务端运行；只有 express / compression 这类真正运行时依赖才放 `dependencies`，改完用 `npm install --package-lock-only --ignore-scripts` 同步 lockfile。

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
10. 离线缓存：用生产构建（`npm run build && PORT=4344 npm start`）打开一次，DevTools → Application → Service Workers 确认 `sw.js` 已激活、Cache Storage 里有 `tone-detective-shell-v3`；停掉服务后刷新，首页与案件仍可进入并答题。深链要**真的导航**到 `/parent` 去验（`fetch('/parent')` 不是 navigation 请求，会拿到 504，见第 10 节第 46 条）；判断接管看 `navigator.serviceWorker.controller`。
11. 积分：结算页显示"本局得分 N 分 / 累计积分 M"；返回首页后"我的侦查记录"里的累计积分应等于 M。点"让调调提示"后再首答正确，本题应只记 5 分。
12. 录音：DevTools → Network 里播放题目应命中 `audio/{syllableId}.mp3` 或 `audio/word_{id}.mp3`，且控制台不调用 `speechSynthesis`；清单缺失或播放失败的回退由 `src/game/audio-playback.test.ts` 覆盖，真机听感（音量、语速、可疑声调）仍需人工试听。
13. 声音报错：配置 `GITHUB_TOKEN`/`GITHUB_REPO` 后点题干右侧「报错」，DevTools 里看到 `POST /api/report` 201，仓库出现一条带参数表与复现步骤的 issue；清掉 token 后重启服务再点，应显示「报错失败」且 `/api/report` 返回 503。答对后点「播放声音」仍应发声，且不再出现「重听次数已用完」。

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
- **2026-11-11 视觉重做（详见 §7.U）**：新增 `palette.ts`（纯叶子配色/布局，9 条 TDD 用例）与 `scenery.ts`（Phaser 纯绘制层），`PlatformerScene.ts` 只留状态与物理；`adventure.css` / 新 `adventure-gate.css` 按 600 预警线拆分；画布内 `coinText` 改由 React HUD 显示。**判定、计分、关卡数据、存档结构未动**。已在 Chrome 390/360px 生产构建上完成四张截图验收（首屏 / 门前 / 听音答题卡 / 开门后），键盘走到 g1 答对后叠层消失、血量 3、控制台 0 错 0 警、360px 无横滚。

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
- [docs/创作手记.md](docs/创作手记.md)：投稿「魔搭开发者实践」的创作手记正文（按 https://modelscope.cn/posts/437860 模板的 4 项头部 + 6 章结构写好，2026-11-30 落盘）。**发布前仍需补**：演示视频链接（头部空着）、Qoder 段的真实使用感受（现文按仓库历史记录归纳）。
- [docs/screenshots/2026-11-05/](docs/screenshots/2026-11-05/)：断点可视化验收截图（首页 350/375/390、案件地图、徽章墙、三关、结算、家长报告）。
- [docs/screenshots/2026-11-12/](docs/screenshots/2026-11-12/)：两轮截图验收——报案单 / 线索卡 / 装备卡 / 打地鼠棋盘（350/360/375/390px，`report.json`）+ 补弱项 10 题轮 / 家长报告速度分布（360/390px，`report-mastery-parent.json`），均为 Playwright + 系统 Chrome 在生产构建上实拍。
- [docs/audio-review.html](docs/audio-review.html)：59 条可疑录音的人工复听清单页（由 `npm run audio:review` 生成，不要手改）。
- [docs/验收记录-2026-11-05.md](docs/验收记录-2026-11-05.md)：2026-11-05 及更早的验收明细归档，内容只读，不再更新。
- [docs/验收记录-2026-11-06.md](docs/验收记录-2026-11-06.md)：2026-11-06 复听工具与 `--only` 定向重录的验收明细归档，内容只读。
- [scripts/audio-retake.txt](scripts/audio-retake.txt)：2026-11-06 人工判定出的 32 条需重录录音，重录决策的原始依据。
- [.env.example](.env.example)：环境变量模板（注意上面的 `.gitignore` 坑）。
