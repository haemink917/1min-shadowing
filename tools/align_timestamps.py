#!/usr/bin/env python3
"""
문장 타임스탬프 정밀 정렬 (forced alignment)

data/lessons.js에 이미 정답 문장(ko)이 있으니, 받아쓰기를 다시 하지 않고
"이 문장이 소리의 어디에 있는지"만 찾아서 start/end를 고칩니다.
데이터에는 실제 말소리의 시작·끝을 딱 맞게 넣어요. (앞 0.15초·뒤 0.25초 여유는 app.js가 재생할 때 붙여요.)

준비 (한 번만):
    pip install stable-ts faster-whisper json5
    ffmpeg 설치 필요 (Mac: brew install ffmpeg / Windows: winget install ffmpeg)
    모델은 Hugging Face에서 받아요 (faster-whisper 백엔드).

실행 (레포 최상위 폴더에서):
    python tools/align_timestamps.py --dry-run          # 바뀔 내용만 보기
    python tools/align_timestamps.py                    # data/lessons.js에 반영
    python tools/align_timestamps.py --only salt-farm   # 영상 하나만
    python tools/align_timestamps.py --model medium     # 더 정확, 더 느림 (기본 small)
    python tools/align_timestamps.py --json out.json    # 결과를 JSON으로도 저장

동작 방식:
  - 문장마다 지금 시간 앞뒤 1초를 잘라서 그 문장 텍스트만 정렬해요.
    (영상 전체에는 앱에 안 넣은 말 — 영어 노래, "네", 감탄사 — 도 있어서
     전체를 한 번에 정렬하면 엉뚱한 곳에 붙을 수 있거든요.)
  - 1순위: stable-ts + faster-whisper의 model.align(오디오, 문장, language="ko")
    2순위(1순위 실패 시): faster-whisper word_timestamps로 단어별 시간을 뽑고
                          정답 문장 글자와 순서대로 매칭
  - 새 시간이 기존 시간과 1.5초 넘게 다르거나 이상하면 바꾸지 않고 "유지"로 표시해요.
  - 파일의 다른 부분(문장, 번역, 해설, 줄 맞춤 공백)은 건드리지 않고 숫자만 바꿔요.
"""
import argparse
import json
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


def norm(text):
    """비교용: 한글·영문·숫자만 남김"""
    return re.sub(r"[^0-9A-Za-z가-힣]", "", text)


def fmt(x):
    """4.0 / 5.25 처럼 원래 파일과 같은 모양으로"""
    s = f"{x:.2f}".rstrip("0")
    return s + "0" if s.endswith(".") else s


def load_lessons():
    import json5
    src = LESSONS.read_text(encoding="utf-8")
    body = src[src.index("[") : src.rindex("]") + 1]
    return json5.loads(body)


def window(audio, s, prev, nxt):
    lo = max(0.0, s["start"] - WINDOW)
    hi = min(len(audio) / SR, s["end"] + WINDOW)
    if prev:
        lo = max(lo, prev["start"])   # 앞 문장 시작보다 앞으로는 안 감
    if nxt:
        hi = min(hi, nxt["end"])      # 뒤 문장 끝보다 뒤로는 안 감
    return lo, hi


def transcribe_words(model, audio):
    """영상 전체를 한 번 받아쓰기 → 단어별 (start, end, 글자). 문맥이 길수록 단어 시간이 안정적이에요.
    (정렬 자체는 문장마다 ±1초 안에서만 해요.)"""
    segs, _ = model.transcribe_original(audio, language="ko", word_timestamps=True,
                                        vad_filter=False, condition_on_previous_text=False,
                                        beam_size=5)
    return [(w.start, w.end, norm(w.word)) for seg in segs for w in (seg.words or []) if norm(w.word)]


