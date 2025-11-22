import { Hono } from "hono";
import { serveStatic } from "hono/cloudflare-workers";
import { chat } from "./api/chat";
import { storeLead } from "./api/storeLead";

const app = new Hono();

// ✅ serve /public/embed.js at /embed.js
app.get("/embed.js", serveStatic({ path: "./public/embed.js" }));

// ✅ API routes
app.route("/api/chat", chat);
app.route("/api/storeLead", storeLead);

// ✅ Health check
app.get("/", (c) => c.text("PromoHubAI Engage Engine ready ✅"));

export default app;
