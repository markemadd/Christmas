# Christmas confessions

Static page (`public/index.html`) plus two Vercel functions:

- `api/submit.js` stores one person's answers as tallies (no names, IPs or timestamps).
- `api/results.js` returns the totals, but only with the results password.

## Deploy (about 5 minutes)

1. Push this folder to a GitHub repo.
2. On vercel.com: **Add New > Project**, import the repo, keep the defaults, **Deploy**.
3. In the project: **Storage > Create Database > Upstash for Redis** (free plan), connect it to the project. This adds the database variables for you.
4. In **Settings > Environment Variables** add `RESULTS_PASSWORD` with a long password only you know.
5. **Deployments > Redeploy** so the variables take effect.
6. Send friends the project URL. Tap "Show results (Mark only)" and enter your password to see totals.

## Changing questions

Edit `QUESTIONS` in `public/index.html`. If the number of questions, the names, or the typed question's position change, update `api/_config.js` too.
Changing questions after people have answered mixes up old tallies, so reset first: in the Upstash console run `FLUSHDB`.

## Notes

- Anonymous: the server never stores who answered. A device can submit twice only by clearing its browser data.
- Results are never cached and are behind the password check on the server.
