// Runs the built Worker in workerd with Google, Firestore, Claude and Expo faked.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, beforeEach, test } from "node:test";
import { exportJWK, exportPKCS8, generateKeyPair, SignJWT } from "jose";
import { convertV4MiniflareOptions, Miniflare, Response } from "miniflare";

const PROJECT = "chitoseblueprint";
const ROOT = `projects/${PROJECT}/databases/(default)/documents`;
const google = await generateKeyPair("RS256", { extractable: true });
const stranger = await generateKeyPair("RS256", { extractable: true });
const jwk = { ...(await exportJWK(google.publicKey)), kid: "k1", alg: "RS256", use: "sig" };

let mf, calls, quota, states, intents, settings, claudeStatus, pushError;
const doc = (path, fields) => ({ name: `${ROOT}/${path}`, fields });
const s = (stringValue) => ({ stringValue });
const i = (n) => ({ integerValue: String(n) });

async function outbound(req) {
  const url = new URL(req.url);
  const text = await req.text();
  const json = () => JSON.parse(text);
  calls.push({ url: url.href, auth: req.headers.get("authorization"), text });
  if (url.href.includes("/service_accounts/v1/jwk/")) return Response.json({ keys: [jwk] });
  if (url.hostname === "oauth2.googleapis.com") return Response.json({ access_token: "ya29.fake", expires_in: 3600 });
  if (url.hostname === "exp.host")
    return Response.json({ data: pushError ? { status: "error", details: { error: pushError } } : { status: "ok" } });
  if (url.hostname === "api.anthropic.com") {
    if (claudeStatus !== 200) return Response.json({ type: "error", error: { type: "api_error", message: "x" } }, { status: claudeStatus });
    const body = json();
    const out = body.output_config.format
      ? JSON.stringify({ reply: "Do it now.", actions: [{ type: "suggest_route", route: "Writing", label: "Go" }, { type: "bogus" }] })
      : "Voiced nudge.";
    return Response.json({
      id: "msg_1", type: "message", role: "assistant", model: body.model, stop_reason: "end_turn", stop_sequence: null,
      content: [{ type: "text", text: out }], usage: { input_tokens: 10, output_tokens: 5 },
    });
  }
  if (url.hostname === "firestore.googleapis.com") {
    const body = json();
    if (url.pathname.endsWith(":commit"))
      return Response.json({
        writeResults: body.writes.map((w) =>
          w.updateTransforms?.[0].increment ? { transformResults: [i(++quota)] } : { transformResults: w.updateTransforms?.map(() => ({ timestampValue: "2026-01-01T00:00:00Z" })) }
        ),
      });
    if (url.pathname.endsWith(":batchGet"))
      return Response.json(body.documents.map((name) => (name.endsWith("settings/main") && settings ? { found: { name, fields: settings } } : { missing: name })));
    const from = body.structuredQuery.from[0].collectionId;
    if (from === "sakuState") return Response.json(states.length ? states.map((document) => ({ document })) : [{ readTime: "x" }]);
    if (from === "sakuIntents") return Response.json(intents.map((document) => ({ document })));
    if (from === "sakuMemories")
      return Response.json([{ document: doc("users/u1/sakuMemories/m1", { text: s("give a toast"), kind: s("goal"), importance: i(4), createdAt: i(1), lastSeenAt: i(Date.now()), hits: i(0) }) }]);
    return Response.json([{ readTime: "x" }]);
  }
  throw new Error(`unexpected request to ${url.href}`);
}

before(async () => {
  mf = new Miniflare(convertV4MiniflareOptions({
    modules: true,
    script: readFileSync(new URL("../.test-build/index.js", import.meta.url), "utf8"),
    compatibilityDate: "2026-12-01",
    bindings: {
      FIREBASE_PROJECT_ID: PROJECT,
      ANTHROPIC_API_KEY: "test-key",
      FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ client_email: "sa@x.iam.gserviceaccount.com", private_key: await exportPKCS8(google.privateKey) }),
    },
    outboundService: outbound,
  }));
});
after(() => mf.dispose());
beforeEach(() => {
  calls = [];
  quota = 0;
  states = [];
  intents = [];
  settings = null;
  claudeStatus = 200;
  pushError = null;
});

