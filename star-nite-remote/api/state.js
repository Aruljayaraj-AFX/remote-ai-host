// Phone page reads this to show "online / listening / thinking ...".
const { pipeline, authed } = require("./_redis");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (!authed(req, res)) return;
  try {
    const [raw] = await pipeline([["GET", "pot:status"]]);
    const st = raw ? JSON.parse(raw) : null;
    const online = !!st && Date.now() - st.ts < 15000;
    res.json({ online, ...(online ? st : {}) });
  } catch (e) {
    res.status(500).json({ error: String((e && e.message) || e) });
  }
};
