import { getItem, putItem, queryByPkAndSkPrefix } from "./dynamodb";
import { customerName, customerNameKey } from "./customerName";
import { parseData } from "./keys";

const PREFIX = "Data::Customer::";
const WALK_PREFIX = "Data::JobWalk::";

function nameFromCustomerItem(item) {
  const data = parseData(item)?.data || {};
  return customerName(data.name || data.field1);
}

export async function listCustomers(companyId) {
  const [records, walks] = await Promise.all([
    queryByPkAndSkPrefix(companyId, PREFIX),
    queryByPkAndSkPrefix(companyId, WALK_PREFIX),
  ]);
  const byKey = new Map();
  for (const item of records) {
    const name = nameFromCustomerItem(item);
    if (name) byKey.set(customerNameKey(name), name);
  }
  for (const item of walks) {
    const data = parseData(item)?.data || {};
    const name = customerName(data.customerName);
    if (!name) continue;
    const key = customerNameKey(name);
    if (!byKey.has(key)) byKey.set(key, name);
  }
  return [...byKey.values()].sort((a, b) => a.localeCompare(b));
}

export async function ensureCustomer({ companyId, name }) {
  const nextName = customerName(name);
  if (!nextName) {
    const error = new Error("Customer name is required.");
    error.status = 400;
    throw error;
  }
  const key = customerNameKey(nextName);
  const sk1 = `${PREFIX}${encodeURIComponent(key)}`;
  const existing = await getItem({ pk1: companyId, sk1 });
  if (existing) {
    return { customer: { id: sk1, name: nameFromCustomerItem(existing) || nextName }, created: false };
  }
  const data = {
    name: nextName,
    field1: nextName,
    createdAt: new Date().toISOString(),
    Category: "Customer",
    CompanyId: companyId,
  };
  await putItem({ pk1: companyId, sk1, dataJSON: data });
  return { customer: { id: sk1, name: nextName }, created: true };
}
