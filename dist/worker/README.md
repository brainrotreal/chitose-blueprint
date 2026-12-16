# Saku's cloud brain (Cloudflare Worker + Claude)

Replaces the Firebase Cloud Functions in `../functions`, which need the paid Blaze plan. Firebase stays on the free Spark plan for sign-in and Firestore.

| Route | What it does |
|---|---|
| `POST /turn` | One chat turn on Claude Sonnet 5.5 (or Haiku 5.5). Recalls memories, looks up past exercises when it needs to, adds or edits lessons, answers, proposes actions. The app validates and applies them. |
| `POST /voice` | Rephrases an in-app nudge in Saku's voice (Claude Haiku 5.5). |
| `POST /grade` | Marks a writing, eloquence or social exercise, or a rehearsal. The app saves the exercise first and stores the grade with it. |
| `POST /rehearse` | The other person's next line in a rehearsed conversation (Mentor). |
| cron, every 30 min | Runs the app's ImpulseEngine for users with push on, posts the message in the chat and sends an Expo push. Quiet hours 22:00 to 08:00 in the user's time zone. |

In `/turn`, Saku has two read-only tools, `find_past_work` and `read_past_work`. They read the signed-in user's saved exercises in Firestore (`writingSubmissions`, `eloquenceExercises`, `socialObservations`, `cadenceSessions`, `rehearsals`).

It also has `list_lessons`, `read_lesson` and `save_lesson`. Lessons Saku makes or edits are checked against the rules in `Lessons.ts` and saved at `users/{uid}/lessons/{id}`, at most 100 per user. An edited built-in lesson is stored under its own id, so deleting that document brings the original back. The app has a button for it.

Requests need `Authorization: Bearer <Firebase ID token>`. The app uses its offline brain whenever the Worker can't be reached.

The pure Saku code (`SakuPolicy`, `SakuWork`, `Lessons`, `RehearsalScenarios`, `ImpulseEngine`, `SakuText`, `SakuTypes`) is imported straight from `../src/ai/saku`, and the built-in lessons from `../src/modules/catalog.ts`. Redeploy after changing any of them.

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

- 200 Claude calls a day per user (`DAILY_CALL_LIMIT` in `src/saku.ts`), counted in `sakuUsage/{uid}_{day}`. An answer with lookups uses up to 5 of them.
- The free plan allows 50 outgoing requests and 10 ms of CPU per run. The sweep stops before the request limit, which is 5 nudges per run at worst. Each run reads one Firestore document per user, plus the data of users it visits.

## Check it

`npm run typecheck`, `npm test` (runs the built Worker with Google, Claude and Expo faked), `npx wrangler tail` (live logs).
