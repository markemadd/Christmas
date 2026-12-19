// Reads every tally in one round trip, O(TOTAL). Shared by the results page and the reveal page.
const redis = require("./_db");
const { TOTAL, OPEN } = require("./_config");

module.exports = async function readTallies() {
  const pipe = redis.pipeline();
  for (let i = 0; i < TOTAL; i++) {
    if (i !== OPEN) pipe.hgetall("tally:" + i);
  }
  pipe.lrange("open", 0, -1);
  pipe.get("count");
  const out = await pipe.exec();

  // Put the results back under their question numbers
  const tallies = {};
  let k = 0;
  for (let i = 0; i < TOTAL; i++) {
    if (i !== OPEN) tallies[i] = out[k++] || {};
  }
  const open = out[k++] || [];
  const count = Number(out[k]) || 0;
  return { count, tallies, open };
};
