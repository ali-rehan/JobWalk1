import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";
import { awsClientConfig } from "./awsEnv";
import { logAwsError, logAwsResponse } from "./awsLog";
import { sendSms } from "./sms";

const ses = new SESClient(awsClientConfig());

export async function sendOtp({ channel, to, code }) {
  const message = `Your verification code is ${code}. It expires in 10 minutes.`;

  if (channel === "email") {
    const from = process.env.SES_FROM_EMAIL;
    if (!from) throw new Error("SES_FROM_EMAIL is not set");
    try {
      const result = await ses.send(
        new SendEmailCommand({
          Source: from,
          Destination: { ToAddresses: [to] },
          Message: {
            Subject: { Data: "Your verification code" },
            Body: { Text: { Data: message } },
          },
        }),
      );
      logAwsResponse("SES SendEmail", {
        from,
        to,
        messageId: result.MessageId,
        metadata: result.$metadata,
      });
    } catch (error) {
      logAwsError("SES SendEmail", error);
      throw error;
    }
    return;
  }

  await sendSms({ to, message });
}

const APP_ACCESS_URL = "https://apps.jobwalkapp.com";

export async function sendAppAccessEmail({ to, name }) {
  const from = process.env.SES_FROM_EMAIL;
  if (!from) throw new Error("SES_FROM_EMAIL is not set");
  const greeting = String(name || "").trim() ? `Hi ${String(name).trim()},` : "Hi,";
  const message = `${greeting}\n\nYour Job Walk account is ready. Sign in at ${APP_ACCESS_URL}.`;
  try {
    const result = await ses.send(
      new SendEmailCommand({
        Source: from,
        Destination: { ToAddresses: [to] },
        Message: {
          Subject: { Data: "Your Job Walk account is ready" },
          Body: { Text: { Data: message } },
        },
      }),
    );
    logAwsResponse("SES SendEmail", {
      from,
      to,
      messageId: result.MessageId,
      metadata: result.$metadata,
    });
  } catch (error) {
    logAwsError("SES SendEmail", error);
    throw error;
  }
}
