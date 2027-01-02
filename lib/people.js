import { getItem, putItem, queryGsi1 } from "./dynamodb";
import { normalizeZipCode } from "./emailDomain";
import {
  normalizeEmail,
  normalizePhone,
  parseData,
  personKeysFromEmail,
  phoneGsiKeys,
} from "./keys";

export const APP_ACCESS_URL = "https://apps.jobwalkapp.com";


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

export function onboardCompanyId(companyName, zipCode) {
  const name = String(companyName || "").trim();
  const zip = normalizeZipCode(zipCode);
  return `company::ContractorCheckIn::${name}::${zip}`;
}

export function personAccountSk(personPk) {
  return `Account::${personPk}`;
}

export async function findPersonCompanyAccount({ companyId, personPk }) {
  const pk1 = String(companyId || "").trim();
  const sk1 = personAccountSk(String(personPk || "").trim());
  if (!pk1 || !String(personPk || "").trim()) return null;
  return getItem({ pk1, sk1 });
}

export async function savePersonCompanyAccount({
  companyId,
  personPk,
  companyName,
  zipCode,
  extra,
}) {
  const pk1 = String(companyId || "").trim();
  const personKey = String(personPk || "").trim();
  const sk1 = personAccountSk(personKey);
  const data = {
    companyName: String(companyName || "").trim(),
    zipCode: normalizeZipCode(zipCode),
    type: "ContractorCheckIn",
    createdAt: new Date().toISOString(),
    ...(extra && typeof extra === "object" ? extra : {}),
  };

  await putItem({
    pk1,
    sk1,
    gsi2Pk2: `Account::${personKey}`,
    gsi2Sk2: pk1,
    dataJSON: JSON.stringify(data),
  });

  return { pk1, sk1, data };
}

function duplicateOnboardError() {
  const error = new Error(
    `This person is already set up for this company and zip. Sign in at ${APP_ACCESS_URL}`,
  );
  error.status = 409;
  return error;
}

function validateOnboardPersonFields(fields) {
  const name = String(fields.name || "").trim();
  const email = normalizeEmail(fields.email);
  const mobile = normalizePhone(fields.mobile);
  const companyName = String(fields.companyName || "").trim();
  const zipCode = normalizeZipCode(fields.zipCode);

  if (!name || !email || !email.includes("@") || !mobile || !companyName || !zipCode || zipCode.length < 5) {
    const error = new Error(
      "Name, company name, email, mobile, and a valid zip code are required.",
    );
    error.status = 400;
    throw error;
  }

  return { name, email, mobile, companyName, zipCode };
}

export async function saveOnboardPerson(fields) {
  const { name, email, mobile, companyName, zipCode } = validateOnboardPersonFields(fields);
  const keys = personKeysFromEmail(email);
  const personPk = keys.pk1;
  const companyId = onboardCompanyId(companyName, zipCode);

  const existingAccount = await findPersonCompanyAccount({ companyId, personPk });
  if (existingAccount) {
    throw duplicateOnboardError();
  }

  const existingItem = await getItem(keys);
  const prior = parseData(existingItem)?.data || {};
  const now = new Date().toISOString();
  const data = {
    ...prior,
    name,
    email,
    mobile,
    companyName,
    zipCode,
    CompanyId: companyId,
    CompanyName: companyName,
    Position: "Admin",
    type: prior.type || "ContractorCheckIn",
    createdAt: prior.createdAt || now,
  };

  const item = {
    ...(existingItem || {}),
    ...keys,
    ...phoneGsiKeys(mobile),
    gsi2Pk2: `person::ContractorCheckIn::${email}`,
    gsi2Sk2: personPk,
    gsi3PK: companyId,
    gsi3SK: personPk,
    dataJSON: JSON.stringify(data),
  };

  await putItem(item);
  await savePersonCompanyAccount({
    companyId,
    personPk,
    companyName,
    zipCode,
    extra: {
      Position: "Admin",
      CompanyId: companyId,
    },
  });

  return {
    person: { ...item, data },
    companyId,
    personPk,
    email,
    name,
  };
}
