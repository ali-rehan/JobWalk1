import { getItem, putItem, queryGsi1All, queryGsi2Prefix, queryGsi1Prefix } from "./dynamodb";
import {
  companyIdFromZipAndDomain,
  emailDomainForCompany,
  normalizeZipCode,
} from "./emailDomain";
import {
  accountPersonPk,
  normalizeEmail,
  normalizePhone,
  parseData,
  personKeysFromEmail,
  phoneGsiKeys,
} from "./keys";
import { normalizeInvitePosition } from "./personnelInvitePath";

export { normalizeInvitePosition } from "./personnelInvitePath";


const PERSON_PREFIX = "Data::Company::Resource::Person::";
const ACCOUNT_PERSON_PREFIX = "Account::Data::Company::Resource::Person::ContractorCheckIn::";
const DEVELOPER_ACCOUNT_PK = "Developer::Account::0786";

export function personnelFromItem(item) {
  const data = parseData(item)?.data || {};
  let email = String(data.email || "").trim();
  if (!email && String(item.pk1 || "").includes("ContractorCheckIn::")) {
    const marker = "ContractorCheckIn::";
    const idx = String(item.pk1).indexOf(marker);
    if (idx >= 0) email = String(item.pk1).slice(idx + marker.length).trim();
  }
  if (!email && String(item.gsi1Sk2 || "").startsWith(ACCOUNT_PERSON_PREFIX)) {
    email = String(item.gsi1Sk2).slice(ACCOUNT_PERSON_PREFIX.length).trim();
  }
  return {
    id: item.sk1 || item.pk1,
    name: String(data.field1 || data.Activefield1 || data.name || "").trim(),
    email,
    position: String(data.Position || data.field2 || "").trim(),
    mobile: String(data.mobile || "").trim(),
  };
}

