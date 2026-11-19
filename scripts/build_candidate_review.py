#!/usr/bin/env python3
"""Build docs/audio-candidates.html: listen-and-compare page for retake candidates.

Input is scripts/audio-candidates.json from test_audio_candidates.py. Each card
plays the production recording next to its two candidates (pinyin-string source /
Xiaoyi voice), shows the F0 numbers, and records a per-file verdict in localStorage
for export. F0 PASS is a coarse sieve only — the ear decides (h_a_1 passed F0 yet
was judged retake on 2026-11-19).
"""

from __future__ import annotations

import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA_PATH = ROOT / "scripts" / "audio-candidates.json"
OUTPUT_PATH = ROOT / "docs" / "audio-candidates.html"
STORAGE_KEY = "tone-detective-audio-candidates-v1"
SPEECH_END_SECONDS = 0.8

RULE_LABELS = {
    "flat-tone": "一声应平直",
    "rising-tone": "二声应上扬",
    "low-tone": "三声应最低",
    "falling-tone": "四声应下降",
}

PAGE = """<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>重录候选对比复听 · 声调侦探</title>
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
  .card { background:#fff; border:1px solid var(--line); border-radius:12px; padding:14px 16px; margin:12px 0; }
  .card h3 { margin:0; font-size:17px; }
  .card h3 code { font-size:14px; color:var(--muted); }
  .row { display:flex; flex-wrap:wrap; align-items:center; gap:8px; padding:8px 0;
         border-top:1px dashed var(--line); }
  .tone { font-weight:600; min-width:96px; }
  .char { font-size:19px; min-width:24px; }
  .num { color:var(--muted); font-size:13px; min-width:150px; font-variant-numeric:tabular-nums; }
  .chip { display:inline-block; padding:1px 8px; border-radius:999px; font-size:12px;
          background:#fdecea; color:var(--bad); border:1px solid #f6c9c2; }
  .chip.ok { background:#e7f4ec; color:var(--ok); border-color:#bfe3cd; }
  .why { flex-basis:100%; color:var(--muted); font-size:13px; padding-left:104px; }
  .verdict { margin-left:auto; display:flex; gap:6px; flex-wrap:wrap; }
  .verdict button { padding:3px 10px; font-size:13px; }
  .verdict button.on { background:var(--ink); color:#fff; border-color:var(--ink); }
  .hidden { display:none; }
  .note { color:var(--muted); font-size:13px; }
  textarea { width:100%; min-height:140px; font:13px/1.5 Consolas,monospace; margin-top:10px; }
  #playing { position:fixed; right:16px; bottom:16px; background:var(--ink); color:#fff;
             padding:6px 12px; border-radius:999px; font-size:13px; opacity:.88; }
</style>
</head>
<body>
<div class="wrap">
  <h1>重录候选对比复听</h1>

  <div class="panel">
    <div id="summary"></div>
    <div class="bar">
      <button id="filter-all" class="active">全部</button>
      <button id="filter-open">未判定</button>
      <label class="note"><input type="checkbox" id="tight" checked> 连听时截掉尾部静音</label>
    </div>
    <div class="bar">
      <button id="export">导出判定清单</button>
      <button id="reset">清空本页判定</button>
    </div>
    <textarea id="export-box" class="hidden" readonly></textarea>
    <p class="note">每条先听「现用录音」，再听两个候选，判「用拼音候选 / 用小艺候选 / 真人重录 / 保留现用」之一。判定只存本浏览器 localStorage（<code>__STORAGE_KEY__</code>），导出按钮生成可粘贴文本。</p>
    <p class="note"><b>F0 达标只是粗筛，耳朵才是验收</b>：h_a_1 现用录音 F0 达标（span −0.12）仍在 2026-11-19 被判重录。候选与现用轨迹距离 &lt;0.35 时两版几乎同读，换了也白换。「拼音候选」把带调拼音串直接喂 edge-tts（同 §7.T 的 sě 机制）；「小艺候选」换 zh-CN-XiaoyiNeural 音色读原字，接收会引入第二套音色，需整体听感确认。</p>
    <p class="note">打开方式：项目根目录起静态服务（<code>python -m http.server 4399</code>）后访问 <code>http://127.0.0.1:4399/docs/audio-candidates.html</code>，或直接双击本文件；录音走相对路径 <code>../public/audio/</code> 与 <code>audio-candidates/</code>，不要单独拷走这个 HTML。</p>
  </div>

  <h2>逐条对比（20 条需重录）</h2>
  <div id="cards"></div>

  <h2>待判定证据（不动生产，只供复听）</h2>
  <div id="pending"></div>
</div>
<div id="playing" class="hidden"></div>
<script>
const DATA = __DATA__;
const RULE_LABELS = __RULE_LABELS__;
const SPEECH_END = __SPEECH_END__;
const KEY = "__STORAGE_KEY__";
const VERDICTS = [
  ["pinyin", "用拼音候选"],
  ["xiaoyi", "用小艺候选"],
  ["human", "真人重录"],
  ["keep", "保留现用"],
];

let store = {};
try { store = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { store = {}; }
let filter = "all";
let player = null;

function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }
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
function playSequence(paths, label) {
  stopPlayback();
  const queue = paths.slice();
  const audio = new Audio();
  player = audio;
  const step = () => {
    if (player !== audio) return;
    const path = queue.shift();
    if (!path) { stopPlayback(); return; }
    audio.onended = null;
    audio.onerror = null;
    audio.src = path;
    status("播放中：" + path.split("/").pop());
    audio.onended = step;
    audio.onerror = () => { status("播放失败：" + path); queue.length ? step() : stopPlayback(); };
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

function measureHtml(m) {
  if (!m) return '<span class="num">未合成 / 分析失败</span>';
  const chip = '<span class="chip' + (m.pass ? " ok" : "") + '">' + (m.pass ? "F0 达标" : "F0 不达标") + "</span>";
  let extra = "";
  if (m.distanceToCurrent !== undefined) {
    extra = '<span class="why">与现用轨迹距离 ' + m.distanceToCurrent
      + (m.distanceToCurrent < 0.35 ? "（≈同读，替换无改善）" : "") + "</span>";
  }
  return '<span class="num">span ' + m.span + " · mean " + m.mean + "</span>" + chip + extra;
}

function variantRow(sid, name, text, path, m) {
  const row = document.createElement("div");
  row.className = "row";
  row.innerHTML = '<span class="tone">' + name + '</span><span class="char">' + text + "</span>"
    + measureHtml(m) + "<button>播放</button>";
  row.querySelector("button").onclick = () => playSequence([path]);
  return row;
}

function render() {
  const host = document.getElementById("cards");
  host.textContent = "";
  let shown = 0;
  Object.entries(DATA.candidates).forEach(([sid, entry]) => {
    if (filter === "open" && store[sid]) return;
    shown += 1;
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = "<h3>" + entry.pinyinText + "（" + entry.char + "） <code>" + sid + ".mp3</code> "
      + '<span class="chip">' + RULE_LABELS[entry.rule] + "</span>"
      + (store[sid] ? ' <span class="note">已判：' + VERDICTS.find(v => v[0] === store[sid])[1] + "</span>" : "")
      + "</h3>";
    const bar = document.createElement("div");
    bar.className = "bar";
    const seq = document.createElement("button");
    seq.textContent = "连听三版（现用→拼音→小艺）";
    seq.onclick = () => playSequence([
      "../public/audio/" + sid + ".mp3",
      "audio-candidates/" + sid + ".pinyin.mp3",
      "audio-candidates/" + sid + ".xiaoyi.mp3",
    ], sid);
    const stop = document.createElement("button");
    stop.textContent = "停止";
    stop.onclick = stopPlayback;
    const verdict = document.createElement("span");
    verdict.className = "verdict";
    VERDICTS.forEach(([value, label]) => {
      const btn = document.createElement("button");
      btn.textContent = label;
      btn.classList.toggle("on", store[sid] === value);
      btn.onclick = () => {
        store[sid] = store[sid] === value ? undefined : value;
        if (!store[sid]) delete store[sid];
        save();
        render();
      };
      verdict.append(btn);
    });
    bar.append(seq, stop, verdict);
    card.append(bar);
    card.append(variantRow(sid, "现用录音", entry.char, "../public/audio/" + sid + ".mp3", entry.current));
    card.append(variantRow(sid, "拼音候选", entry.pinyinText, "audio-candidates/" + sid + ".pinyin.mp3", entry.pinyin));
    card.append(variantRow(sid, "小艺候选", entry.char, "audio-candidates/" + sid + ".xiaoyi.mp3", entry.xiaoyi));
    host.append(card);
  });
  if (!shown) host.innerHTML = '<div class="panel note">当前筛选下没有条目。</div>';
  renderSummary();
}

function renderPending() {
  const host = document.getElementById("pending");
  host.textContent = "";
  (DATA.pending || []).forEach(p => {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = '<h3><code>' + p.file + '</code> <span class="note">同底各声调实测</span></h3>';
    p.tones.forEach(t => {
      const row = document.createElement("div");
      row.className = "row";
      row.innerHTML = '<span class="tone">第' + t.tone + '声</span>'
        + '<span class="num">span ' + t.span + " · mean " + t.mean + "</span><button>播放</button>";
      row.querySelector("button").onclick = () => playSequence(["../public/audio/" + t.file]);
      card.append(row);
    });
    p.pairs.filter(x => x.sameReading).forEach(x => {
      const note = document.createElement("p");
      note.className = "note";
      note.innerHTML = '<span class="chip">两调轨迹重合</span> 第' + x.tones[0] + "声与第" + x.tones[1]
        + "声距离 " + x.distance + "（阈值 0.35）：疑似读成同一个调，对比听这两条。";
      card.append(note);
    });
    host.append(card);
  });
  if (!(DATA.pending || []).length) host.innerHTML = '<div class="panel note">本轮没有待判定条目。</div>';
}

function renderSummary() {
  const s = DATA.summary;
  const sids = Object.keys(DATA.candidates);
  const decided = sids.filter(sid => store[sid]).length;
  document.getElementById("summary").innerHTML =
    "<div>候选生成 " + DATA.generatedAt + " · " + s.files + " 条需重录 · 已判定 " + decided + "/" + s.files + "</div>"
    + '<div class="stats">'
    + "<div><b>" + s.pinyinPass + "</b><span>拼音候选 F0 达标</span></div>"
    + "<div><b>" + s.xiaoyiPass + "</b><span>小艺候选 F0 达标</span></div>"
    + "<div><b>" + s.neitherPass.length + "</b><span>两法都不达标（待真人）</span></div>"
    + "</div>"
    + '<p class="note">两法都不达标：' + (s.neitherPass.join("、") || "无")
    + "。这些条目若候选听感也不行，只能真人录音替换（文件名不变，§7.P 的 NO_EDGE_TTS 保护）。</p>";
}

["all", "open"].forEach(name => {
  document.getElementById("filter-" + name).onclick = () => {
    filter = name;
    ["all", "open"].forEach(n =>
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
  const sids = Object.keys(DATA.candidates);
  const section = (title, picked) => [
    "## " + title + "（" + picked.length + " 条）",
    ...(picked.length ? picked.map(sid => "- " + sid + ".mp3（" + DATA.candidates[sid].pinyinText + "）") : ["- （无）"]),
    "",
  ];
  let lines = ["# 重录候选复听判定（" + localDate() + "）", ""];
  VERDICTS.forEach(([value, label]) => {
    lines = lines.concat(section(label, sids.filter(sid => store[sid] === value)));
  });
  lines = lines.concat(section("未判定", sids.filter(sid => !store[sid])));
  box.value = lines.join("\\n");
  box.classList.remove("hidden");
  box.select();
};

document.getElementById("reset").onclick = () => {
  if (!confirm("清空本浏览器里的候选判定？录音文件与候选数据不受影响。")) return;
  store = {};
  save();
  render();
};

render();
renderPending();
</script>
</body>
</html>
"""


def main() -> int:
    if not DATA_PATH.exists():
        print("缺少 scripts/audio-candidates.json：先跑 npm run audio:candidates", file=sys.stderr)
        return 1
    payload = json.loads(DATA_PATH.read_text(encoding="utf8"))
    data = json.dumps(payload, ensure_ascii=False).replace("</", "<\\/")
    html = (
        PAGE.replace("__DATA__", data)
        .replace("__RULE_LABELS__", json.dumps(RULE_LABELS, ensure_ascii=False))
        .replace("__SPEECH_END__", str(SPEECH_END_SECONDS))
        .replace("__STORAGE_KEY__", STORAGE_KEY)
    )
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(html, encoding="utf8")
    print(f"wrote {OUTPUT_PATH.relative_to(ROOT)}: {payload['summary']['files']} candidates, "
          f"{len(payload.get('pending', []))} pending")
    return 0


if __name__ == "__main__":
    sys.exit(main())