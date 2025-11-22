import { Hono } from "hono";
import { generateVoucherCode, nowISO } from "../utils/helpers";

export const storeLead = new Hono<{ Bindings: Env }>();

storeLead.post("/", async (c) => {
  const env = c.env;
  const { businessId, sessionId, name, phone } = await c.req.json();

  if (!businessId || !phone)
    return c.json({ error: "businessId and phone required" }, 400);

  // lead KV
  const leadKey = `lead:${businessId}:${phone}`;
  const leadData = {
    name: name || "Guest",
    phone,
    createdAt: nowISO(),
    sessionId,
  };
  await env.LEADS_KV.put(leadKey, JSON.stringify(leadData));

  // generate voucher
  const voucherCode = generateVoucherCode();
  const voucherKey = `voucher:${businessId}:${voucherCode}`;

  const voucherData = {
    issuedAt: nowISO(),
    used: false,
    usedAt: null,
  };
  await env.VOUCHERS_KV.put(voucherKey, JSON.stringify(voucherData));

  // attach voucher to lead
  await env.LEADS_KV.put(
    leadKey,
    JSON.stringify({ ...leadData, voucherCode })
  );

  return c.json({ ok: true, voucherCode });
});
