import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { REMEMBER_LOGIN_COOKIE, REMEMBER_LOGIN_MAX_AGE } from "@/lib/rememberLogin";

const COOKIE = "wot_session";
const DEFAULT_SESSION_MAX_AGE = 60 * 60 * 12;

function secret() {
  const value = process.env.SESSION_SECRET;
  if (!value) throw new Error("SESSION_SECRET is not set");
  return new TextEncoder().encode(value);
}

export async function encryptSession(payload, maxAgeSeconds = DEFAULT_SESSION_MAX_AGE) {
  const expires = Math.floor(Date.now() / 1000) + maxAgeSeconds;
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expires)
    .sign(secret());
}

export async function decryptSession(token) {
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload;
  } catch {
    return null;
  }
}

export async function setSession(payload, { maxAge = DEFAULT_SESSION_MAX_AGE } = {}) {
  const token = await encryptSession(payload, maxAge);
  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  });
}

export async function setRememberLogin({ channel, identifier }) {
  const store = await cookies();
  store.set(
    REMEMBER_LOGIN_COOKIE,
    JSON.stringify({
      channel: channel === "email" ? "email" : "phone",
      identifier: String(identifier || "").trim(),
    }),
    {
      httpOnly: false,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: REMEMBER_LOGIN_MAX_AGE,
    },
  );
}

export async function clearRememberLogin() {
  const store = await cookies();
  store.delete(REMEMBER_LOGIN_COOKIE);
}

export async function getSession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;
  return decryptSession(token);
}

export async function clearSession() {
  const store = await cookies();
  store.delete(COOKIE);
}

export async function requireSession() {
  const session = await getSession();
  if (!session?.email) {
    const error = new Error("Unauthorized");
    error.status = 401;
    throw error;
  }
  return session;
}
