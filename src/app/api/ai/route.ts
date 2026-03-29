import { NextResponse } from "next/server";

const SYSTEM =
  "You are a helpful TTRPG game master assistant. Answer questions about tabletop RPG mechanics, rulings, and creative prompts. Do not reference any specific campaign or private notes; keep answers general.";

export async function POST(req: Request) {
  const key = process.env.SILICONFLOW_API_KEY;
  const base =
    process.env.SILICONFLOW_API_BASE ?? "https://api.siliconflow.cn/v1";
  const model =
    process.env.SILICONFLOW_MODEL ?? "Qwen/Qwen2.5-7B-Instruct";

  if (!key) {
    return NextResponse.json(
      {
        error:
          "SILICONFLOW_API_KEY is not set. Add it to .env.local to enable Yes, And.",
      },
      { status: 503 },
    );
  }

  let body: { messages?: { role: string; content: string }[] };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const messages = body.messages ?? [];
  const res = await fetch(`${base.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "system", content: SYSTEM }, ...messages],
      temperature: 0.7,
    }),
  });

  if (!res.ok) {
    const t = await res.text();
    return NextResponse.json(
      { error: "SiliconFlow error", detail: t },
      { status: 502 },
    );
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content ?? "";
  return NextResponse.json({ content });
}
