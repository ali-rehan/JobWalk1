import { getItem, putItem, queryGsi1 } from "./dynamodb";
import {
  normalizeEmail,
  normalizePhone,
  parseData,
  personKeysFromEmail,
  phoneGsiKeys,
} from "./keys";


export async function findPersonByEmail(email) {
  const keys = personKeysFromEmail(normalizeEmail(email));
  return parseData(await getItem(keys));
}

export async function findPersonByPhone(mobile) {
  const { gsi1Pk2 } = phoneGsiKeys(normalizePhone(mobile));
  return parseData(await queryGsi1(gsi1Pk2));
}

export async function findPerson({ channel, identifier }) {
  if (channel === "email") return findPersonByEmail(identifier);
  return findPersonByPhone(identifier);
}

export async function savePerson(fields) {
  const email = normalizeEmail(fields.email);
  const mobile = normalizePhone(fields.mobile);
  const keys = personKeysFromEmail(email);
  const phoneKeys = phoneGsiKeys(mobile);
  const data = {
    name: String(fields.name || "").trim(),
    email,
    mobile,
    companyName: String(fields.companyName || "").trim(),
    companyAddress: String(fields.companyAddress || "").trim(),
    type: "ContractorCheckIn",
    createdAt: new Date().toISOString(),
  };

  const item = {
    ...keys,
    ...phoneKeys,
    gsi2Pk2: `person::ContractorCheckIn::${email}`,
    gsi2Sk2: keys.pk1,
    gsi3PK: `company::ContractorCheckIn::${data.companyName}`,
    gsi3SK: keys.pk1,
    dataJSON: JSON.stringify(data),
  };

  await putItem(item);

  const PersonCompanyAccount = {    
    companyName: String(fields.companyName || "").trim(),
    companyAddress: String(fields.companyAddress || "").trim(),
    type: "ContractorCheckIn",
    createdAt: new Date().toISOString(),
  };

  const item2 = {
    pk1: `company::ContractorCheckIn::${data.companyName}`,
    sk1: `Account::${keys.pk1}`,
    gsi2Pk2: `Account::${keys.pk1}`,
    gsi2Sk2: `company::ContractorCheckIn::${data.companyName}`,   
    dataJSON: JSON.stringify(PersonCompanyAccount),
  };

  await putItem(item2);

  return { ...item, data };
}
