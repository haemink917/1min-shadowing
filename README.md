# 1 min Korean (1분 한국어) · 숏폼 쉐도잉

한국어를 배우는 외국인이 **1분짜리 한국어 숏폼 영상**으로 쉐도잉(듣고 바로 따라 말하기)을 연습하는 모바일 웹앱입니다.
릴스처럼 넘겨 보다가, 문장 하나를 반복해 듣고 따라 말하면 바로 발음 피드백을 받아요.

- 서비스: https://1min-korean.netlify.app
- SWAI비즈니스응용설계 (2026-2) 기말 프로젝트 · 김혜민

---

## 1. 빠른 배포 (Netlify, 약 5분)

이 레포는 **빌드 과정이 없는 정적 웹앱 + Netlify Functions 2개**로 되어 있어요. 배포 설정은 `netlify.toml`에 들어 있어서 따로 입력할 게 없어요.

1. **레포 가져오기**: Netlify에 로그인 → **Add new project → Import an existing project → GitHub** → 이 레포 선택
2. **빌드 설정**: 자동으로 채워져요 (`netlify.toml`). 안 채워지면 직접 입력:
   - Build command: *(비움)*
   - Publish directory: `.`
   - Functions directory: `netlify/functions`
3. **환경 변수**: **Site configuration → Environment variables → Add a variable**
   | Key | Value | 필수 |
   |---|---|---|
   | `OPENAI_API_KEY` | OpenAI API 키 (받아쓰기용) | ✅ |
   | `TRANSCRIBE_MODEL` | 받아쓰기 모델. 기본 `gpt-4o-mini-transcribe` | 선택 |

   값은 **Production** 칸에 넣으면 돼요.
4. **폼 감지 켜기** (피드백 설문 저장용): 사이트 → **Forms → Enable form detection**
5. **다시 배포**: **Deploys → Trigger deploy → Deploy site**
   (환경 변수와 폼 감지는 그다음 배포부터 적용돼요)

### 배포가 잘 됐는지 확인

| 확인 | 정상 |
|---|---|
| `https://<사이트>.netlify.app` 접속 | 시작 화면 → "Tap to start" → 세로 영상 피드 |
| `https://<사이트>.netlify.app/api/transcribe` 브라우저로 열기 | `{"ok":true,"keyConfigured":true,...}` |
| 영상에서 🎙 **Shadow** → 따라 말하기 | 결과 시트에 `Words matched` 점수와 "We heard: …" |
| 마지막 영상 다음 카드 | 피드백 설문이 자동으로 열림 → 보내면 Netlify **Forms → feedback**에 저장 |

> - 마이크는 `https://` 또는 `localhost`에서만 켜져요. 처음 Shadow를 누를 때 마이크 권한을 허용해 주세요.
> - OpenAI API는 ChatGPT 구독과 별개라 **선불 크레딧**이 있어야 해요. 잔액이 없으면 결과 화면에 `insufficient_quota`가 표시돼요.
> - 비용: 받아쓰기 1회(3~5초) 약 $0.0003. OpenAI **Settings → Limits**에서 월 한도를 걸어 두는 걸 권해요.

---

## 2. 내 컴퓨터에서 실행

### (a) 전체 기능 — Netlify CLI (받아쓰기 서버 포함)

```bash
npm install -g netlify-cli
cp .env.example .env          # .env 안에 OPENAI_API_KEY 입력
netlify dev                   # → http://localhost:8888
```

### (b) 화면만 빠르게 — 정적 서버

```bash
python3 -m http.server 8000   # → http://localhost:8000
```

서버 함수가 없어서 받아쓰기는 **데스크톱 Chrome의 내장 음성 인식**으로만 동작하고, 피드백 전송은 실패해요. 나머지(피드, 반복, 녹음, 억양 곡선)는 그대로 돼요.
`index.html`을 더블클릭해서 열면 마이크와 오디오 분석이 막히니 꼭 서버로 여세요.

---

## 3. 구조

