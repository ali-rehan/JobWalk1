import { randomInt } from "crypto";
import { deleteItem, getItem, putItem } from "./dynamodb";
import { otpKeys } from "./keys";
import { sendOtp } from "./notify";

const TTL_MS = 10 * 60 * 1000;

export function createCode() {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export async function issueOtp({ channel, identifier }) {
  const code = createCode();
  const keys = otpKeys(channel, identifier);
  const expiresAt = Date.now() + TTL_MS;

  await putItem({
    ...keys,
    gsi1Pk2: keys.pk1,
    gsi1Sk2: keys.sk1,
    dataJSON: JSON.stringify({
      channel,
      identifier,
      code,
      expiresAt,
    }),
  });

  await sendOtp({ channel, to: identifier, code });
  return { expiresAt };
}

export async function verifyOtp({ channel, identifier, code }) {
  const keys = otpKeys(channel, identifier);
  const item = await getItem({ pk1: keys.pk1, sk1: keys.sk1 });

  console.log("OTP getItem", item);

  if (!item?.dataJSON) return false;

  let data;
  try {
    data = JSON.parse(item.dataJSON);
  } catch(error) {
    console.log("OTP Error parsing dataJSON", error);
    return false;
  }

  if (!data.code || data.code !== String(code).trim()) return false;
  if (Date.now() > Number(data.expiresAt)) return false;

  await deleteItem({ pk1: keys.pk1, sk1: keys.sk1 });
  return true;
}
