export const REMEMBER_LOGIN_COOKIE = "jobwalk_login_remember";
export const REMEMBER_LOGIN_MAX_AGE = 60 * 60 * 24 * 30;

/** Read saved sign-in identifier in the browser (non-httpOnly cookie). */
export function readRememberLoginClient() {
  if (typeof document === "undefined") return null;
  const pattern = new RegExp(
    `(?:^|; )${REMEMBER_LOGIN_COOKIE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}=([^;]*)`,
  );
  const match = document.cookie.match(pattern);
  if (!match) return null;
  try {
    const data = JSON.parse(decodeURIComponent(match[1]));
    const channel = data?.channel === "email" ? "email" : "phone";
    const identifier = String(data?.identifier || "").trim();
    if (!identifier) return null;
    return { channel, identifier };
  } catch {
    return null;
  }
}

export function clearRememberLoginClient() {
  if (typeof document === "undefined") return;
  document.cookie = `${REMEMBER_LOGIN_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}