# 1 min Korean (1분 한국어) · 숏폼 쉐도잉 (프로토타입)

한국어 학습자가 1분짜리 숏폼 영상으로 쉐도잉을 연습하는 웹앱 프로토타입입니다.
SWAI비즈니스응용설계 과제용입니다.

## 화면 구성 (숏폼 피드)

사용자가 외국인 학습자라서 **연습할 한국어 문장과 영상 제목만 한국어**이고, 버튼·안내 문구·문법 메모·영상 설명은 모두 영어예요.

- **세로 전체화면 피드**: 영상이 숏폼처럼 계속 재생되고, 아래로 스와이프하면 다음 영상으로 넘어가요.
- **자막**: 지금 나오는 문장이 하단에 뜸
- **오른쪽 버튼**
  - 🎙 **Shadow** (따라하기): 지금 문장을 원어민으로 한 번 들려준 뒤 바로 녹음 → 결과 시트
  - 🔁 **Loop** (반복): 지금 문장만 반복 (반복 중에는 이전/다음 문장 버튼이 생김)
  - **Speed** (속도): 1× → 0.75× → 0.5×
  - **English**: 영어 번역 보기
  - 💡 **Notes**: 문법 해설 보기 (English와 Notes 켜짐 상태는 브라우저에 기억돼요)
  - ☰ **Lines** (문장 목록): 문장 목록 시트 (누르면 그 문장으로 이동해서 반복)
- **결과 시트**: 문장 일치(음성 인식 + 글자 단위 비교), 억양 유사도(피치 곡선), 원어민/내 녹음/번갈아 듣기, 다시 하기
- 문장 일치 80% 이상이면 하단 진행 바에 초록색으로 표시돼요 (이 브라우저에만 저장).
- 영상을 탭하면 일시정지/재생

키보드(데스크톱): `↓/↑` 다음·이전 영상, `Space` 재생, `R` 따라하기, `L` 반복, `E` 번역, `N` 해설, `Esc` 닫기

## 쓰는 API (모두 브라우저 내장, 서버 없음)

| 기능 | API |
|---|---|
| 구간 반복·속도 | `HTMLVideoElement` (`currentTime`, `playbackRate`) |
| 지금 보이는 영상만 재생 | `IntersectionObserver` + CSS scroll-snap |
| 녹음 | `getUserMedia` + `MediaRecorder` |
| 음성 → 텍스트 | Web Speech API `SpeechRecognition` (`ko-KR`) |
| 억양(피치) 분석 | Web Audio API `decodeAudioData` + 직접 구현한 YIN 피치 추적 |

## 실행

마이크는 `https://` 또는 `localhost`에서만 켜져요. 영상은 처음에 통째로 받아 blob으로 재생하기 때문에 간단한 로컬 서버에서도 문장 이동이 잘 돼요.

```bash
python3 -m http.server 8000
# → http://localhost:8000
```

친구들에게 링크로 뿌리려면 정적 호스팅에 올리면 됩니다.

- **Vercel / Netlify**: 이 레포를 연결하면 빌드 설정 없이 바로 배포됩니다 (비공개 레포도 무료).
- **GitHub Pages**: 레포를 공개로 바꾸거나 유료 플랜이 필요해요.

## 브라우저 지원

- **Chrome (데스크톱·안드로이드)**: 전부 동작. 음성 인식은 Google 서버를 거치므로 인터넷이 필요합니다.
- **Safari (iOS·macOS)**: 녹음·억양 비교 동작, 음성 인식은 버전에 따라 다름.
- **Firefox**: 음성 인식 미지원 → 녹음과 억양 비교만 됩니다.

## 문장 데이터 고치기

`data/lessons.js`에 영상별 문장이 있어요. `start`/`end`(초)만 고치면 됩니다.

```js
{ start: 3.5, end: 5.5, ko: "그 전통이 원래 있는 거야?", en: "Is that actually a tradition?", note: "-는 거야?: 반말 질문" }
```

현재 타임스탬프는 영상 화면 자막이 바뀌는 시점을 0.5초 간격 프레임으로 확인해서 만든 것이라
소리와 0.2~0.5초 정도 어긋날 수 있어요. 새 영상을 추가할 때는 `videos/`에 mp4와 썸네일 jpg를 넣고
`LESSONS` 배열에 항목을 하나 더 쓰면 됩니다.

## 들어 있는 영상 (8개, 128문장)

빼빼로 데이(28) · 생일 몰카 라디오(19) · 앤트맨 밈(8) · 남 탓이오(16) · 인디게임사(10) · 결혼 풍습(13) · 스타듀밸리 수액채취기(9) · 산골 염전(25, 원본 2분 51초 중 앞 61초만 사용)

영상은 앱용으로 다시 압축했어요(H.264 CRF 28). 피드에서는 지금 영상과 다음 영상만 미리 받아요.

## 타임스탬프 정밀 정렬 (내 컴퓨터에서)

`data/lessons.js`의 정답 문장을 기준으로, 각 문장이 소리의 어디에 있는지 stable-ts로 다시 맞춰요(강제 정렬).