function idToken({ key = google.privateKey, aud = PROJECT, iss = `https://securetoken.google.com/${PROJECT}`, exp = "1h", sub = "u1" } = {}) {
  return new SignJWT({ auth_time: Math.floor(Date.now() / 1000) - 10 })
    .setProtectedHeader({ alg: "RS256", kid: "k1" }).setIssuedAt().setSubject(sub).setAudience(aud).setIssuer(iss).setExpirationTime(exp).sign(key);
}
const post = async (path, body, token) =>
  mf.dispatchFetch(`http://saku${path}`, {
    method: "POST",
    headers: token === null ? {} : { Authorization: `Bearer ${token ?? (await idToken())}` },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
const hits = (host) => calls.filter((c) => new URL(c.url).hostname === host);
const commits = () => calls.filter((c) => c.url.endsWith(":commit")).map((c) => JSON.parse(c.text).writes);

test("turn answers, drops invalid actions, reads only the token's user", async () => {
  const res = await post("/turn", { text: "help me write", uid: "victim", history: [{ role: "saku", text: "hi" }], model: "claude-haiku-5-5" });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), {
    reply: "Do it now.", actions: [{ type: "suggest_route", route: "Writing", label: "Go" }], model: "claude-haiku-5-5",
  });
  assert.ok(!calls.some((c) => c.url.includes("victim") || (c.url.includes("firestore") && c.text.includes("victim"))));
  const [claude] = hits("api.anthropic.com");
  assert.equal(claude.auth, "Bearer test-key");
  const sent = JSON.parse(claude.text);
  assert.equal(sent.messages.length, 1);
  assert.match(sent.system[1].text, /give a toast/);
  assert.equal(sent.fallbacks, undefined);
});

test("unknown models fall back to Sonnet with server-side fallback", async () => {
  await post("/turn", { text: "hi", model: "claude-opus-5-5" });
  const sent = JSON.parse(hits("api.anthropic.com")[0].text);
  assert.equal(sent.model, "claude-sonnet-5-5");
  assert.equal(sent.fallbacks, "default");
});

test("bad tokens never reach Firestore or Claude", async () => {
  const bad = [
    null, "garbage",
    await idToken({ key: stranger.privateKey }),
    await idToken({ aud: "other-project" }),
    await idToken({ iss: "https://securetoken.google.com/other-project" }),
    await idToken({ exp: Math.floor(Date.now() / 1000) - 100 }),
    await idToken({ sub: "" }),
  ];
  for (const t of bad) assert.equal((await post("/turn", { text: "hi" }, t)).status, 401);
  assert.equal(hits("firestore.googleapis.com").length + hits("api.anthropic.com").length, 0);
});

test("the daily cap allows call 200 and stops call 201", async () => {
  quota = 199;
  assert.equal((await post("/turn", { text: "hi" })).status, 200);
  assert.equal((await post("/turn", { text: "hi" })).status, 429);
  assert.equal((await post("/voice", { why: "x", text: "y" })).status, 429);
  assert.equal(hits("api.anthropic.com").length, 1);
});

test("bad input, unknown paths, CORS and Claude outages", async () => {
  assert.equal((await post("/turn", { text: " " })).status, 400);
  assert.equal((await post("/turn", "not json")).status, 400);
  assert.equal((await post("/turn", { text: "x".repeat(200_000) })).status, 413);
  assert.equal((await post("/constructor", {})).status, 404);
  assert.equal((await mf.dispatchFetch("http://saku/turn")).status, 405);
  const pre = await mf.dispatchFetch("http://saku/turn", { method: "OPTIONS" });
  assert.equal(pre.status, 204);
  assert.match(pre.headers.get("access-control-allow-headers"), /Authorization/);
  claudeStatus = 400;
  const down = await post("/turn", { text: "hi" });
  assert.equal(down.status, 503);
  assert.equal(down.headers.get("access-control-allow-origin"), "*");
});

