#!/usr/bin/env python3
"""Synthesize retake candidates and F0-screen them; never touches production audio.

Reads the retake list (scripts/audio-retake.txt), synthesizes two candidates per
file into docs/audio-candidates/ — pinyin-string source with the default voice,
and the original character with zh-CN-XiaoyiNeural — then compares F0 contours
against the production recording. Results land in scripts/audio-candidates.json
for scripts/build_candidate_review.py. Existing candidate files are kept, so
re-runs only redo the analysis. Adopting a candidate is a separate step that
requires the user's listening verdict (F0 is a coarse sieve, not acceptance).
"""

from __future__ import annotations

import argparse
import asyncio
import datetime
import json
import pathlib
import sys

import edge_tts

from check_tone_contours import AUDIO_DIR, TONE_RULES, analyze, same_reading
from generate_audio import MIN_BYTES, resolve_only

ROOT = pathlib.Path(__file__).resolve().parent.parent
PLAN_PATH = ROOT / "scripts" / "audio-plan.json"
RETAKE_PATH = ROOT / "scripts" / "audio-retake.txt"
CAND_DIR = ROOT / "docs" / "audio-candidates"
OUT_PATH = ROOT / "scripts" / "audio-candidates.json"
XIAOXIAO = "zh-CN-XiaoxiaoNeural"
XIAOYI = "zh-CN-XiaoyiNeural"
VARIANTS = ("pinyin", "xiaoyi")


async def synth(target: pathlib.Path, text: str, voice: str, sem: asyncio.Semaphore, failures: list) -> None:
    if target.exists() and target.stat().st_size >= MIN_BYTES:
        return
    async with sem:
        for attempt in range(1, 4):
            try:
                await edge_tts.Communicate(text, voice, rate="+0%").save(str(target))
                if target.stat().st_size < MIN_BYTES:
                    raise RuntimeError("generated file is too small")
                return
            except Exception as error:  # noqa: BLE001 - retry any transport failure
                target.unlink(missing_ok=True)
                if attempt == 3:
                    failures.append((target.name, str(error)))
                    return
                await asyncio.sleep(2**attempt)


def measure(path: pathlib.Path, tone: int) -> dict | None:
    features = analyze(path)
    if features is None:
        return None
    _, rule = TONE_RULES[tone]
    return {
        "span": round(features["span"], 2),
        "mean": round(features["mean"], 2),
        "pass": bool(rule({tone: features}, tone)),
        "seq": features["seq"],
    }


def slim(entry: dict | None, current: dict | None) -> dict | None:
    if entry is None:
        return None
    out = {"span": entry["span"], "mean": entry["mean"], "pass": entry["pass"]}
    if current is not None:
        _, distance = same_reading(current, entry)
        out["distanceToCurrent"] = distance
    return out


def pending_evidence(sid: str) -> dict:
    base = sid.rsplit("_", 1)[0]
    feats: dict[int, dict] = {}
    for path in sorted(AUDIO_DIR.glob(f"{base}_*.mp3")):
        tone = int(path.stem.rsplit("_", 1)[1])
        features = analyze(path)
        if features:
            feats[tone] = features
    tones = []
    for tone in sorted(feats):
        tones.append({"tone": tone, "file": f"{base}_{tone}.mp3",
                      "span": round(feats[tone]["span"], 2), "mean": round(feats[tone]["mean"], 2)})
    pairs = []
    ordered = sorted(feats)
    for index, left in enumerate(ordered):
        for right in ordered[index + 1:]:
            same, distance = same_reading(feats[left], feats[right])
            pairs.append({"tones": [left, right], "distance": distance, "sameReading": same})
    return {"file": f"{sid}.mp3", "tones": tones, "pairs": pairs}


async def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--retake", default=str(RETAKE_PATH))
    parser.add_argument("--pending", default="", help="extra files needing evidence only, e.g. zero_ai_4.mp3,zero_o_4.mp3")
    parser.add_argument("--concurrency", type=int, default=6)
    args = parser.parse_args()

    plan = json.loads(PLAN_PATH.read_text(encoding="utf8"))
    items = {item["file"]: item for item in plan["items"]}
    wanted = resolve_only(args.retake)
    missing = sorted(wanted - set(items))
    if missing:
        print(f"not in plan, skipped: {', '.join(missing)}", file=sys.stderr)
    sids = sorted(file.replace(".mp3", "") for file in wanted if file in items)
    if not sids:
        print("nothing to do: retake list is empty", file=sys.stderr)
        return 1

    CAND_DIR.mkdir(parents=True, exist_ok=True)
    sem = asyncio.Semaphore(max(1, args.concurrency))
    failures: list = []
    jobs = []
    for sid in sids:
        item = items[f"{sid}.mp3"]
        # label 由 export-audio-plan.ts 经 markTone 生成，是带调拼音的唯一来源
        jobs.append(synth(CAND_DIR / f"{sid}.pinyin.mp3", item["label"], XIAOXIAO, sem, failures))
        jobs.append(synth(CAND_DIR / f"{sid}.xiaoyi.mp3", item["text"], XIAOYI, sem, failures))
    await asyncio.gather(*jobs)

    rows = {}
    for sid in sids:
        item = items[f"{sid}.mp3"]
        tone = int(sid.rsplit("_", 1)[1])
        kind, _ = TONE_RULES[tone]
        current = measure(AUDIO_DIR / f"{sid}.mp3", tone)
        entry = {"pinyinText": item["label"], "char": item["text"], "rule": kind,
                 "current": slim(current, None)}
        for variant in VARIANTS:
            entry[variant] = slim(measure(CAND_DIR / f"{sid}.{variant}.mp3", tone), current)
        rows[sid] = entry

    pending = [pending_evidence(file.replace(".mp3", "")) for file in sorted(resolve_only(args.pending))] if args.pending else []

    def passes(variant: str) -> int:
        return sum(1 for row in rows.values() if row[variant] and row[variant]["pass"])

    neither = sorted(sid for sid, row in rows.items()
                     if not (row["pinyin"] and row["pinyin"]["pass"])
                     and not (row["xiaoyi"] and row["xiaoyi"]["pass"]))
    payload = {
        "generatedAt": datetime.date.today().isoformat(),
        "voices": {"pinyin": XIAOXIAO, "xiaoyi": XIAOYI},
        "summary": {"files": len(rows), "pinyinPass": passes("pinyin"),
                    "xiaoyiPass": passes("xiaoyi"), "neitherPass": neither},
        "candidates": rows,
        "pending": pending,
    }
    OUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=1) + "\n", encoding="utf8")
    print(f"analyzed {len(rows)} files: pinyin pass {passes('pinyin')}, xiaoyi pass {passes('xiaoyi')}, "
          f"neither pass {len(neither)} ({', '.join(neither)})")
    print(f"wrote {OUT_PATH.relative_to(ROOT)}; candidates in {CAND_DIR.relative_to(ROOT)}")
    for name, error in failures:
        print(f"FAILED {name}: {error}", file=sys.stderr)
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))