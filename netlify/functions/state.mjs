import { getStore } from "@netlify/blobs";

// One JSON document holds the whole app state: { rev, updatedAt, state }.
// GET  /api/state  -> returns the document
// PUT  /api/state  -> body { baseRev, state }; rejected with 409 if baseRev is stale

const KEY = "doc";

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

export default async (req) => {
  // Optional protection: set APP_PASSPHRASE in Netlify environment variables.
  const passphrase = process.env.APP_PASSPHRASE;
  if (passphrase && req.headers.get("x-passphrase") !== passphrase) {
    return json({ error: "unauthorized" }, 401);
  }

  const store = getStore({ name: "prep-planner", consistency: "strong" });
  const current = (await store.get(KEY, { type: "json" })) || { rev: 0, state: null };

  if (req.method === "GET") {
    return json(current);
  }

  if (req.method === "PUT") {
    let body;
    try {
      body = await req.json();
    } catch {
      return json({ error: "invalid JSON" }, 400);
    }
    if (!body || typeof body.state !== "object" || body.state === null) {
      return json({ error: "missing state" }, 400);
    }
    if (body.baseRev !== current.rev) {
      return json({ error: "conflict", ...current }, 409);
    }
    const next = {
      rev: current.rev + 1,
      updatedAt: new Date().toISOString(),
      state: body.state,
    };
    await store.setJSON(KEY, next);
    return json({ rev: next.rev, updatedAt: next.updatedAt });
  }

  return json({ error: "method not allowed" }, 405);
};

export const config = { path: "/api/state" };
