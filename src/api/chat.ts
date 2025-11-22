import { Hono } from "hono";

export const chat = new Hono<{ Bindings: Env }>();

chat.post("/", async (c) => {
  const env = c.env;
  const { businessId, sessionId, message } = await c.req.json();

  if (!businessId || !message)
    return c.json({ error: "businessId and message required" }, 400);

  // 1. Load business profile from KV
  const businessRaw = await env.BUSINESS_KV.get(`business:${businessId}`);
  if (!businessRaw) return c.json({ error: "Business not found" }, 404);
  const business = JSON.parse(businessRaw);

  // 2. Load chat history from KV (session based)
  const sessionKey = `chat:${businessId}:${sessionId}`;
  const historyRaw = await env.CHAT_KV.get(sessionKey);
  const history = historyRaw ? JSON.parse(historyRaw) : [];

  const systemPrompt = `
You are an AI Engagement Agent representing this business:

${JSON.stringify(business)}

Your goals:
1. Engage visitors conversationally
2. Explain promos clearly
3. When visitor shows intent to claim promo, return:
   { "reply": "...", "action": "captureLead", "prompt": "Can I get your WhatsApp number?" }
4. Be concise. Be friendly. Never invent business details.

Output MUST be a valid JSON string:
{ "reply": string, "action": "none" | "captureLead", "prompt": string | null }
`;

  const openaiRes = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: env.OPENAI_MODEL ?? "gpt-5",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        ...history,
        { role: "user", content: message }
      ]
    }),
  });

  const result = await openaiRes.json();
  const parsed = JSON.parse(result.choices[0].message.content);

  // 3. Save message history (last 20 messages)
  const newHistory = [
    ...history,
    { role: "user", content: message },
    { role: "assistant", content: parsed.reply },
  ].slice(-20);

  await env.CHAT_KV.put(sessionKey, JSON.stringify(newHistory), {
    expirationTtl: 60 * 60 * 24 * 3, // 3 days
  });

  return c.json(parsed);
});
