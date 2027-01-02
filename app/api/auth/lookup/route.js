import { issueOtp } from "@/lib/otp";
import { findPerson } from "@/lib/people";
import { errorResponse, json } from "@/lib/http";
import { devAwsDebugPayload, logAwsError, runWithAwsDebug } from "@/lib/awsLog";
import { normalizeEmail, normalizePhone } from "@/lib/keys";


export async function POST(request) {
  return runWithAwsDebug(async () => {
    try {
      const body = await request.json();
      const channel = body.channel === "email" ? "email" : "phone";
      const identifier =
        channel === "email"
          ? normalizeEmail(body.identifier)
          : normalizePhone(body.identifier);
      if (!identifier) {
        return json({ error: "Enter a valid mobile number or email." }, 400);
      }

      const person = await findPerson({ channel, identifier });
      if (!person) {
        return json(
          { exists: false, channel, identifier, debug: devAwsDebugPayload() },
          404,
        );
      }

      const contact =
        channel === "email"
          ? normalizeEmail(person.data.email || identifier)
          : normalizePhone(person.data.mobile || identifier);

      if (!contact) {
        return json({ error: "Account record is missing contact info." }, 500);
      }

      await issueOtp({ channel, identifier: contact });

      return json({
        exists: true,
        channel,
        identifier: contact,
        debug: devAwsDebugPayload(),
      });
    } catch (error) {
      logAwsError("auth/lookup", error);
      const response = errorResponse(error);
      const debug = devAwsDebugPayload();
      if (!debug) return response;

      const payload = await response.json();
      return json({ ...payload, debug }, response.status);
    }
  });
}
