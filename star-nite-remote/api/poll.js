// Desktop -> server (every second): "give me commands newer than ?after=<id>".
// Without ?after it only returns the current id, so old commands are never replayed.
// Optional ?status=&mode=&top=&hidden= are stored so the phone can show them.
const { pipeline, authed } = require("./_redis");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (!authed(req, res)) return;
  try {
    const q = req.query || {};
    const batch = [["GET", "pot:seq"], ["LRANGE", "pot:cmds", "0", "49"]];
    if (q.status !== undefined) {
      const st = {
        status: String(q.status).slice(0, 80),
        mode: String(q.mode || "").slice(0, 20),
        top: q.top === "1",
        hidden: q.hidden === "1",
        ts: Date.now(),
      };
      batch.push(["SET", "pot:status", JSON.stringify(st), "EX", "20"]);
    }
    const [seq, list] = await pipeline(batch);

    let cmds = [];
    if (q.after !== undefined && q.after !== "") {
      const after = Number(q.after);
      cmds = (list || [])
        .map((s) => JSON.parse(s))
        .filter((c) => c.id > after)
        .sort((a, b) => a.id - b.id);
    }
    res.json({ now: Date.now(), seq: Number(seq || 0), cmds });
  } catch (e) {
    res.status(500).json({ error: String((e && e.message) || e) });
  }
};
