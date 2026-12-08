// 피드백 제출 (Netlify Function → Netlify Forms)
//
// 브라우저는 자기 공인 IP를 알 수 없어서, 서버에서 IP를 붙여 Netlify Forms로 넘겨요.
// 폼 정의(필드 이름)는 index.html의 <form name="feedback">에 있어요. 거기 `ip` 칸이 있어야 저장돼요.

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export default async (req, context) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  // 같은 사이트에서 온 요청만
  const self = new URL(req.url).origin;
  const origin = req.headers.get("origin");
  if (origin && origin !== self) return json({ error: "forbidden_origin" }, 403);

  const text = await req.text();
  if (text.length > 10_000) return json({ error: "too_large" }, 413);

  const data = new URLSearchParams(text);
  data.set("form-name", "feedback");
  data.set("ip", context?.ip || req.headers.get("x-nf-client-connection-ip") || "");

  // Netlify Forms는 사이트의 아무 경로로나 form-name이 담긴 POST를 받으면 저장해요
  const res = await fetch(self + "/", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: data.toString(),
  });
  if (!res.ok) return json({ error: "forms_failed", status: res.status }, 502);
  return json({ ok: true });
};

export const config = { path: "/api/feedback" };
