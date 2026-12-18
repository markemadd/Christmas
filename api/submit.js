// POST /api/submit  body: {answers: [string x TOTAL]}
// Stores only tallies, so nothing links an answer to a person: no IP, no user agent, no timestamp.
// Cost per submission: O(TOTAL) Redis commands, sent in one network round trip.
const redis = require("./_db");
const { NAMES, TOTAL, OPEN, MAX_OPEN_LENGTH } = require("./_config");

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });

  const answers = req.body && req.body.answers;

  // 1. Validate everything before writing anything
  if (!Array.isArray(answers) || answers.length !== TOTAL) return res.status(400).json({ error: "bad shape" });
  for (let i = 0; i < TOTAL; i++) {
    const a = answers[i];
    if (typeof a !== "string") return res.status(400).json({ error: "bad answer" });
    if (i !== OPEN && !NAMES.includes(a)) return res.status(400).json({ error: "unknown name at " + i });
  }

  // 2. Queue all writes and send them together
  const pipe = redis.pipeline();
  for (let i = 0; i < TOTAL; i++) {
    if (i === OPEN) {
      const text = answers[i].trim().slice(0, MAX_OPEN_LENGTH);
      if (text) pipe.rpush("open", text);          // typed answers go in a list
    } else {
      pipe.hincrby("tally:" + i, answers[i], 1);   // +1 for the chosen name on this question
    }
  }
  pipe.incr("count");                              // number of people who finished
  await pipe.exec();

  res.status(200).json({ ok: true });
};