```
index.html          화면 뼈대 (피드, 결과/문장 목록/피드백 시트, Netlify Forms 폼 정의)
style.css           세로 피드 UI
app.js              피드·재생·반복·녹음·결과 화면 로직
textscore.js        문장 채점: 자모(초·중·종성) 단위 비교 + 발음 팁
scoring.js          억양: YIN 피치 추출 + DTW로 말 빠르기 맞춘 곡선
data/lessons.js     영상 8개 · 문장 129개 (시간, 한국어, 영어, 문법 해설, 받아쓰기 힌트)
videos/             영상(mp4)과 썸네일(jpg)
netlify.toml        Netlify 배포 설정
netlify/functions/
  transcribe.mjs    POST /api/transcribe  녹음 → OpenAI 받아쓰기 → { text }
  feedback.mjs      POST /api/feedback    설문 + 보낸 사람 IP → Netlify Forms
tools/
  align_timestamps.py        문장 시간 강제 정렬 (stable-ts, 내 컴퓨터에서)
  calibrate_intonation.mjs   억양 곡선을 믿을 수 있는 문장인지 검사 (pitch: false 표시)
```

### 동작 흐름

```
[영상 피드] ─ 🎙 Shadow ─▶ 원어민 문장 1회 재생 ─▶ MediaRecorder로 녹음
                                                   │
          ┌────────────────────────────────────────┴──────────────────┐
          ▼                                                           ▼
 POST /api/transcribe (Netlify Function)                Web Audio로 녹음 디코딩
   → OpenAI gpt-4o-mini-transcribe                        → YIN 피치 추출
   → "We heard" 텍스트                                    → DTW로 원어민 곡선과 정렬
          ▼                                                           ▼
 textscore.js: 자모 단위 비교 → 점수·글자별 표시·발음 팁        억양 곡선 겹쳐 보기
```

| 기능 | 쓰는 기술 |
|---|---|
| 세로 피드, 지금 보이는 영상만 재생 | CSS scroll-snap + `IntersectionObserver` |
| 문장 구간 반복·속도 | `HTMLVideoElement` (`currentTime`, `playbackRate`), 영상을 blob으로 받아 어디서든 정확히 이동 |
| 녹음 | `getUserMedia` + `MediaRecorder` |
| 받아쓰기 | Netlify Function → OpenAI 음성 인식 (데스크톱은 Web Speech API로 예비) |
| 문장 채점 | 한글 자모 분해 + 글자 정렬(Needleman–Wunsch) |
| 억양 | Web Audio `decodeAudioData` + YIN 피치 추출 + DTW |
| 피드백 | Netlify Forms (+ 서버에서 IP 기록) |

---

## 4. 화면과 기능

사용자가 외국인 학습자라서 **연습할 한국어 문장과 영상 제목만 한국어**이고, 버튼·안내·문법 해설·영상 설명은 모두 영어예요.

- **세로 전체화면 피드**: 숏폼처럼 계속 재생되고, 위로 스와이프하면 다음 영상. 지금 나오는 문장이 자막으로 떠요. 영상을 탭하면 일시정지.
- **오른쪽 버튼**
  - 🎙 **Shadow**: 지금 문장을 한 번 들려준 뒤 바로 녹음 → 결과 시트
  - 🔁 **Loop**: 지금 문장만 반복 (이전/다음 문장 버튼이 생김)
  - **Speed**: 1× → 0.75× → 0.5×
  - **English** / 💡 **Notes**: 영어 번역 / 문법 해설 켜고 끄기 (브라우저에 기억)
  - ☰ **Lines**: 문장 목록 (누르면 그 문장으로 이동해 반복)
- **결과 시트**: 문장 일치 점수, 들린 문장, 발음 팁, 억양 곡선, 원어민/내 녹음/번갈아 듣기, 다시 하기·다음 문장
- 80% 이상이면 통과 — 하단 진행 바에 초록색으로 표시 (이 브라우저에만 저장)
- **마지막 카드**: 통과한 문장 수 + 피드백 설문 (자동으로 열림)

키보드(데스크톱): `↓/↑` 다음·이전 영상, `Space` 재생, `R` Shadow, `L` Loop, `E` English, `N` Notes, `Esc` 닫기 (입력칸에서 타이핑 중엔 꺼짐)

반복·Shadow 재생 때는 문장 앞 0.15초, 뒤 0.25초를 더 틀어서 말이 잘리지 않게 해요 (`app.js`의 `PAD_START`, `PAD_END`).

---

## 5. 문장 채점 (자모 단위)

`textscore.js`가 받아쓴 문장을 정답과 초성·중성·종성 단위로 비교해요.
- 점수: 맞은 자모 비율 → "빼→때"처럼 첫소리 하나만 달라도 부분 점수. 80% 이상 통과
- 표시: 초록 = 맞음, 노랑 점선 = 일부만 맞음, 빨강 물결 = 못 맞힘
- 팁: 일부만 맞은 글자에서 무엇이 달랐는지 최대 3개 (점수 40% 이상일 때만)