function dedupePersonnelByEmail(people) {
  const byEmail = new Map();
  for (const person of people) {
    const key = normalizeEmail(person.email);
    if (!key) continue;
    const existing = byEmail.get(key);
    if (!existing || (!existing.name && person.name)) {
      byEmail.set(key, person);
    }
  }
  return [...byEmail.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export async function listPersonnel(companyId) {
  const id = String(companyId || "").trim();
  if (!id) return [];

  const legacyItems = [];  //await queryGsi2Prefix(id, PERSON_PREFIX);
  const accountItems = await queryGsi1Prefix(id, ACCOUNT_PERSON_PREFIX);

  const combined = [...legacyItems, ...accountItems]
    .map(personnelFromItem)
    .filter((person) => person.email || person.name);

  return dedupePersonnelByEmail(combined);
}

function buildProfileData({
  name,
  email,
  mobile,
  companyName,
  zipCode,
  position,
  inviterCompanyId,
  inviterCompanyName,
}) {
  return {
    field1: name,
    Activefield1: name,
    name,
    email,
    mobile,
    companyName,
    zipCode,
    Position: position,
    field2: position,
    CompanyId: inviterCompanyId,
    CompanyName: inviterCompanyName,
    Category: "Person",
    status: "Active",
    createdAt: new Date().toISOString(),
  };
}

export async function ensureInviteeCompanyRegistry({
  zipCode,
  email,
  inviteeCompanyId,
  companyName,
}) {
  const companyId = String(inviteeCompanyId || "").trim();
  if (!companyId) {
    throw new Error("Invitee company id is required.");
  }
  const existing = await getItem({
    pk1: DEVELOPER_ACCOUNT_PK,
    sk1: companyId,
  });
  if (existing) return companyId;

  const domainSegment = emailDomainForCompany(email);
  const data = {
    companyId,
    zipCode: normalizeZipCode(zipCode),
    emailDomain: domainSegment,
    companyName: String(companyName || "").trim(),
    Category: "Company",
    createdAt: new Date().toISOString(),
  };
  await putItem({
    pk1: DEVELOPER_ACCOUNT_PK,
    sk1: companyId,
    dataJSON: data,
  });
  return companyId;
}

export async function ensurePersonCompanyLink({
  email,
  inviteeCompanyId,
  profile,
}) {
  const pk = accountPersonPk(email);
  const sk = String(inviteeCompanyId || "").trim();
  if (!pk || !sk) return;
  const existing = await getItem({ pk1: pk, sk1: sk });
  if (existing) return;

  const data = { ...profile, inviteeCompanyId: sk };
  await putItem({
    pk1: pk,
    sk1: sk,
    gsi1Pk2: sk,
    gsi1Sk2: pk,
    gsi2Pk2: DEVELOPER_ACCOUNT_PK,
    gsi2Sk2: pk,
    dataJSON: data,
  });
}

export async function ensureAccountMembership({
  email,
  inviterCompanyId,
  inviterCompanyName,
  position,
  profile,
}) {
  const pk = accountPersonPk(email);
  const sk = String(inviterCompanyId || "").trim();
  if (!pk || !sk) {
    throw new Error("Inviter company is required.");
  }
  const existing = await getItem({ pk1: pk, sk1: sk });
  if (existing) return;

  const data = {
    CompanyName: String(inviterCompanyName || "").trim(),
    CompanyId: sk,
    Position: position,
    ...profile,
  };
  await putItem({
    pk1: pk,
    sk1: sk,
    gsi1Pk2: sk,
    gsi1Sk2: pk,
    gsi2Pk2: DEVELOPER_ACCOUNT_PK,
    gsi2Sk2: pk,
    dataJSON: data,
  });
} 

export async function dualWriteLegacyPerson({
  companyId,
  inviterCompanyName,
  fields,
  position,
}) {
  const name = String(fields.name || "").trim();
  const email = normalizeEmail(fields.email);
  const mobile = normalizePhone(fields.mobile);
  const keys = personKeysFromEmail(email);
  const existing = await getItem(keys);
  if (existing) return personnelFromItem(existing);

  const now = new Date().toISOString();
  const companyName = String(inviterCompanyName || fields.companyName || "").trim();
  const data = {
    field1: name,
    Activefield1: name,
    name,
    email,
    Position: position,
    field2: position,
    mobile,
    CompanyId: companyId,
    CompanyName: companyName,
    ContractorId: companyId,
    ContractorName: companyName,
    BranchId: companyId,
    BranchName: companyName,
    HQId: "",
    HQName: "",
    CustomerType: "Contractor",
    Category: "Person",
    status: "Active",
    date: now,
    createdAt: now,
    SearchWords: `Person: ${name}, ${email}, ${mobile}, ${position}, `,
  };

  const item = {
    ...keys,
    ...phoneGsiKeys(mobile),
    gsi1Sk2: companyId,
    gsi2Pk2: DEVELOPER_ACCOUNT_PK,
    gsi2Sk2: keys.pk1,
    dataJSON: data,
  };

  await putItem(item);
  return personnelFromItem(item);
}

export async function acceptPersonnelInvite({
  inviterCompanyId,
  inviterCompanyName,
  position,
  fields,
}) {
  const name = String(fields.name || "").trim();
  const email = normalizeEmail(fields.email);
  const mobile = normalizePhone(fields.mobile);
  const companyName = String(fields.companyName || "").trim();
  const zipCode = normalizeZipCode(fields.zipCode);
  const inviterId = String(inviterCompanyId || "").trim();
  const inviterName = String(inviterCompanyName || "").trim();
  const role = normalizeInvitePosition(position);

  if (!name || !email || !email.includes("@") || !mobile || !companyName || !zipCode || zipCode.length < 5) {
    const error = new Error(
      "Name, company name, email, mobile, and a valid zip code are required.",
    );
    error.status = 400;
    throw error;
  }
  if (!inviterId || !role) {
    const error = new Error("This invite link is invalid or incomplete.");
    error.status = 400;
    throw error;
  }

  const domainSegment = emailDomainForCompany(email);
  let inviteeCompanyId = companyIdFromZipAndDomain(zipCode, domainSegment);
  if (!inviteeCompanyId) {
    const error = new Error("Could not determine a company for this signup.");
    error.status = 400;
    throw error;
  }

  await ensureInviteeCompanyRegistry({
    zipCode,
    email,
    inviteeCompanyId,
    companyName,
  });

  const profile = buildProfileData({
    name,
    email,
    mobile,
    companyName,
    zipCode,
    position: role,
    inviterCompanyId: inviterId,
    inviterCompanyName: inviterName,
  });

  await ensurePersonCompanyLink({ email, inviteeCompanyId, profile });
  await ensureAccountMembership({
    email,
    inviterCompanyId: inviterId,
    inviterCompanyName: inviterName,
    position: role,
    profile,
  });

  const person = await dualWriteLegacyPerson({
    companyId: inviterId,
    inviterCompanyName: inviterName,
    fields: { name, email, mobile, companyName },
    position: role,
  });

  return { person, position: role };
}

export async function addPersonnel({ companyId, actor, fields }) {
  const name = String(fields.name || "").trim();
  const email = normalizeEmail(fields.email);
  const position = String(fields.position || "").trim();
  const mobile = normalizePhone(fields.mobile);

  if (!name || !email || !email.includes("@") || !position || !mobile) {
    const error = new Error("Name, email, position, and mobile number are required.");
    error.status = 400;
    throw error;
  }

  const keys = personKeysFromEmail(email);
  const existing = await getItem(keys);
  if (existing) {
    const error = new Error("A person with this email already exists.");
    error.status = 409;
    throw error;
  }

  const now = new Date().toISOString();
  const companyName = String(actor.CompanyName || actor.companyName || "").trim();
  const data = {
    field1: name,
    Activefield1: name,
    name,
    email,
    Position: position,
    field2: position,
    mobile,
    CompanyId: companyId,
    CompanyName: companyName,
    ContractorId: actor.ContractorId || companyId,
    ContractorName: actor.ContractorName || companyName,
    BranchId: actor.BranchId || companyId,
    BranchName: actor.BranchName || companyName,
    HQId: actor.HQId || "",
    HQName: actor.HQName || "",
    CustomerType: actor.CustomerType || "Contractor",
    Category: "Person",
    status: "Active",
    date: now,
    createdAt: now,
    SearchWords: `Person: ${name}, ${email}, ${mobile}, ${position}, `,
  };

  const item = {
    ...keys,
    ...phoneGsiKeys(mobile),
    gsi2Pk2: companyId,
    gsi2Sk2: keys.pk1,
    dataJSON: data,
  };

  await putItem(item);
  return personnelFromItem(item);
}
