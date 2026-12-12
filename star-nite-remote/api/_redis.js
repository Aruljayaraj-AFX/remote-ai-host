// Shared helpers: Upstash Redis (REST) + key check. Files starting with "_" are not routes.
const crypto = require("crypto");

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

async function pipeline(cmds) {
  const r = await fetch(`${URL_}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmds),
  });
  if (!r.ok) throw new Error(`redis ${r.status}`);
  const out = await r.json();
  return out.map((x) => {
    if (x.error) throw new Error(x.error);
    return x.result;
  });
}

function authed(req, res) {
  const expected = process.env.POT_KEY;
  if (!expected || !URL_ || !TOKEN) {
    res.status(500).json({ error: "Server not configured: set POT_KEY and connect Upstash Redis" });
    return false;
  }
  const given = String(req.headers["x-pot-key"] || (req.query && req.query.key) || "");
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    res.status(401).json({ error: "Wrong key" });
    return false;
  }
  return true;
}

module.exports = { pipeline, authed };
