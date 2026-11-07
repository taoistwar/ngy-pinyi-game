#!/usr/bin/env python3
"""Build docs/audio-review.html: a listen-and-decide checklist for suspicious recordings.

Input is the JSON report from check_tone_contours.py --report. The page plays the
four tones of each flagged base back to back, shows what the script measured, and
records 保留 / 重录 decisions in localStorage so the audit can span several sittings.
"""

from __future__ import annotations

import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
REPORT_PATH = ROOT / "scripts" / "audio-review.json"
DUP_PATH = ROOT / "scripts" / "audio-duplicate-clips.json"
OUTPUT_PATH = ROOT / "docs" / "audio-review.html"
STORAGE_KEY = "tone-detective-audio-review-v1"
# edge-tts 产出的每条录音固定 1.87 秒，语音在 0.25–0.75 秒结束，其余是尾部静音。
SPEECH_END_SECONDS = 0.8

TONE_NAMES = {1: "一声", 2: "二声", 3: "三声", 4: "四声"}

KIND_LABELS = {
    "flat-tone": "一声不平",
    "rising-tone": "二声不上扬",
    "low-tone": "三声不够低",
    "falling-tone": "四声降不足",
    "same-reading": "两调轨迹重合",
    "same-clip": "跨音节同音频",
}

