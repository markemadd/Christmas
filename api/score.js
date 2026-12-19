// GET  /api/score            -> {state}   (anyone can look at the scoreboard)
// POST /api/score {password,state} -> saves it (only with RESULTS_PASSWORD, same one as the results page)
const crypto = require("crypto");
const redis = require("./_db");

// Compare two strings without leaking where they differ (hash first so lengths match)
function sameSecret(a, b) {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET") {
    const state = await redis.get("score:state");
    return res.status(200).json({ state: state || null });
  }
  if (req.method !== "POST") return res.status(405).json({ error: "GET or POST only" });
  if (!process.env.RESULTS_PASSWORD) return res.status(500).json({ error: "RESULTS_PASSWORD is not set" });

  // Slow down password guessing: after 10 wrong tries everyone waits a minute
  const fails = Number(await redis.get("score:fails")) || 0;
  if (fails >= 10) return res.status(429).json({ error: "too many tries" });

  const { password, state } = req.body || {};
  if (!password || !sameSecret(password, process.env.RESULTS_PASSWORD)) {
    await redis.incr("score:fails");
    await redis.expire("score:fails", 60);
    return res.status(401).json({ error: "wrong password" });
  }
  // Basic shape check so a bad request can't store junk (14 players, small log)
  if (!state || !Array.isArray(state.players) || state.players.length > 40 || JSON.stringify(state).length > 50000) {
    return res.status(400).json({ error: "bad state" });
  }
  await redis.set("score:state", state);
  res.status(200).json({ ok: true });
};
