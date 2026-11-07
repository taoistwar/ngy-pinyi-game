#!/usr/bin/env python3
"""Find recordings that are the same clip for two different syllables.

The tone-contour checker only compares the four tones inside one base, so it cannot
see a wrong *initial or vowel*: 蛤 in h_a_2.mp3 came out as gé, the same waveform as
阁. edge-tts resolves a polyphonic character to its most frequent reading, so whenever
two different syllables share a clip, at least one of them is misread.

This is a screen, not a verdict: it cannot say which side is wrong. The common
single-reading character is usually the correct one; confirm by ear on the review page.
"""

from __future__ import annotations

import argparse
import datetime
import json
import pathlib
import subprocess

import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent.parent
AUDIO_DIR = ROOT / "public" / "audio"
PLAN_PATH = ROOT / "scripts" / "audio-plan.json"
OUTPUT_PATH = ROOT / "scripts" / "audio-duplicate-clips.json"
SR = 16000
NPTS = 8000
THRESHOLD = 0.99


def load_samples(path: pathlib.Path) -> np.ndarray:
    result = subprocess.run(
        [
            "ffmpeg", "-v", "error", "-i", str(path),
            "-f", "s16le", "-ac", "1", "-ar", str(SR), "-",
        ],
        stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL,
        check=True,
    )
    return np.frombuffer(result.stdout, dtype=np.int16).astype(np.float32) / 32768.0


def speech_shape(samples: np.ndarray) -> np.ndarray:
    """Trim silence, resample to a fixed length and unit-normalise."""
    energy = np.abs(samples)
    threshold = max(0.01, 0.08 * float(energy.max() or 1.0))
    voiced = np.where(energy > threshold)[0]
    if len(voiced) == 0:
        return np.zeros(NPTS, dtype=np.float32)
    segment = samples[max(0, voiced[0] - 400) : min(len(samples), voiced[-1] + 800)]
    if len(segment) < 2:
        return np.zeros(NPTS, dtype=np.float32)
    grid = np.linspace(0, len(segment) - 1, NPTS)
    shaped = np.interp(grid, np.arange(len(segment)), segment).astype(np.float32)
    return shaped / (float(np.linalg.norm(shaped)) or 1.0)


def parse() -> list[dict]:
    plan = json.loads(PLAN_PATH.read_text(encoding="utf8"))
    items = []
    for item in plan["items"]:
        path = AUDIO_DIR / item["file"]
        if not path.exists() or path.stat().st_size == 0:
            continue
        items.append({**item, "samples": speech_shape(load_samples(path))})
    return items


def find_duplicates(items: list[dict], threshold: float) -> list[dict]:
    matrix = np.stack([item["samples"] for item in items])
    similarity = matrix @ matrix.T
    np.fill_diagonal(similarity, -1.0)
    rows, cols = np.triu_indices(len(items), 1)
    hits = np.where(similarity[rows, cols] >= threshold)[0]
    groups = []
    for index in hits:
        left, right = items[int(rows[index])], items[int(cols[index])]
        if left["label"] == right["label"]:
            continue
        groups.append(
            {
                "sim": round(float(similarity[int(rows[index]), int(cols[index])]), 6),
                "a": side(left),
                "b": side(right),
            }
        )
    groups.sort(key=lambda group: -group["sim"])
    return groups


def side(item: dict) -> dict:
    name = item["file"][: -len(".mp3")]
    parts = name.split("_")
    return {
        "file": item["file"],
        "text": item["text"],
        "label": item["label"],
        "base": "_".join(parts[:-1]) if item.get("tone") else "",
        "tone": item.get("tone", 0),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--threshold", type=float, default=THRESHOLD)
    args = parser.parse_args()

    items = parse()
    groups = find_duplicates(items, args.threshold)

    words = sum(1 for item in items if not item.get("tone"))
    payload = {
        "generatedAt": datetime.date.today().isoformat(),
        "threshold": args.threshold,
        "files": len(items),
        "words": words,
        "singles": len(items) - words,
        "groups": groups,
    }
    OUTPUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=1), encoding="utf8")

    print(
        f"比对 {len(items)} 个文件（单音节 {payload['singles']} / 词语 {payload['words']}），"
        f"相似度阈值 {args.threshold}"
    )
    if not groups:
        print("没有发现跨音节同音频。")
        return 0
    print(f"跨音节同音频 {len(groups)} 组（至少一条读错）：")
    for group in groups:
        a, b = group["a"], group["b"]
        print(
            f"{group['sim']:.5f}  {a['file']} {a['text']}[{a['label']}]  <->  "
            f"{b['file']} {b['text']}[{b['label']}]"
        )
    print(f"已写入 {OUTPUT_PATH.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
