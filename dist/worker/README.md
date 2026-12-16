# Saku's cloud brain (Cloudflare Worker + Claude)

Replaces the Firebase Cloud Functions in `../functions`, which need the paid Blaze plan. Firebase stays on the free Spark plan for sign-in and Firestore.

| Route | What it does |
|---|---|
| `POST /turn` | One chat turn on Claude Sonnet 5.5 (or Haiku 5.5). Recalls memories, answers, proposes actions. The app validates and applies them. |
| `POST /voice` | Rephrases an in-app nudge in Saku's voice (Claude Haiku 5.5). |
| cron, every 30 min | Runs the app's ImpulseEngine for users with push on, posts the message in the chat and sends an Expo push. Quiet hours 22:00 to 08:00 in the user's time zone. |

Requests need `Authorization: Bearer <Firebase ID token>`. The app uses its offline brain whenever the Worker can't be reached.

The pure Saku code (`SakuPolicy`, `ImpulseEngine`, `SakuText`, `SakuTypes`) is imported straight from `../src/ai/saku`, so redeploy after changing it.

## Deploy (from `dist/worker`)

```powershell
npm install
npx wrangler login
npx wrangler deploy
npx wrangler secret put ANTHROPIC_API_KEY
Get-Content "$HOME\Downloads\<key file>.json" -Raw | npx wrangler secret put FIREBASE_SERVICE_ACCOUNT
```

The key file comes from Firebase console > Project settings > Service accounts > Generate new private key. It gives full access to the Firebase project: delete it after this step and never commit it.

`wrangler deploy` prints the Worker's URL. Put it in `../app.json` under `expo.extra.sakuUrl` and restart Expo.

## Limits

- 200 Claude calls a day per user (`DAILY_CALL_LIMIT` in `src/saku.ts`), counted in `sakuUsage/{uid}_{day}`.
- The free plan allows 50 outgoing requests and 10 ms of CPU per run. The sweep stops before the request limit, which is 5 nudges per run at worst. Each run reads one Firestore document per user, plus the data of users it visits.

## Check it

`npm run typecheck`, `npm test` (runs the built Worker with Google, Claude and Expo faked), `npx wrangler tail` (live logs).