PAGE = """<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>声调录音复听清单 · 声调侦探</title>
<style>
  :root { --ink:#1d2433; --muted:#68717f; --line:#dfe3ea; --bad:#c0392b; --ok:#1e7d4f; }
  * { box-sizing:border-box; }
  body { margin:0; padding:24px 20px 60px; background:#f5f6f8; color:var(--ink);
         font:15px/1.6 "Segoe UI","Microsoft YaHei",sans-serif; }
  h1 { font-size:22px; margin:0 0 8px; }
  h2 { font-size:16px; margin:26px 0 10px; }
  .wrap { max-width:940px; margin:0 auto; }
  .panel { background:#fff; border:1px solid var(--line); border-radius:12px; padding:16px 18px; }
  .stats { display:flex; flex-wrap:wrap; gap:8px 20px; margin:12px 0 4px; }
  .stats div { text-align:center; }
  .stats b { font-size:20px; display:block; }
  .stats span { color:var(--muted); font-size:12px; }
  .bar { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-top:12px; }
  button { font:inherit; padding:6px 12px; border:1px solid var(--line); border-radius:8px;
           background:#fff; cursor:pointer; }
  button:hover:not(:disabled) { background:#eef1f6; }
  button.active { background:var(--ink); color:#fff; border-color:var(--ink); }
  button:disabled { opacity:.5; cursor:default; }
  .card { background:#fff; border:1px solid var(--line); border-radius:12px; padding:14px 16px; margin:12px 0; }
  .card h3 { margin:0; font-size:17px; }
  .card h3 code { font-size:14px; color:var(--muted); }
  .row { display:flex; flex-wrap:wrap; align-items:center; gap:8px; padding:8px 0;
         border-top:1px dashed var(--line); }
  .row.flagged { background:#fff8e6; }
  .tone { font-weight:600; min-width:48px; }
  .char { font-size:19px; min-width:24px; }
  .num { color:var(--muted); font-size:13px; min-width:120px; font-variant-numeric:tabular-nums; }
  .chip { display:inline-block; padding:1px 8px; border-radius:999px; font-size:12px;
          background:#fdecea; color:var(--bad); border:1px solid #f6c9c2; }
  .why { flex-basis:100%; color:var(--muted); font-size:13px; padding-left:56px; }
  .verdict { margin-left:auto; display:flex; gap:6px; }
  .verdict button { padding:3px 10px; font-size:13px; }
  .verdict button.keep.on { background:var(--ok); color:#fff; border-color:var(--ok); }
  .verdict button.retake.on { background:var(--bad); color:#fff; border-color:var(--bad); }
  .hidden { display:none; }
  .note { color:var(--muted); font-size:13px; }
  textarea { width:100%; min-height:140px; font:13px/1.5 Consolas,monospace; margin-top:10px; }
  #playing { position:fixed; right:16px; bottom:16px; background:var(--ink); color:#fff;
             padding:6px 12px; border-radius:999px; font-size:13px; opacity:.88; }
  ol.note, ul.note { margin:6px 0 0; padding-left:22px; }
</style>
</head>
<body>
<div class="wrap">
  <h1>声调录音复听清单</h1>

  <div class="panel">
    <div id="summary"></div>
    <div class="bar">
      <button id="filter-all" class="active">全部</button>
      <button id="filter-open">未判定</button>
      <button id="filter-keep">已保留</button>
      <button id="filter-retake">需重录</button>
      <label class="note"><input type="checkbox" id="tight" checked> 连听时截掉尾部静音</label>
    </div>
    <div class="bar">
      <button id="export">导出判定清单</button>
      <button id="reset">清空本页判定</button>
    </div>
    <textarea id="export-box" class="hidden" readonly></textarea>
    <p class="note">判定只存本浏览器 localStorage（<code>__STORAGE_KEY__</code>）；导出按钮生成可粘贴的文本。复听方法：同组连听两遍，先单独听可疑那条，再和相邻声调对比；听不出差别就判保留，明显怪就判重录。</p>
    <p class="note">打开方式：在项目根目录起一个静态服务（<code>python -m http.server 4399</code>）后访问 <code>http://127.0.0.1:4399/docs/audio-review.html</code>，或直接双击本文件；录音走相对路径 <code>../public/audio/</code>，不要单独拷走这个 HTML。</p>
  </div>

  <h2>逐组清单</h2>
  <div id="cards"></div>

  <h2>判成“重录”之后怎么做</h2>
  <div class="panel note">
    <p>已实测（CURRENT_STATE §7 录音质检、第 10 节第 43 与 49 条）：同一音节同一声调换任何同音字，edge-tts 的音高轨迹完全一致；改语速（<code>-20%</code> / <code>+20%</code>）也修不了下降的一声乐尾（如 <code>w_o_1</code> 的 span −5.09 → −5.31 / −5.75）。所以<span class="chip">轮廓类可疑不能靠重新合成修</span>。可选路径只有三条：</p>
    <ol>
      <li>真人录音替换 <code>public/audio/&lt;file&gt;.mp3</code>，文件名保持不变，然后跑 <code>npm test</code> 让清单一致性测试确认。</li>
      <li>接受现状，在参赛说明里注明这些声调的自然度待优化。</li>
      <li>把这几种音节从 <code>manifest.json</code> 与磁盘移除，改走浏览器语音合成兜底；设备音色不可控，需要先实听对比。</li>
    </ol>
    <p><code>python scripts/generate_audio.py --only 清单文件</code> 只适合“合成器把某个字读错了调”那一类（换字能修的那种）：它强制覆盖列出的文件并刷新清单，不用手工删 mp3。对纯轮廓可疑的那几条跑了也是白跑。整体换音色会引入另一套听感，男声在本 F0 追踪器上不稳定，已确认不换。改了词库或选字仍要 <code>npm run audio:plan &amp;&amp; npm run audio:gen</code>。</p>
    <p>2026-11-06 那一轮的判定已交回仓库：32 条需重录记在 <code>scripts/audio-retake.txt</code>，27 条保留记在 CURRENT_STATE §7。本页清掉判定后可以从头复听。</p>
  </div>
</div>
<div id="playing" class="hidden"></div>
<script>
const DATA = __DATA__;
const TONE_NAMES = __TONE_NAMES__;
const KIND_LABELS = __KIND_LABELS__;
const SPEECH_END = __SPEECH_END__;
const KEY = "__STORAGE_KEY__";

let store = {};
try { store = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { store = {}; }
let filter = "all";
let player = null;

function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }
function flaggedTones() {
  const seen = new Set();
  return DATA.groups
    .flatMap(g => g.tones.filter(t => t.flagged))
    .filter(t => (seen.has(t.file) ? false : (seen.add(t.file), true)));
}

function status(text) {
  const box = document.getElementById("playing");
  box.textContent = text || "";
  box.classList.toggle("hidden", !text);
}

function stopPlayback() {
  if (player) { player.onended = null; player.ontimeupdate = null; player.onerror = null; player.pause(); }
  player = null;
  status("");
}

function playSequence(files, label) {
  stopPlayback();
  const queue = files.slice();
  const audio = new Audio();
  player = audio;
  const step = () => {
    if (player !== audio) return;
    const file = queue.shift();
    if (!file) { stopPlayback(); return; }
    audio.onended = null;
    audio.onerror = null;
    audio.src = "../public/audio/" + file;
    status("播放中：" + file);
    audio.onended = step;
    audio.onerror = () => { status("播放失败：" + file + "（检查文件是否存在）"); queue.length ? step() : stopPlayback(); };
    if (document.getElementById("tight").checked) {
      audio.ontimeupdate = () => { if (audio.currentTime >= SPEECH_END) step(); };
    } else {
      audio.ontimeupdate = null;
    }
    audio.play().catch(() => status("浏览器拦截了自动播放，请再点一次播放按钮"));
  };
  if (label) status(label);
  step();
}

function reasonHtml(tone) {
  return (tone.reasons || []).map(r => {
    const self = String(r.tone);
    const detail = r.kind === "same-reading"
      ? "与" + TONE_NAMES[r.withTone] + "的轨迹距离 " + r.distance + "（阈值 0.35）"
      : r.kind === "same-clip"
        ? "波形相同"
        : "本调 span " + r.spans[self] + " 半音";
    const others = Object.keys(r.spans).map(t => TONE_NAMES[t] + " " + r.spans[t]).join(" / ");
    return '<span class="chip">' + KIND_LABELS[r.kind] + "</span>"
      + '<span class="why">' + r.listen + "<br>" + detail + "；同底实测：" + others + "。</span>";
  }).join("");
}

function toneRow(tone) {
  const row = document.createElement("div");
  row.className = "row" + (tone.flagged ? " flagged" : "");
  const verdict = store[tone.file];
  row.innerHTML = '<span class="tone">' + (TONE_NAMES[tone.tone] || "词语") + '</span>'
    + '<span class="char">' + tone.text + '</span>'
    + "<code>" + tone.label + "</code>"
    + '<span class="num">span ' + tone.span + " · mean " + tone.mean + "</span>"
    + '<button>播放</button>'
    + '<span class="verdict">'
    + '<button class="keep' + (verdict === "keep" ? " on" : "") + '">保留</button>'
    + '<button class="retake' + (verdict === "retake" ? " on" : "") + '">重录</button>'
    + "</span>" + reasonHtml(tone);
  const [play, keep, retake] = row.querySelectorAll("button");
  play.onclick = () => playSequence([tone.file]);
  const mark = (kind, btn) => {
    store[tone.file] = store[tone.file] === kind ? undefined : kind;
    if (!store[tone.file]) delete store[tone.file];
    save();
    keep.classList.toggle("on", store[tone.file] === "keep");
    retake.classList.toggle("on", store[tone.file] === "retake");
    renderSummary();
  };
  keep.onclick = () => mark("keep", keep);
  retake.onclick = () => mark("retake", retake);
  return row;
}

function render() {
  const host = document.getElementById("cards");
  host.textContent = "";
  let shown = 0;
  DATA.groups.forEach(group => {
    const bad = group.tones.filter(t => t.flagged);
    const decided = bad.filter(t => store[t.file]).length;
    if (filter === "open" && decided === bad.length) return;
    if (filter === "keep" && !bad.some(t => store[t.file] === "keep")) return;
    if (filter === "retake" && !bad.some(t => store[t.file] === "retake")) return;
    shown += 1;
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = "<h3>" + group.tones.map(t => t.label).join(" / ")
      + ' <code>' + group.base + "</code> "
      + (group.dup ? '<span class="chip">同音频</span> ' : "")
      + '<span class="note">（可疑 ' + bad.length + " 条，已判定 " + decided + "/" + bad.length + "）</span></h3>";
    const bar = document.createElement("div");
    bar.className = "bar";
    const allBtn = document.createElement("button");
    allBtn.textContent = group.dup ? "对比播放两条" : "连听本组四声";
    allBtn.onclick = () => playSequence(group.tones.map(t => t.file), group.base);
    const badBtn = document.createElement("button");
    badBtn.textContent = "只连听可疑条";
    badBtn.disabled = group.dup || bad.length < 2;
    badBtn.onclick = () => playSequence(bad.map(t => t.file), group.base + " 可疑条");
    const stopBtn = document.createElement("button");
    stopBtn.textContent = "停止";
    stopBtn.onclick = stopPlayback;
    bar.append(allBtn, badBtn, stopBtn);
    card.append(bar);
    group.tones.forEach(t => card.append(toneRow(t)));
    host.append(card);
  });
  if (!shown) card0(host);
  renderSummary();
}

function card0(host) {
  host.innerHTML = '<div class="panel note">当前筛选下没有分组。</div>';
}

function renderSummary() {
  const files = flaggedTones().map(t => t.file);
  const keep = files.filter(f => store[f] === "keep").length;
  const retake = files.filter(f => store[f] === "retake").length;
  const s = DATA.summary;
  const byKind = Object.keys(s.byKind)
    .map(k => KIND_LABELS[k] + " " + s.byKind[k])
    .join("、");
  const median = Object.keys(s.medianSpan)
    .sort((a, b) => a - b)
    .map(t => TONE_NAMES[t] + " " + s.medianSpan[t])
    .join(" / ");
  const scope = s.scope === "only-flagged"
    ? "本次只复检了上一版报告标出的 " + s.analyzedBases + " 组（全库共 " + s.planBases + " 组），中位数不代表全库。"
    : "本次分析了 " + s.analyzedBases + " / " + s.planBases + " 组。";
  const dups = DATA.dups || { pairs: 0 };
  const dupNote = dups.pairs
    ? " 另有 " + dups.pairs + " 组“跨音节同音频”（" + dups.generatedAt + " 检测）排在最前：两条录音是同一段波形，必有一条读错。"
    : " 本页未含“跨音节同音频”检测，先跑 npm run audio:dups 再重建本页。";
  document.getElementById("summary").innerHTML =
    "<div>质检报告 " + DATA.generatedAt + " · " + scope + " "
    + s.checks + " 项可疑检查 · " + files.length + " 个可疑文件 · " + s.flaggedBases + " 组" + dupNote + "</div>"
    + '<div class="stats">'
    + "<div><b>" + (files.length - keep - retake) + "</b><span>待判定</span></div>"
    + "<div><b>" + keep + "</b><span>判定保留</span></div>"
    + "<div><b>" + retake + "</b><span>判定重录</span></div>"
    + "<div><b>" + byKind + "</b><span>按类型</span></div>"
    + "</div>"
    + '<p class="note">样本中位数 span（半音）：' + median
    + "。阈值是绝对判据，可疑条数不等于质量；一声收尾下降与二/三声起伏太浅是两类主要疑点。</p>";
}

["all", "open", "keep", "retake"].forEach(name => {
  document.getElementById("filter-" + name).onclick = () => {
    filter = name;
    ["all", "open", "keep", "retake"].forEach(n =>
      document.getElementById("filter-" + n).classList.toggle("active", n === name));
    stopPlayback();
    render();
  };
});

function localDate() {
  const now = new Date();
  const pad = n => String(n).padStart(2, "0");
  return now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());
}

document.getElementById("export").onclick = () => {
  const box = document.getElementById("export-box");
  const files = flaggedTones().map(t => t.file);
  const section = (title, picked) => [
    "## " + title + "（" + picked.length + " 条）",
    ...(picked.length ? picked.map(f => "- " + f) : ["- （无）"]),
    "",
  ];
  const lines = ["# 录音复听判定（" + localDate() + "）", ""]
    .concat(section("需重录", files.filter(f => store[f] === "retake")))
    .concat(section("判定保留", files.filter(f => store[f] === "keep")))
    .concat(section("待判定", files.filter(f => !store[f])));
  box.value = lines.join("\\n");
  box.classList.remove("hidden");
  box.select();
};

document.getElementById("reset").onclick = () => {
  if (!confirm("清空本浏览器里的复听判定？录音文件与质检报告不受影响。")) return;
  store = {};
  save();
  render();
};

render();
</script>
</body>
</html>
"""