받아쓰기 힌트: 영상별 `vocab`(고유명사·드문 단어 목록)을 OpenAI에 prompt로 넘겨 "빼빼로 → 때대로" 같은 오인식을 줄여요.
정답 문장 전체는 넘기지 않아요 (넘기면 틀리게 말해도 맞게 받아 적을 수 있어서).

안드로이드 Chrome은 녹음(MediaRecorder)과 내장 음성 인식(SpeechRecognition)을 동시에 못 써서, 받아쓰기를 서버로 옮겼어요.

## 6. 억양 곡선

`scoring.js`가 원어민과 내 목소리의 피치를 뽑고, DTW로 말 빠르기를 맞춘 뒤 곡선을 겹쳐 보여줘요.
**숫자 점수는 보여주지 않아요.** 129문장으로 실험해 보니 영상의 배경음악 때문에 피치 추출이 흔들려서,
같은 억양과 다른 문장을 점수로 안정적으로 구분하지 못했어요(영상별 AUC 0.47~0.93, `tools/calibrate_intonation.mjs`).

원어민 피치를 믿을 수 없는 문장(58개)은 `data/lessons.js`에 `pitch: false`가 붙어 있고 곡선 대신 안내 문구가 나와요.
새 영상을 추가하면 `node tools/calibrate_intonation.mjs --write`로 다시 표시해 주세요 (ffmpeg 필요).

## 7. 피드백 (Netlify Forms)

설문: 별점(필수) · 한국어 수준 · 좋았던 영상 · 또 쓸지(Yes/Maybe/No) · 의견.
통과한 문장 수(`passed`), 기기 종류(`device`), 보낸 사람 IP(`ip`, 서버가 기록)가 같이 저장돼요.
답변은 Netlify **Forms → feedback**에서 보고 CSV로 내려받을 수 있어요. 여러 번 보낼 수 있고, 스팸 방지용 숨은 칸(`company`)이 있어요.

---

## 8. 콘텐츠 추가·수정

### 문장 데이터

`data/lessons.js`에 영상별로 들어 있어요. 피드에는 배열 순서대로 나와요.

```js
{ start: 3.5, end: 5.5, ko: "그 전통이 원래 있는 거야?", en: "Is that actually a tradition?", note: "-는 거야?: casual question" }
```

새 영상: `videos/`에 mp4와 썸네일 jpg를 넣고 `LESSONS`에 항목을 추가 → 아래 정렬 도구로 시간 맞추기 → `calibrate_intonation.mjs --write`.

### 영상 (8개, 129문장)

빼빼로 데이(29) · 생일 몰카 라디오(17) · 앤트맨 밈(8) · 남 탓이오(16) · 인디게임사(11) · 결혼 풍습(14) · 스타듀밸리 수액채취기(9) · 산골 염전(25, 원본 앞 61초)
앱용으로 다시 압축했어요(H.264 CRF 28). 피드에서는 지금 영상과 다음 영상만 미리 받아요.

### 문장 시간 정렬 (내 컴퓨터에서)

문장 텍스트는 그대로 두고, 각 문장이 소리의 어디에 있는지 stable-ts로 다시 맞춰요(강제 정렬).

```bash
pip install stable-ts json5        # ffmpeg 필요
python tools/align_timestamps.py --dry-run           # 바뀔 내용만 보기
python tools/align_timestamps.py                     # 반영
python tools/align_timestamps.py --only salt-farm    # 영상 하나만
```

문장마다 앞뒤 1초 안에서만 찾고, 1.5초 넘게 움직이거나 실패하면 기존 시간을 유지해요.

---

## 9. 브라우저 지원

- **Chrome (안드로이드·데스크톱)**: 전부 동작
- **Safari (iOS·macOS)**: 전부 동작 (녹음은 mp4로 서버에 전송)
- **Firefox**: 피드·녹음·억양 동작, 받아쓰기는 서버 배포 환경에서만

## 10. 알려진 한계

- 받아쓰기 모델이 발음을 "듣는" 게 아니라 "받아 적는" 방식이라, 고유명사·빠른 구어체에서 오인식이 남아 있어요 (`vocab` 힌트로 완화).
- 억양은 참고용 곡선이고 점수가 아니에요. 배경음악이 있는 문장은 곡선을 숨겨요.
- 영상 저작권은 원 제작자에게 있어요. 수업 내 사용자 테스트용으로 사용했어요.
