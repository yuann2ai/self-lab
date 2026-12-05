// 선택 기능: OpenAI 호환 게이트웨이(예: safe-router)로 코치 코멘트를 생성한다.
// LLM_BASE_URL 이 없으면 비활성화되고, 리포트는 규칙 기반 엔진만으로 완결된다.

const BASE = process.env.LLM_BASE_URL?.replace(/\/$/, "");
const MODEL = process.env.LLM_MODEL ?? "auto";
const KEY = process.env.LLM_API_KEY;

export async function GET() {
  return Response.json({ enabled: !!BASE });
}

const SYSTEM = `너는 '자아 아키텍처 스캐너'의 커리어·협업 코치다.
사용자의 리포트 요약을 받아 한국어로 5~7문장의 코멘트를 쓴다.
규칙: 운명을 단정하거나 예언하지 않는다. 건강·재물 결과를 약속하지 않는다.
IT/시스템 비유를 가볍게 쓰되, 실천 가능한 행동 2가지를 반드시 포함한다.
명리 해석은 참고 모델이라는 톤을 유지한다.`;

export async function POST(req: Request) {
  if (!BASE) return Response.json({ error: "disabled" }, { status: 404 });
  let summary: unknown;
  try {
    summary = await req.json();
  } catch {
    return Response.json({ error: "bad json" }, { status: 400 });
  }
  const body = JSON.stringify(summary);
  if (body.length > 4000) return Response.json({ error: "too large" }, { status: 413 });

  try {
    const res = await fetch(`${BASE}/v1/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", ...(KEY ? { authorization: `Bearer ${KEY}` } : {}) },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.7,
        max_tokens: 600,
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: `리포트 요약(JSON):\n${body}` },
        ],
      }),
      signal: AbortSignal.timeout(45000),
    });
    if (!res.ok) return Response.json({ error: `upstream ${res.status}` }, { status: 502 });
    const data = await res.json();
    const text: string = data?.choices?.[0]?.message?.content ?? "";
    if (!text) return Response.json({ error: "empty" }, { status: 502 });
    return Response.json({ text });
  } catch {
    return Response.json({ error: "upstream unreachable" }, { status: 502 });
  }
}
