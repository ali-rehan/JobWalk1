import { SNSClient, PublishCommand } from "@aws-sdk/client-sns";
import twilio from "twilio";
import { logAwsError, logAwsResponse } from "./awsLog";

import { awsClientConfig } from "./awsEnv";

const sns = new SNSClient(awsClientConfig());

export function smsProvider() {
  return (process.env.SMS_PROVIDER || "sns").toLowerCase();
}

export async function sendSms({ to, message }) {
  if (smsProvider() === "twilio") {
    await sendSmsTwilio({ to, message });
    return;
  }
  await sendSmsSns({ to, message });
}

async function sendSmsTwilio({ to, message }) {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;
  const messagingServiceSid = process.env.TWILIO_MESSAGING_SERVICE_SID;

  if (!accountSid || !authToken) {
    throw new Error("TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN are required");
  }
  if (!from && !messagingServiceSid) {
    throw new Error("Set TWILIO_FROM_NUMBER or TWILIO_MESSAGING_SERVICE_SID");
  }

  const client = twilio(accountSid, authToken);
  const params = { to, body: message };
  if (messagingServiceSid) {
    params.messagingServiceSid = messagingServiceSid;
  } else {
    params.from = from;
  }

  try {
    const result = await client.messages.create(params);
    logAwsResponse("Twilio Messages.create", {
      to,
      sid: result.sid,
      status: result.status,
      from: result.from,
      errorCode: result.errorCode,
      errorMessage: result.errorMessage,
    });
  } catch (error) {
    logAwsError("Twilio Messages.create", error);
    throw error;
  }
}

async function sendSmsSns({ to, message }) {
  try {
    const result = await sns.send(
      new PublishCommand({
        PhoneNumber: to,
        Message: message,
      }),
    );
    logAwsResponse("SNS Publish", {
      to,
      messageId: result.MessageId,
      metadata: result.$metadata,
    });
  } catch (error) {
    logAwsError("SNS Publish", error);
    throw error;
  }
}