def dup_tone(item: dict, other: dict, measured: dict) -> dict:
    span, mean = measured.get(item["file"], ("—", "—"))
    return {
        "tone": item["tone"],
        "file": item["file"],
        "text": item["text"],
        "label": item["label"],
        "span": span,
        "mean": mean,
        "flagged": True,
        "reasons": [
            {
                "kind": "same-clip",
                "tone": item["tone"],
                "spans": {},
                "listen": (
                    f"与 {other['file']}（{other['text']} {other['label']}）"
                    "波形完全相同：两条里必有一条读错，对比着听才能判断哪条错。"
                ),
            }
        ],
    }


def dup_groups(measured: dict) -> dict:
    """Turn audio-duplicate-clips.json into review cards, one per identical pair."""
    if not DUP_PATH.exists():
        return {"generatedAt": "", "pairs": 0, "groups": []}
    payload = json.loads(DUP_PATH.read_text(encoding="utf8"))
    groups = []
    for entry in payload.get("groups", []):
        left, right = entry["a"], entry["b"]
        title = " ⇄ ".join(x["base"] or x["file"] for x in (left, right))
        groups.append(
            {
                "base": title,
                "dup": True,
                "tones": [
                    dup_tone(left, right, measured),
                    dup_tone(right, left, measured),
                ],
            }
        )
    return {
        "generatedAt": payload.get("generatedAt", ""),
        "pairs": len(groups),
        "groups": groups,
    }