test("voice rephrases", async () => {
  const res = await post("/voice", { why: "streak", text: "Draft" });
  assert.deepEqual(await res.json(), { text: "Voiced nudge." });
});

// ---- sweep. tzOffsetMin is chosen so the user's local hour is fixed whatever time the test runs.
const offsetFor = (hour) => (new Date().getUTCHours() - hour) * 60;
const state = (uid, hour, extra = {}) =>
  doc(`users/${uid}/sakuState/main`, { pushEnabled: { booleanValue: true }, pushToken: s("ExponentPushToken[x]"), tzOffsetMin: i(offsetFor(hour)), ...extra });
const dueIntent = () =>
  doc("users/u1/sakuIntents/i1", { kind: s("follow_up"), message: s("How did it go?"), reason: s("event"), dueAt: i(1), status: s("pending"), route: s("Chatbot") });
const runCron = async () => {
  const w = await mf.getWorker();
  assert.equal((await w.scheduled({ cron: "*/30 * * * *" })).outcome, "ok");
};

test("sweep posts the message, marks the follow-up and pushes", async () => {
  states = [state("u1", 12)];
  intents = [dueIntent()];
  await runCron();
  const [, writes] = commits();
  const by = (part) => writes.find((w) => w.update.name.includes(part));
  assert.equal(by("/messages/").update.fields.text.stringValue, "Voiced nudge.");
  assert.deepEqual(by("/messages/").updateTransforms, [{ fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" }]);
  assert.deepEqual(by("/sakuIntents/i1").updateMask.fieldPaths, ["status"]);
  assert.equal(by("/sakuState/main").update.fields.pendingNudge.mapValue.fields.kind.stringValue, "due_intent");
  assert.ok(!by("/sakuState/main").updateMask.fieldPaths.includes("pushToken"));
  assert.ok(by("/behaviorLogs/").update.fields.timestamp.timestampValue);
  const push = JSON.parse(hits("exp.host")[0].text);
  assert.deepEqual([push.to, push.body, push.data.route], ["ExponentPushToken[x]", "Voiced nudge.", "Chatbot"]);
});

test("sweep stays quiet at night, with a pending nudge, with push off, or when proactive is off", async () => {
  intents = [dueIntent()];
  states = [
    state("night1", 22), state("night2", 7),
    state("pending", 12, { pendingNudge: { mapValue: { fields: { id: s("x") } } } }),
    state("off", 12, { pushEnabled: { booleanValue: false } }),
  ];
  await runCron();
  assert.equal(hits("firestore.googleapis.com").length, 1);
  states = [state("u1", 12)];
  settings = { sakuProactive: { booleanValue: false } };
  await runCron();
  assert.equal(hits("exp.host").length + hits("api.anthropic.com").length, 0);
});

test("sweep uses the template when Claude fails, without retrying, and for the offline brain", async () => {
  states = [state("u1", 12)];
  intents = [dueIntent()];
  claudeStatus = 500;
  await runCron();
  assert.equal(hits("api.anthropic.com").length, 1);
  assert.equal(JSON.parse(hits("exp.host")[0].text).body, "How did it go?");
  settings = { aiProvider: s("local") };
  await runCron();
  assert.equal(hits("api.anthropic.com").length, 1);
  assert.equal(hits("exp.host").length, 2);
});

test("sweep drops dead push tokens and stays under 50 requests with many users", async () => {
  states = Array.from({ length: 30 }, (_, n) => state(`u${n}`, 12));
  intents = [dueIntent()];
  pushError = "DeviceNotRegistered";
  await runCron();
  assert.ok(calls.length <= 50, `${calls.length} requests`);
  assert.equal(hits("exp.host").length, 5);
  assert.deepEqual(commits().at(-1)[0].update.fields, { pushEnabled: { booleanValue: false }, pushToken: { nullValue: null } });
});
