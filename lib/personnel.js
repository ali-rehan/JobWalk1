import { getItem, putItem, queryGsi2Prefix } from "./dynamodb";
import {
  normalizeEmail,
  normalizePhone,
  parseData,
  personKeysFromEmail,
} from "./keys";

const PERSON_PREFIX = "Data::Company::Resource::Person::";

export function personnelFromItem(item) {
  const data = parseData(item)?.data || {};
  return {
    id: item.sk1 || item.pk1,
    name: String(data.field1 || data.Activefield1 || data.name || "").trim(),
    email: String(data.email || "").trim(),
    position: String(data.Position || data.field2 || "").trim(),
    mobile: String(data.mobile || "").trim(),
  };
}

export async function listPersonnel(companyId) {
  const items = await queryGsi2Prefix(companyId, PERSON_PREFIX);
  return items
    .map(personnelFromItem)
    .filter((person) => person.email || person.name)
    .sort((a, b) => a.name.localeCompare(b.name));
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
    SearchWords: `x, Person: ${name}, ${email}, ${mobile}, ${position}, `,
  };

  const item = {
    ...keys,
    gsi1Pk2: `phone::ContractorCheckIn::${mobile}`,
    gsi1Sk2: keys.pk1,
    gsi2Pk2: companyId,
    gsi2Sk2: keys.pk1,
    dataJSON: data,
  };

  await putItem(item);
  return personnelFromItem(item);
}