```bash
pip install stable-ts json5        # ffmpeg도 필요 (Mac: brew install ffmpeg)
python tools/align_timestamps.py --dry-run           # 바뀔 내용만 보기
python tools/align_timestamps.py                     # 반영
python tools/align_timestamps.py --only salt-farm    # 영상 하나만
python tools/align_timestamps.py --model medium      # 더 정확, 더 느림
```

- 문장마다 앞뒤 1초 안에서만 찾아요. 1.5초 넘게 움직이거나 정렬에 실패하면 기존 시간을 그대로 두고 ⚠로 알려줘요.
- 숫자만 바뀌고 문장·번역·해설은 그대로예요. 끝나면 `git diff data/lessons.js`로 확인하세요.

앱은 반복·따라하기 재생 때 문장 앞 0.15초, 뒤 0.25초를 더 틀어서 말이 잘리지 않게 해요. 이웃 문장과 붙어 있으면 그 문장으로 넘어가기 전에 멈춰요. 값은 `app.js`의 `PAD_START`, `PAD_END`예요.

## 받아쓰기 서버 (Netlify Function)

녹음은 브라우저가 하고, 받아쓰기는 `netlify/functions/transcribe.mjs`가 OpenAI 음성 인식 API로 해요.
안드로이드 Chrome은 녹음과 브라우저 내장 음성 인식을 동시에 못 써서, 내장 인식은 데스크톱에서만 예비로 써요.

Netlify → Site configuration → Environment variables:

| 이름 | 값 |
|---|---|
| `OPENAI_API_KEY` | OpenAI API 키 (필수) |
| `TRANSCRIBE_MODEL` | 선택, 기본 `gpt-4o-mini-transcribe` |

- 같은 사이트에서 온 요청만 받고, 녹음은 1MB까지만 받아요. 그래도 OpenAI 대시보드에서 월 사용 한도를 걸어 두세요.
- 로컬(`python3 -m http.server`)에서는 서버가 없어서 데스크톱 Chrome 내장 인식만 동작해요.

## 문장 채점 (자모 단위)

`textscore.js`가 받아쓴 문장을 정답과 초성·중성·종성 단위로 비교해요.
- 점수: 맞은 자모 비율이라 "빼→때"처럼 첫소리 하나만 달라도 부분 점수를 줘요. 80% 이상이면 통과(✓).
- 표시: 초록 = 맞음, 노랑 점선 = 일부만 맞음, 빨강 물결 = 못 맞힘
- 팁: 일부만 맞은 글자에서 무엇이 달랐는지 최대 3개 (점수 40% 이상일 때만)

받아쓰기 힌트: `data/lessons.js`의 영상별 `vocab`(고유명사·드문 단어)을 OpenAI에 prompt로 넘겨서
"빼빼로 → 때대로" 같은 오인식을 줄여요. 정답 문장 전체는 넘기지 않아요(틀려도 맞게 받아 적을 수 있어서).

## 억양 곡선

`scoring.js`가 원어민과 내 목소리의 피치를 뽑아, DTW로 말 빠르기를 맞춘 뒤 곡선을 겹쳐 보여줘요.
숫자 점수는 보여주지 않아요. 영상 소리(배경음악 등) 때문에 피치 추출이 흔들려서, 실험해 보니
같은 문장과 다른 문장을 점수로 안정적으로 가르지 못했거든요(`tools/calibrate_intonation.mjs`).

원어민 피치를 믿을 수 없는 문장은 `data/lessons.js`에 `pitch: false`가 붙어 있고 곡선을 숨겨요.
새 영상을 추가하면 `node tools/calibrate_intonation.mjs --write`로 다시 표시해 주세요 (ffmpeg 필요).

## 피드백 (Netlify Forms)

마지막 카드의 **Share feedback**을 누르면 설문 시트가 열려요 (별점·한국어 수준·좋았던 영상·재사용 의사·의견).
통과한 문장 수(`passed`)와 기기 종류(`device`)는 자동으로 같이 저장돼요.

- 처음 한 번: Netlify → 사이트 → **Forms → Enable form detection**을 켜고 다시 배포해야 폼이 잡혀요.
- 답변 보기: Netlify → **Forms → feedback**. 새 답변이 오면 메일로 받도록 설정할 수도 있어요.
- 제출은 `netlify/functions/feedback.mjs`를 거쳐요. 서버가 보낸 사람의 IP(`ip`)를 붙여서 Netlify Forms에 저장해요.
- 여러 번 보낼 수 있어요. 중복·스팸은 IP와 숨은 칸(`company`)으로 걸러 보세요. 설문 아래에 IP를 저장한다는 안내가 있어요.

## 알려진 한계

- 억양 유사도는 대략적인 지표예요. 배경음악이 큰 구간(예: 풍습 영상 2번 문장)은 원어민 피치를 못 뽑아서 `–`로 나옵니다.
- 영상 저작권은 원 제작자에게 있어요. 수업 내 사용자 테스트용으로만 쓰고, 공개 배포 전에는 허락을 받거나 직접 찍은 영상으로 바꿔야 합니다.
