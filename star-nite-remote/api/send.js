// Phone -> server: queue one command for the desktop pot.
const { pipeline, authed } = require("./_redis");

const ALLOWED = new Set(["start", "stop", "hide", "top", "frame", "dot", "voice", "text"]);

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (!authed(req, res)) return;
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const cmd = String(body.cmd || "");
    const text = String(body.text || "").trim().slice(0, 500);
    if (!ALLOWED.has(cmd)) return res.status(400).json({ error: "Unknown command" });
    if (cmd === "text" && !text) return res.status(400).json({ error: "Empty message" });

    const [id] = await pipeline([["INCR", "pot:seq"]]);          // unique, increasing id
    await pipeline([
      ["LPUSH", "pot:cmds", JSON.stringify({ id, cmd, text, ts: Date.now() })],
      ["LTRIM", "pot:cmds", "0", "49"],                          // keep the last 50 only
    ]);
    res.json({ ok: true, id });
  } catch (e) {
    res.status(500).json({ error: String((e && e.message) || e) });
  }
};
