// GET /api/reveal -> the same totals as /api/results, with NO password.
// Used by the reveal show. Anyone who knows this address can read the results.
const readTallies = require("./_tallies");

module.exports = async (req, res) => {
  if (req.method !== "GET") return res.status(405).json({ error: "GET only" });
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json(await readTallies());
};