def local_align(target, chars):
    """target 전체를 chars의 일부 구간에 맞추는 편집거리 정렬(semi-global).
    앞뒤 남는 글자(이웃 문장, 감탄사)는 공짜로 건너뜀.
    → (거리, 일치한 글자 수, 첫 '일치' 글자 idx, 끝 '일치' 글자 idx)
    구간 양 끝은 정확히 같은 글자에서 자름 (틀린 글자로 이웃 문장까지 번지지 않게)."""
    n, m = len(target), len(chars)
    INF = 10 ** 9
    D = [[0] * (m + 1)] + [[INF] * (m + 1) for _ in range(n)]
    B = [[None] * (m + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        D[i][0] = i; B[i][0] = "del"
        for j in range(1, m + 1):
            opts = ((D[i-1][j-1] + (target[i-1] != chars[j-1]), "sub"),
                    (D[i-1][j] + 1, "del"), (D[i][j-1] + 1, "ins"))
            D[i][j], B[i][j] = min(opts)
    j = min(range(1, m + 1), key=lambda j: D[n][j])
    dist, i, hits = D[n][j], n, []
    while i > 0:
        op = B[i][j]
        if op == "sub":
            if target[i-1] == chars[j-1]:
                hits.append(j - 1)
            i, j = i - 1, j - 1
        elif op == "del":
            i -= 1
        else:
            j -= 1
    if not hits:
        return dist, 0, 1, 0
    return dist, len(hits), min(hits), max(hits)


def align_in_window(words, text, lo, hi):
    """(b) ±1초 창 안의 단어들 중 정답 문장과 가장 잘 맞는 연속 구간 → (start, end)"""
    cand = [w for w in words if w[1] > lo and w[0] < hi]
    chars, owner = [], []
    for wi, w in enumerate(cand):
        for c in w[2]:
            chars.append(c); owner.append(wi)
    target = norm(text)
    if not chars or not target:
        return None, "no words in window"
    dist, hits, a, b = local_align(target, chars)
    if a > b:
        return None, "no match"
    score = min(1 - dist / len(target), hits / len(target))
    if score < 0.6:
        return None, f"match too weak ({score:.0%})"
    first, last = cand[owner[a]], cand[owner[b]]
    return (first[0], last[1]), None, score


def refine_edges(model, audio, text, span, pad=0.3, tol=0.4):
    """(a) 찾은 구간 주변(±0.3초)만 잘라 stable-ts model.align으로 소리 경계를 다시 맞춤.
    이웃 문장이 거의 안 들어가니 창 전체에 정렬할 때처럼 끌려가지 않아요.
    결과가 (b)와 0.4초 넘게 다르면 믿지 않고 (b) 값을 씀."""
    lo = max(0.0, span[0] - pad)
    hi = min(len(audio) / SR, span[1] + pad)
    try:
        result = model.align(audio[int(lo * SR): int(hi * SR)], text, language="ko", verbose=None)
        ws = [w for w in result.all_words() if w.end > w.start]
    except Exception:
        return span, False
    if not ws:
        return span, False
    a, b = lo + ws[0].start, lo + ws[-1].end
    if abs(a - span[0]) > tol or abs(b - span[1]) > tol or b - a < 0.2:
        return span, False
    return (a, b), True


def sanity(old, new):
    (os_, oe), (ns, ne) = old, new
    if ne - ns < 0.2:
        return "too short"
    if abs(ns - os_) > MAX_SHIFT or abs(ne - oe) > MAX_SHIFT:
        return f"moved too far ({ns - os_:+.2f}s / {ne - oe:+.2f}s)"
    return None


def write_back(updates):
    """updates: {lesson_id: [(start, end) or None, ...]} — 숫자만 바꾸고 공백은 그대로"""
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
                a, b = fmt(new[0]), fmt(new[1])
                lines[i] = m.group(1) + a + m.group(3) + b + line[m.end(4):]
            k += 1
    LESSONS.write_text("\n".join(lines), encoding="utf-8")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", default="small", help="tiny/base/small/medium/large-v3 (기본 small)")
    ap.add_argument("--only", help="영상 id 하나만 (예: salt-farm)")
    ap.add_argument("--dry-run", action="store_true", help="파일은 안 바꾸고 결과만 출력")
    ap.add_argument("--refine", action="store_true",
                    help="찾은 구간 주변만 stable-ts align으로 경계를 다시 맞춤 (기본 꺼짐)")
    ap.add_argument("--json", help="문장별 결과를 이 경로에 JSON으로 저장")
    args = ap.parse_args()

    import stable_whisper
    from stable_whisper.audio import load_audio  # ffmpeg로 오디오 로드

    lessons = load_lessons()
    if args.only:
        lessons = [l for l in lessons if l["id"] == args.only]
        if not lessons:
            sys.exit(f"id '{args.only}'를 찾지 못했어요.")

    print(f"모델 불러오는 중: {args.model} (faster-whisper, Hugging Face에서 처음엔 다운로드)")
    model = stable_whisper.load_faster_whisper(args.model, device="cpu", compute_type="int8")

    updates, report, changed, kept = {}, [], 0, 0
    for lesson in lessons:
        sents = lesson["sentences"]
        audio = load_audio(str(ROOT / lesson["video"]), sr=SR, verbose=None)
        print(f"\n== {lesson['id']} ({len(sents)}문장) 받아쓰는 중…")
        words = transcribe_words(model, audio)
        out = []
        for i, s in enumerate(sents):
            prev = sents[i - 1] if i else None
            nxt = sents[i + 1] if i + 1 < len(sents) else None
            lo, hi = window(audio, s, prev, nxt)
            res = align_in_window(words, s["ko"], lo, hi)
            new, err = res[0], res[1]
            score = res[2] if len(res) > 2 else None
            refined = False
            located = new
            if new and not err and args.refine:
                new, refined = refine_edges(model, audio, s["ko"], new)
            if new:
                new = (round(new[0], 2), round(new[1], 2))
            old = (s["start"], s["end"])
            if new and not err:
                err = sanity(old, new)
            rec = {"lesson": lesson["id"], "i": i + 1, "ko": s["ko"], "old": old,
                   "new": None if err else new, "raw": new, "score": score, "located": located, "refined": refined, "error": err}
            report.append(rec)
            if err:
                out.append(None); kept += 1
                print(f"  {i+1:>2}  유지   {old[0]:6.2f}–{old[1]:6.2f}   ⚠ {err}   {s['ko'][:24]}")
            else:
                out.append(new); changed += 1
                print(f"  {i+1:>2}  {old[0]:6.2f}–{old[1]:6.2f} → {new[0]:6.2f}–{new[1]:6.2f}"
                      f"   ({new[0]-old[0]:+.2f} / {new[1]-old[1]:+.2f}) {score:.0%}{'' if refined else ' (b만)'}   {s['ko'][:24]}")
        # 이웃 문장과 겹치면 둘 중 하나가 잘못 붙은 것 → 둘 다 기존 값 유지
        recs = report[-len(sents):]
        for k in range(1, len(out)):
            if out[k - 1] and out[k] and out[k][0] < out[k - 1][1] - 0.01:
                for kk in (k - 1, k):
                    out[kk] = None
                    recs[kk]["new"] = None
                    recs[kk]["error"] = (recs[kk]["error"] or "") + f"overlaps neighbor ({kk+1}↔{2*k-kk+1 if kk==k-1 else k})"
                print(f"  ⚠ {k}–{k+1}번 문장이 겹쳐서 둘 다 기존 값 유지")
        changed -= sum(1 for r in recs if r["raw"] and not r["new"] and "overlaps" in (r["error"] or ""))
        kept = sum(1 for r in report if not r["new"])
        updates[lesson["id"]] = out

    print(f"\n바뀜 {changed}문장 · 유지 {kept}문장")
    if args.json:
        Path(args.json).write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")
    if args.dry_run:
        print("--dry-run이라 파일은 그대로예요.")
    else:
        write_back(updates)
        print(f"{LESSONS.relative_to(ROOT)}에 반영했어요. git diff로 확인해 보세요.")


if __name__ == "__main__":
    main()
