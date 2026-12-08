// 녹음 → 텍스트 (Netlify Function)
//
// 브라우저가 녹음 파일(webm/mp4)을 POST /api/transcribe 로 보내면
// OpenAI 음성 인식 API로 받아쓰기해서 { text } 를 돌려줘요.
//
// Netlify 환경 변수 (Site configuration → Environment variables):
//   OPENAI_API_KEY    : 필수. OpenAI API 키
//   TRANSCRIBE_MODEL  : 선택. 기본 gpt-4o-mini-transcribe
//
// 남이 이 주소로 대량 요청해서 요금을 쓰지 못하게
//   - 같은 사이트에서 온 요청만 받고 (Origin 검사)
//   - 녹음 크기를 제한해요 (문장 하나 길이: 최대 약 1MB)
// 그래도 OpenAI 대시보드에서 월 사용 한도를 꼭 걸어 두세요.

const MAX_BYTES = 1_000_000;
const MIN_BYTES = 1_000;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export default async (req) => {
  const key = process.env.OPENAI_API_KEY;
  // 브라우저로 이 주소를 열면 상태 확인용 정보를 보여줌 (키 값 자체는 절대 안 보여줌)
  if (req.method === "GET") {
    return json({ ok: true, keyConfigured: !!key, model: process.env.TRANSCRIBE_MODEL || "gpt-4o-mini-transcribe" });
  }
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  if (!key) return json({ error: "not_configured" }, 503);

  // 같은 사이트(배포 주소)에서 보낸 요청만 허용
  const origin = req.headers.get("origin");
  const self = new URL(req.url).origin;
  if (origin && origin !== self) return json({ error: "forbidden_origin" }, 403);

  const type = (req.headers.get("content-type") || "audio/webm").split(";")[0].trim();
  if (!type.startsWith("audio/") && !type.startsWith("video/")) return json({ error: "bad_type" }, 415);

  const buf = await req.arrayBuffer();
  if (buf.byteLength > MAX_BYTES) return json({ error: "too_large" }, 413);
  if (buf.byteLength < MIN_BYTES) return json({ text: "" });

  const ext = type.includes("mp4") || type.includes("m4a") || type.includes("aac") ? "mp4"
    : type.includes("ogg") ? "ogg" : type.includes("wav") ? "wav" : "webm";

  const form = new FormData();
  form.append("file", new Blob([buf], { type }), `speech.${ext}`);
  form.append("model", process.env.TRANSCRIBE_MODEL || "gpt-4o-mini-transcribe");
  form.append("language", "ko");
  form.append("response_format", "json");
  // 단어 힌트: 영상에 나오는 고유명사·드문 단어 목록만 받아서 prompt로 넘김.
  // 정답 문장 전체는 주지 않아요: 주면 틀리게 말해도 정답처럼 받아 적을 수 있어서요.
  let hint = "";
  try { hint = decodeURIComponent(req.headers.get("x-hint") || ""); } catch {}
  hint = hint.replace(/[^\p{L}\p{N} ,·-]/gu, "").slice(0, 200).trim();
  if (hint) form.append("prompt", `다음 단어가 나올 수 있어요: ${hint}`);

  let res;
  try {
    res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}` },
      body: form,
      signal: AbortSignal.timeout(20_000),
    });
  } catch (e) {
    return json({ error: "upstream_unreachable" }, 502);
  }
  if (!res.ok) {
    const detail = await res.text();
    console.error("transcription failed", res.status, detail.slice(0, 300));
    // OpenAI 오류 코드만 전달 (예: insufficient_quota = 잔액 부족, invalid_api_key = 키 오류)
    let code = "";
    try { code = JSON.parse(detail).error?.code || JSON.parse(detail).error?.type || ""; } catch {}
    return json({ error: "upstream", status: res.status, code }, 502);
  }
  const data = await res.json();
  return json({ text: (data.text || "").trim() });
};

export const config = { path: "/api/transcribe" };