def main() -> int:
    report = json.loads(REPORT_PATH.read_text(encoding="utf8"))
    if "groups" not in report:
        print(
            "报告缺少 groups 字段：先用扩展后的 check_tone_contours.py --report 重新生成",
            file=sys.stderr,
        )
        return 1
    measured = {
        tone["file"]: (tone["span"], tone["mean"])
        for group in report["groups"]
        for tone in group["tones"]
    }
    dups = dup_groups(measured)
    groups = dups["groups"] + list(report["groups"])
    data = json.dumps(
        {
            "generatedAt": report.get("generatedAt", ""),
            "summary": report.get("summary", {}),
            "groups": groups,
            "dups": {"generatedAt": dups["generatedAt"], "pairs": dups["pairs"]},
        },
        ensure_ascii=False,
    ).replace("</", "<\\/")
    html = (
        PAGE.replace("__DATA__", data)
        .replace("__TONE_NAMES__", json.dumps({str(k): v for k, v in TONE_NAMES.items()}, ensure_ascii=False))
        .replace("__KIND_LABELS__", json.dumps(KIND_LABELS, ensure_ascii=False))
        .replace("__SPEECH_END__", str(SPEECH_END_SECONDS))
        .replace("__STORAGE_KEY__", STORAGE_KEY)
    )
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(html, encoding="utf8")
    flagged = sum(1 for group in groups for tone in group["tones"] if tone["flagged"])
    print(
        f"wrote {OUTPUT_PATH.relative_to(ROOT)}: {len(report['groups'])} 个底音节"
        f" + {dups['pairs']} 组同音频，{flagged} 个可疑文件"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
