/**
 * The two Google tokens the Worker deals with:
 *  - verifyUser: checks the Firebase ID token the app sends, and returns the uid
 *  - accessToken: trades the service account key for a Firestore access token
 */
import { createRemoteJWKSet, importPKCS8, jwtVerify, SignJWT } from "jose";
import type { Env } from "./env";

const firebaseKeys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com")
);

/** Returns the uid, or null when the token is missing, expired, forged or for another project. */
export async function verifyUser(req: Request, env: Env): Promise<string | null> {
  const token = /^Bearer (.+)$/.exec(req.headers.get("Authorization") ?? "")?.[1];
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, firebaseKeys, {
      algorithms: ["RS256"],
      audience: env.FIREBASE_PROJECT_ID,
      issuer: `https://securetoken.google.com/${env.FIREBASE_PROJECT_ID}`,
      requiredClaims: ["sub", "iat", "exp", "auth_time"],
    });
    const now = Date.now() / 1000 + 60; // a minute of clock skew
    if (!payload.sub || payload.iat! > now || typeof payload.auth_time !== "number" || payload.auth_time > now) return null;
    return payload.sub;
  } catch (e) {
    console.warn("id token rejected", String(e));
    return null;
  }
}

let cached: { token: string; expiresAt: number } | null = null;

export async function accessToken(env: Env): Promise<string> {
  if (cached && cached.expiresAt > Date.now() + 60_000) return cached.token;
  const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT.replace(/^﻿/, "")) as { client_email: string; private_key: string };
  const assertion = await new SignJWT({ scope: "https://www.googleapis.com/auth/datastore" })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuer(sa.client_email)
    .setAudience("https://oauth2.googleapis.com/token")
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(await importPKCS8(sa.private_key, "RS256"));
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
  });
  if (!res.ok) throw new Error(`Google token request failed: ${res.status} ${(await res.text()).slice(0, 300)}`);
  const json = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: json.access_token, expiresAt: Date.now() + json.expires_in * 1000 };
  return cached.token;
}
