import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "jsr:@supabase/supabase-js@2.49.8";
import * as kv from "./kv_store.tsx";

const app = new Hono();
const BASE = "/make-server-50d2b6de";

// Request logging (method, path, status only — never bodies or tokens)
app.use("*", logger(console.log));

app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Service-role client lives only on the server. It is used solely to verify
// user access tokens; data access is scoped to the verified user id below.
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

type Vars = { Variables: { uid: string } };

/** Require a valid Supabase user session; exposes the verified user id. */
const requireUser = async (c: any, next: () => Promise<void>) => {
  const token = c.req.header("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return c.json({ error: "Not signed in" }, 401);
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) return c.json({ error: "Session expired. Please sign in again." }, 401);
  c.set("uid", data.user.id);
  await next();
};

// Each user's data lives under a key derived from their verified id only —
// a client can never name another user's record.
const keyFor = (uid: string) => `todo:user:${uid}`;
const MAX_BYTES = 900_000;

app.get(`${BASE}/health`, (c) => c.json({ status: "ok" }));

app.get(`${BASE}/me/data`, requireUser, async (c) => {
  try {
    const rec = await kv.get(keyFor(c.get("uid")));
    return c.json(rec ?? { data: null, updatedAt: 0 });
  } catch (e) {
    console.log("GET /me/data failed:", (e as Error).message);
    return c.json({ error: "Couldn’t load your data. Please try again." }, 500);
  }
});

app.put(`${BASE}/me/data`, requireUser, async (c) => {
  try {
    const raw = await c.req.text();
    if (raw.length > MAX_BYTES) return c.json({ error: "Your data is too large to sync. Try a smaller profile photo." }, 413);
    const body = JSON.parse(raw);
    if (!body || typeof body !== "object" || typeof body.data !== "object" || typeof body.updatedAt !== "number") {
      return c.json({ error: "Invalid sync payload" }, 400);
    }
    const key = keyFor(c.get("uid"));
    const current = await kv.get(key);
    // Last write wins, but never let an older device overwrite newer data.
    if (current && typeof current.updatedAt === "number" && current.updatedAt > body.updatedAt) {
      return c.json({ conflict: true, ...current }, 409);
    }
    const rec = { data: body.data, updatedAt: body.updatedAt };
    await kv.set(key, rec);
    return c.json({ ok: true, updatedAt: rec.updatedAt });
  } catch (e) {
    console.log("PUT /me/data failed:", (e as Error).message);
    return c.json({ error: "Couldn’t save your data. It’s kept on this device and will retry." }, 500);
  }
});

app.delete(`${BASE}/me/data`, requireUser, async (c) => {
  try {
    await kv.del(keyFor(c.get("uid")));
    return c.json({ ok: true });
  } catch (e) {
    console.log("DELETE /me/data failed:", (e as Error).message);
    return c.json({ error: "Couldn’t reset your data. Please try again." }, 500);
  }
});

Deno.serve(app.fetch);
