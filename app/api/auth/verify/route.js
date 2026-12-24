import { verifyOtp } from "@/lib/otp";
import { findPerson } from "@/lib/people";
import {
  clearRememberLogin,
  setRememberLogin,
  setSession,
} from "@/lib/session";
import { REMEMBER_LOGIN_MAX_AGE } from "@/lib/rememberLogin";
import { errorResponse, json } from "@/lib/http";
import { normalizeEmail, normalizePhone } from "@/lib/keys";

export async function POST(request) {
  try {
    const body = await request.json();
    const channel = body.channel === "email" ? "email" : "phone";
    const identifier =
      channel === "email"
        ? normalizeEmail(body.identifier)
        : normalizePhone(body.identifier);
    const code = String(body.code || "").trim();

    if (!identifier || !code) {
      return json({ error: "Enter the verification code." }, 400);
    }

    const valid = await verifyOtp({ channel, identifier, code });
    if (!valid) {
      return json({ error: "That code is not valid or has expired." }, 401);
    }

    const person = await findPerson({ channel, identifier });
    if (!person?.data) {
      return json({ error: "Account not found." }, 404);
    }

    const rememberLogin = Boolean(body.rememberLogin);
    await setSession(
      {
        email: person.data.email,
        mobile: person.data.mobile,
        name: person.data.name,
      },
      rememberLogin ? { maxAge: REMEMBER_LOGIN_MAX_AGE } : {},
    );
    if (rememberLogin) {
      await setRememberLogin({ channel, identifier });
    } else {
      await clearRememberLogin();
    }

    return json({ ok: true, person: person.data });
  } catch (error) {
    return errorResponse(error);
  }
}
