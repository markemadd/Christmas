// POST /api/results  body: {password}
// Returns the totals only if the password matches RESULTS_PASSWORD (set in Vercel, never in the code).
const crypto = require("crypto");
const redis = require("./_db");
const { TOTAL, OPEN } = require("./_config");

// Compare two strings without leaking where they differ (hash first so lengths match)
function sameSecret(a, b) {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (!process.env.RESULTS_PASSWORD) return res.status(500).json({ error: "RESULTS_PASSWORD is not set" });

  // 1. Slow down password guessing: after 10 wrong tries, everyone waits a minute
  const fails = Number(await redis.get("fails")) || 0;
  if (fails >= 10) return res.status(429).json({ error: "too many tries" });

  // 2. Check the password
  const password = req.body && req.body.password;
  if (!password || !sameSecret(password, process.env.RESULTS_PASSWORD)) {
    await redis.incr("fails");
    await redis.expire("fails", 60);
    return res.status(401).json({ error: "wrong password" });
  }

  // 3. Read every tally in one round trip, O(TOTAL)
  const pipe = redis.pipeline();
  for (let i = 0; i < TOTAL; i++) {
    if (i !== OPEN) pipe.hgetall("tally:" + i);
  }
  pipe.lrange("open", 0, -1);
  pipe.get("count");
  const out = await pipe.exec();

  // 4. Put the results back under their question numbers
  const tallies = {};
  let k = 0;
  for (let i = 0; i < TOTAL; i++) {
    if (i !== OPEN) tallies[i] = out[k++] || {};
  }
  const open = out[k++] || [];
  const count = Number(out[k]) || 0;

  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({ count, tallies, open });
};
