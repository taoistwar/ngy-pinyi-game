#!/usr/bin/env python3
"""Generate pinyin game recordings with edge-tts and refresh the audio manifest."""

from __future__ import annotations

import argparse
import asyncio
import json
import pathlib
import re
import sys

import edge_tts

ROOT = pathlib.Path(__file__).resolve().parent.parent
AUDIO_DIR = ROOT / "public" / "audio"
PLAN_PATH = ROOT / "scripts" / "audio-plan.json"
DEFAULT_VOICE = "zh-CN-XiaoxiaoNeural"
DEFAULT_RATE = "+0%"
MIN_BYTES = 500


def resolve_only(spec: str) -> set[str]:
    """Accept a comma/space separated list of mp3 names or a path to such a list.

    The review page exports markdown bullets, so scan for *.mp3 tokens either way.
    """
    source = spec
    path = pathlib.Path(spec)
    if not source.lower().endswith(".mp3") and path.is_file():
        source = path.read_text(encoding="utf8")
    return set(re.findall(r"[\w.\-]+\.mp3", source))


async def synthesize(
    item: dict,
    voice: str,
    rate: str,
    force: bool,
    semaphore: asyncio.Semaphore,
    counter: dict,
    failures: list,
) -> None:
    target = AUDIO_DIR / item["file"]
    if target.exists() and target.stat().st_size >= MIN_BYTES and not force:
        counter["cached"] += 1
        report(counter, failures)
        return

    async with semaphore:
        for attempt in range(1, 4):
            try:
                await edge_tts.Communicate(item["text"], voice, rate=rate).save(str(target))
                if target.stat().st_size < MIN_BYTES:
                    raise RuntimeError("generated file is too small")
                counter["done"] += 1
                break
            except Exception as error:  # noqa: BLE001 - retry any transport failure
                target.unlink(missing_ok=True)
                if attempt == 3:
                    failures.append((item, str(error)))
                    report(counter, failures)
                    return
                await asyncio.sleep(2**attempt)

    report(counter, failures)


def report(counter: dict, failures: list) -> None:
    counter["total"] += 1
    if counter["total"] % 25 == 0:
        print(
            f"{counter['total']} processed | generated {counter['done']} | cached {counter['cached']} | failed {len(failures)}",
            flush=True,
        )


def write_manifest(voice: str) -> int:
    files = sorted(path.name for path in AUDIO_DIR.glob("*.mp3") if path.stat().st_size >= MIN_BYTES)
    manifest = {
        "files": files,
        "note": f"由 scripts/generate_audio.py 生成（{voice}）。新增录音后重新运行脚本即可刷新清单。",
    }
    (AUDIO_DIR / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf8"
    )
    return len(files)


async def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--voice", default=DEFAULT_VOICE)
    parser.add_argument("--rate", default=DEFAULT_RATE)
    parser.add_argument("--concurrency", type=int, default=6)
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--limit", type=int, default=0, help="only process the first N items")
    parser.add_argument(
        "--only",
        default="",
        help="re-record only these files: *.mp3 names separated by commas/spaces, or a path to a list such as the review page export",
    )
    args = parser.parse_args()

    plan = json.loads(PLAN_PATH.read_text(encoding="utf8"))
    items = plan["items"]
    force = args.force or bool(args.only)
    if args.only:
        wanted = resolve_only(args.only)
        items = [item for item in items if item["file"] in wanted]
        if not items:
            print(f"nothing to do: none of the {len(wanted)} requested files is in the plan", file=sys.stderr)
            return 1
        missing = sorted(wanted - {item["file"] for item in items})
        if missing:
            print(f"skipped, not in plan: {', '.join(missing)}", file=sys.stderr)
    if args.limit > 0:
        items = items[: args.limit]

    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    semaphore = asyncio.Semaphore(max(1, args.concurrency))
    counter = {"done": 0, "cached": 0, "total": 0}
    failures: list = []

    print(f"generating {len(items)} files with {args.voice} ...", flush=True)
    await asyncio.gather(
        *(synthesize(item, args.voice, args.rate, force, semaphore, counter, failures) for item in items)
    )

    count = write_manifest(args.voice)
    print(
        f"done: generated {counter['done']}, cached {counter['cached']}, failed {len(failures)}, manifest {count}",
        flush=True,
    )
    for item, error in failures:
        print(f"FAILED {item['file']} {item['text']}: {error}", file=sys.stderr)
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
