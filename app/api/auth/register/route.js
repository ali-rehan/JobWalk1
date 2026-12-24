import { issueOtp } from "@/lib/otp";
import { errorResponse, json } from "@/lib/http";
import { savePerson } from "@/lib/people";
import { normalizeEmail, normalizePhone } from "@/lib/keys";

export async function POST(request) {
  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const email = normalizeEmail(body.email);
    const mobile = normalizePhone(body.mobile);
    const companyName = String(body.companyName || "").trim();
    const companyAddress = String(body.companyAddress || "").trim();
    const channel = body.channel === "email" ? "email" : "phone";

    if (!name || !email || !mobile || !companyName || !companyAddress) {
      return json({ error: "All fields are required." }, 400);
    }

    await savePerson({ name, email, mobile, companyName, companyAddress });
    await issueOtp({
      channel,
      identifier: channel === "email" ? email : mobile,
    });

    return json({ ok: true, channel, identifier: channel === "email" ? email : mobile });
  } catch (error) {
    return errorResponse(error);
  }
}
