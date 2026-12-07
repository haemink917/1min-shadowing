#!/usr/bin/env python3
"""
문장 타임스탬프 정밀 정렬 (forced alignment)

data/lessons.js에 이미 정답 문장(ko)이 있으니, 받아쓰기를 다시 하지 않고
"이 문장이 소리의 어디에 있는지"만 stable-ts로 찾아서 start/end를 고칩니다.

준비 (한 번만):
    pip install stable-ts json5
    ffmpeg 설치 필요 (Mac: brew install ffmpeg / Windows: winget install ffmpeg)

실행 (레포 최상위 폴더에서):
    python tools/align_timestamps.py --dry-run          # 바뀔 내용만 보기
    python tools/align_timestamps.py                    # data/lessons.js에 반영
    python tools/align_timestamps.py --only salt-farm   # 영상 하나만
    python tools/align_timestamps.py --model medium     # 더 정확, 더 느림 (기본 small)

동작 방식:
  - 문장마다 지금 시간 앞뒤 1초를 잘라서 그 문장 텍스트만 정렬해요.
    (영상 전체에는 앱에 안 넣은 말 — 영어 노래, "네", 감탄사 — 도 있어서
     전체를 한 번에 정렬하면 엉뚱한 곳에 붙을 수 있거든요.)
  - 새 시간이 기존 시간과 1.5초 넘게 다르거나 이상하면 바꾸지 않고 경고만 해요.
  - 파일의 다른 부분(문장, 번역, 해설, 줄 맞춤)은 건드리지 않고 숫자만 바꿔요.
"""
import argparse
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LESSONS = ROOT / "data" / "lessons.js"
SR = 16000          # whisper 오디오 샘플레이트
WINDOW = 1.0        # 문장 앞뒤로 더 보는 범위(초)
MAX_SHIFT = 1.5     # 이보다 많이 움직이면 의심스러우니 반영 안 함

LINE_RE = re.compile(r'^(\s*\{\s*start:\s*)([\d.]+)(,\s*end:\s*)([\d.]+)(,\s*ko:\s*")')
ID_RE = re.compile(r'^\s*id:\s*"([^"]+)"')


def load_lessons():
    import json5
    src = LESSONS.read_text(encoding="utf-8")
    body = src[src.index("[") : src.rindex("]") + 1]
    return json5.loads(body)


def align_sentence(model, audio, s, prev, nxt):
    """문장 하나를 주변 오디오 안에서 정렬 → (start, end) 또는 실패 시 None"""
    lo = max(0.0, s["start"] - WINDOW)
    hi = min(len(audio) / SR, s["end"] + WINDOW)
    if prev:
        lo = max(lo, prev["start"])   # 앞 문장 시작보다 앞으로는 안 감
    if nxt:
        hi = min(hi, nxt["end"])      # 뒤 문장 끝보다 뒤로는 안 감
    clip = audio[int(lo * SR) : int(hi * SR)]
    try:
        result = model.align(clip, s["ko"], language="ko")
    except Exception as e:  # 정렬 실패
        return None, f"align error: {e}"
    words = [w for w in (result.all_words() if result else []) if w.end > w.start]
    if not words:
        return None, "no words"
    return (round(lo + words[0].start, 2), round(lo + words[-1].end, 2)), None


def sanity(old, new):
    (os_, oe), (ns, ne) = old, new
    if ne - ns < 0.2:
        return "too short"
    if abs(ns - os_) > MAX_SHIFT or abs(ne - oe) > MAX_SHIFT:
        return f"moved too far ({ns - os_:+.2f}s / {ne - oe:+.2f}s)"
    return None


def write_back(updates):
    """updates: {lesson_id: [(start, end) or None, ...]} — 숫자만 바꿔 씀"""
    lines = LESSONS.read_text(encoding="utf-8").split("\n")
    cur_id, k = None, 0
    for i, line in enumerate(lines):
        m = ID_RE.match(line)
        if m:
            cur_id, k = m.group(1), 0
            continue
        m = LINE_RE.match(line)
        if m and cur_id in updates:
            new = updates[cur_id][k] if k < len(updates[cur_id]) else None
            if new:
                a, b = new
                lines[i] = LINE_RE.sub(lambda mm: f"{mm.group(1)}{a}{mm.group(3)}{b}{mm.group(5)}", line, count=1)
            k += 1
    LESSONS.write_text("\n".join(lines), encoding="utf-8")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", default="small", help="tiny/base/small/medium/large-v3 (기본 small)")
    ap.add_argument("--only", help="영상 id 하나만 (예: salt-farm)")
    ap.add_argument("--dry-run", action="store_true", help="파일은 안 바꾸고 결과만 출력")
    args = ap.parse_args()

    import stable_whisper
    from stable_whisper.audio import load_audio  # ffmpeg로 오디오 로드 (sr=16000 지정)

    lessons = load_lessons()
    if args.only:
        lessons = [l for l in lessons if l["id"] == args.only]
        if not lessons:
            sys.exit(f"id '{args.only}'를 찾지 못했어요.")

    print(f"모델 불러오는 중: {args.model} (처음엔 다운로드 때문에 오래 걸려요)")
    model = stable_whisper.load_model(args.model)

    updates, changed, kept = {}, 0, 0
    for lesson in lessons:
        sents = lesson["sentences"]
        audio = load_audio(str(ROOT / lesson["video"]), sr=SR, verbose=False)
        print(f"\n== {lesson['id']} ({len(sents)}문장)")
        out = []
        for i, s in enumerate(sents):
            prev = sents[i - 1] if i else None
            nxt = sents[i + 1] if i + 1 < len(sents) else None
            new, err = align_sentence(model, audio, s, prev, nxt)
            old = (s["start"], s["end"])
            if new and not err:
                err = sanity(old, new)
            if err:
                out.append(None); kept += 1
                print(f"  {i+1:>2}  유지   {old[0]:6.2f}–{old[1]:6.2f}   ⚠ {err}   {s['ko'][:24]}")
            else:
                out.append(new); changed += 1
                print(f"  {i+1:>2}  {old[0]:6.2f}–{old[1]:6.2f} → {new[0]:6.2f}–{new[1]:6.2f}"
                      f"   ({new[0]-old[0]:+.2f} / {new[1]-old[1]:+.2f})   {s['ko'][:24]}")
        updates[lesson["id"]] = out

    print(f"\n바뀜 {changed}문장 · 유지 {kept}문장")
    if args.dry_run:
        print("--dry-run이라 파일은 그대로예요.")
    else:
        write_back(updates)
        print(f"{LESSONS.relative_to(ROOT)}에 반영했어요. git diff로 확인해 보세요.")


if __name__ == "__main__":
    main()
