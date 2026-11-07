#!/usr/bin/env python3
"""Flag suspicious tone contours by comparing the four tones of each syllable.

This is a QA aid, not a replacement for listening. It extracts F0 with
autocorrelation and checks relative shapes inside one base (e.g. mā/má/mǎ/mà).
It also flags tone pairs whose pitch track is the same clip, which is what
happens when the synthesiser reads a polyphonic character with the wrong tone.
"""

from __future__ import annotations

import argparse
import datetime
import json
import pathlib
import subprocess
import sys

import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent.parent
AUDIO_DIR = ROOT / "public" / "audio"
PLAN_PATH = ROOT / "scripts" / "audio-plan.json"
SR = 16000
FRAME = 640  # 40 ms
HOP = 160  # 10 ms
F0_MIN = 75
F0_MAX = 450


def load_audio(path: pathlib.Path) -> np.ndarray:
    result = subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-i",
            str(path),
            "-f",
            "s16le",
            "-ac",
            "1",
            "-ar",
            str(SR),
            "-",
        ],
        stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL,
        check=True,
    )
    return np.frombuffer(result.stdout, dtype=np.int16).astype(np.float32) / 32768.0


def f0_track(samples: np.ndarray) -> np.ndarray:
    if len(samples) < FRAME:
        return np.zeros(0)
    peak = float(np.max(np.abs(samples))) or 1.0
    frames = []
    for start in range(0, len(samples) - FRAME + 1, HOP):
        segment = samples[start : start + FRAME]
        if np.sqrt(np.mean(segment**2)) < 0.02 * peak:
            frames.append(0.0)
            continue
        segment = segment - segment.mean()
        spectrum = np.fft.rfft(segment, 2 * FRAME)
        corr = np.fft.irfft(spectrum * np.conj(spectrum))[:FRAME]
        corr = corr / (corr[0] + 1e-9)
        low = max(1, int(SR / F0_MAX))
        high = min(len(corr) - 1, int(SR / F0_MIN))
        lag = low + int(np.argmax(corr[low:high]))
        frames.append(SR / lag if corr[lag] >= 0.35 else 0.0)
    return np.array(frames, dtype=np.float32)


def contour_features(track: np.ndarray) -> dict | None:
    voiced = track[track > 0]
    if len(voiced) < 8:
        return None
    semitones = 12 * np.log2(voiced / 55.0)
    smoothed = np.copy(semitones)
    for index in range(len(smoothed)):
        window = semitones[max(0, index - 2) : index + 3]
        smoothed[index] = np.median(window)
    semitones = smoothed
    # 音节开头与结尾的不稳定段不参与统计，否则一声的收尾下降会被当成四声。
    trim = max(1, int(len(semitones) * 0.25))
    body = semitones[trim:-trim] if len(semitones) > 2 * trim + 4 else semitones
    quarter = max(1, len(body) // 4)
    start = float(np.median(body[:quarter]))
    end = float(np.median(body[-quarter:]))
    middle = body[len(body) // 3 : (2 * len(body)) // 3]
    slope = float(np.polyfit(np.arange(len(body)), body, 1)[0])
    return {
        "start": start,
        "end": end,
        "mid": float(np.median(middle)),
        "mean": float(np.mean(body)),
        "min": float(np.min(body)),
        "rise": end - start,
        "span": slope * (len(body) - 1),
        "voiced": int(len(voiced)),
        "seq": resample(body),
    }


def resample(body: np.ndarray, points: int = 24) -> list[float]:
    """Resample the pitch track onto a fixed grid, keeping the absolute level."""
    values = np.asarray(body, dtype=float)
    if len(values) < 2:
        return [float(values[0])] * points
    index = np.linspace(0, len(values) - 1, points)
    return [float(value) for value in np.interp(index, np.arange(len(values)), values)]


def same_reading(left: dict, right: dict) -> tuple[bool, float]:
    """True when two clips have almost the same pitch track, i.e. the voice read the same syllable."""
    distance = float(np.mean(np.abs(np.array(left["seq"]) - np.array(right["seq"]))))
    return distance < 0.35, round(distance, 3)


# 对照 mā/bā/shī 这类确定读对的样本后定下的绝对阈值：
# 一声接近水平，二声明显上扬，三声在同底音节里音高最低，四声一路下降。
TONE_RULES = {
    1: ("flat-tone", lambda features, tone: features[tone]["span"] > -2.0),
    2: ("rising-tone", lambda features, tone: features[tone]["span"] > 1.5),
    3: ("low-tone", lambda features, tone: features[tone]["mean"]
        == min(other["mean"] for other in features.values())),
    4: ("falling-tone", lambda features, tone: features[tone]["span"] < -2.5),
}


def analyze(path: pathlib.Path) -> dict | None:
    try:
        return contour_features(f0_track(load_audio(path)))
    except Exception:  # noqa: BLE001 - a file may still be written while generating
        return None


# 与 TONE_RULES 对应的听感描述，用于复听清单。
LISTEN_HINTS = {
    "flat-tone": "一声应平直，脚本测到下降趋势，听结尾是否掉下去",
    "rising-tone": "二声应明显上扬，脚本测到起伏太浅，听是否和原调或三声分不清",
    "low-tone": "三声应在同底四声里最低，脚本测到不够低，听是否被读成二声",
    "falling-tone": "四声应一路下降，脚本测到降幅不足，听是否收不住",
    "same-reading": "两个声调的音高轨迹几乎重合，疑似读成了同一个字，对比听这两条",
}


def check_evidence(kind: str, features: dict[int, dict]) -> dict:
    """Describe one failed check with the numbers a listener can compare against."""
    return {
        "kind": kind,
        "listen": LISTEN_HINTS[kind],
        "spans": {t: round(f["span"], 2) for t, f in sorted(features.items())},
        "means": {t: round(f["mean"], 2) for t, f in sorted(features.items())},
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--limit", type=int, default=0, help="only analyze the first N bases")
    parser.add_argument("--plan", default=str(PLAN_PATH))
    parser.add_argument("--verbose", action="store_true")
    parser.add_argument("--report", default="", help="write flagged files to a JSON report")
    parser.add_argument(
        "--only-flagged-from",
        default="",
        help="re-check only the bases flagged by an earlier report, for fast re-audits",
    )
    args = parser.parse_args()

    plan = json.loads(pathlib.Path(args.plan).read_text(encoding="utf8"))
    groups: dict[str, dict[int, dict]] = {}
    for item in plan["items"]:
        tone = item.get("tone")
        if not tone:
            continue
        base = item["file"].rsplit("_", 1)[0]
        groups.setdefault(base, {})[int(tone)] = item

    bases = sorted(groups)
    if args.only_flagged_from:
        earlier = json.loads(pathlib.Path(args.only_flagged_from).read_text(encoding="utf8"))
        wanted = set(earlier.get("byBase") or {})
        bases = [base for base in bases if base in wanted]
    if args.limit:
        bases = bases[: args.limit]

    failures: list[tuple] = []
    flagged: dict[str, list[str]] = {}
    reasons: dict[str, list[dict]] = {}

    def add_flag(base_name: str, kind: str, tone: int, features: dict[int, dict], detail: dict | None = None) -> None:
        files = flagged.setdefault(base_name, [])
        file_name = f"{base_name}_{tone}.mp3"
        files.append(file_name)
        entry = {"tone": tone, **check_evidence(kind, features)}
        if detail:
            entry.update(detail)
        reasons.setdefault(file_name, []).append(entry)

    pair_bases = 0
    spans: dict[int, list[float]] = {tone: [] for tone in (1, 2, 3, 4)}
    features_by_base: dict[str, dict[int, dict]] = {}
    for base in bases:
        features: dict[int, dict] = {}
        for tone, item in groups[base].items():
            path = AUDIO_DIR / item["file"]
            if not path.exists():
                continue
            result = analyze(path)
            if result:
                features[tone] = result
        if len(features) < 2:
            continue
        pair_bases += 1

        tones = sorted(features)
        for index, left in enumerate(tones):
            for right in tones[index + 1 :]:
                same, distance = same_reading(features[left], features[right])
                if same:
                    failures.append((base, "same-reading", f"{left}/{right}", distance))
                    add_flag(base, "same-reading", left, features, {"withTone": right, "distance": distance})
                    add_flag(base, "same-reading", right, features, {"withTone": left, "distance": distance})

        summary = {tone: round(features[tone]["span"], 2) for tone in tones}
        for tone, (kind, rule) in TONE_RULES.items():
            if tone not in features:
                continue
            if tone in (1, 2, 4) or len(features) == 4:
                spans[tone].append(features[tone]["span"])
            if not rule(features, tone):
                failures.append((base, kind, tone, summary))
                add_flag(base, kind, tone, features)

        if base in flagged:
            features_by_base[base] = features

    by_kind: dict[str, int] = {}
    for _, kind, *_ in failures:
        by_kind[kind] = by_kind.get(kind, 0) + 1
    print(
        f"analyzed {pair_bases} bases, suspicious checks: {len(failures)}; "
        f"flagged files: {len({file for files in flagged.values() for file in files})}"
    )
    print("by kind:", by_kind)
    print("median span by tone:", {tone: round(float(np.median(v)), 2) for tone, v in spans.items() if v})
    for failure in failures[:40]:
        print(failure)
    if args.verbose:
        for failure in failures[40:]:
            print(failure)
    if args.report:
        groups_out = []
        for base, features in sorted(features_by_base.items()):
            tones_out = []
            for tone in sorted(groups[base]):
                item = groups[base][tone]
                file_name = item["file"]
                tones_out.append(
                    {
                        "tone": tone,
                        "file": file_name,
                        "text": item.get("text", ""),
                        "label": item.get("label", ""),
                        "span": round(features[tone]["span"], 2) if tone in features else None,
                        "mean": round(features[tone]["mean"], 2) if tone in features else None,
                        "flagged": file_name in reasons,
                        "reasons": reasons.get(file_name, []),
                    }
                )
            groups_out.append({"base": base, "tones": tones_out})
        payload = {
            "generatedAt": datetime.date.today().isoformat(),
            "summary": {
                "scope": "only-flagged" if args.only_flagged_from else "full",
                "planBases": len(groups),
                "analyzedBases": pair_bases,
                "flaggedBases": len(flagged),
                "checks": len(failures),
                "files": len({file for files in flagged.values() for file in files}),
                "byKind": by_kind,
                "medianSpan": {
                    str(tone): round(float(np.median(v)), 2) for tone, v in spans.items() if v
                },
            },
            "files": sorted({file for files in flagged.values() for file in files}),
            "byBase": {base: sorted(set(files)) for base, files in sorted(flagged.items())},
            "groups": groups_out,
        }
        pathlib.Path(args.report).write_text(
            json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf8"
        )
    return 0 if pair_bases else 1


if __name__ == "__main__":
    sys.exit(main())
