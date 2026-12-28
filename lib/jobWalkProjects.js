import { ensureCustomer } from "./customers";
import { getItem, putItem, queryGsi1, queryGsi2, queryGsi2Range } from "./dynamodb";
import { parseData } from "./keys";

const PROJECT_PREFIX = "Data::JobWalkProject::";

function text(value) {
  return String(value || "").trim();
}

export function projectSk(projectNumber) {
  return `${PROJECT_PREFIX}${text(projectNumber)}`;
}

export function projectFromItem(item) {
  const data = parseData(item)?.data || {};
  const customerName = text(data.customerName);
  const address = text(data.address);
  return {
    id: item.sk1,
    projectNumber: text(data.projectNumber || String(item.sk1 || "").replace(PROJECT_PREFIX, "")),
    clientProjectId: text(data.clientProjectId),
    name: text(data.name || data.field1),
    customerName,
    address,
    locationCustomer: [customerName, address].filter(Boolean).join(" · "),
    createdBy: text(data.createdBy),
    createdByEmail: text(data.createdByEmail),
    createdAt: item.gsi2Sk2 || data.createdAt || "",
  };
}

export async function findProjectByClientId({ companyId, clientProjectId }) {
  const id = text(clientProjectId);
  if (!id) return null;
  const item = await queryGsi1(`Data::JobWalkProjectClient::${companyId}::${id}`);
  return item ? projectFromItem(item) : null;
}

export async function getJobWalkProject({ companyId, projectNumber }) {
  const number = text(projectNumber);
  if (!number) return null;
  const item = await getItem({ pk1: companyId, sk1: projectSk(number) });
  return item ? projectFromItem(item) : null;
}

export async function listJobWalkProjects(companyId) {
  const items = await queryGsi2(`Data::JobWalkProject::${companyId}`);
  return items
    .map(projectFromItem)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export async function listJobWalkProjectsInRange({ companyId, from, to }) {
  const fromSk = `${from}T00:00:00.000Z`;
  const toSk = `${to}T23:59:59.999Z`;
  const items = await queryGsi2Range(`Data::JobWalkProject::${companyId}`, fromSk, toSk);
  return items
    .map(projectFromItem)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export async function createJobWalkProject({ companyId, person, body }) {
  const name = text(body.name);
  const customerName = text(body.customerName);
  const address = text(body.address);
  const clientProjectId = text(body.clientProjectId);

  if (!name || !customerName) {
    const error = new Error("Job walk name and customer are required.");
    error.status = 400;
    throw error;
  }

  if (clientProjectId) {
    const existing = await findProjectByClientId({ companyId, clientProjectId });
    if (existing) return existing;
  }

  await ensureCustomer({ companyId, name: customerName });
  const projectNumber = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const createdBy = text(person.field1 || person.Activefield1 || person.name);
  const data = {
    projectNumber,
    clientProjectId,
    name,
    field1: name,
    customerName,
    address,
    createdBy,
    createdByEmail: text(person.email),
    createdAt,
    Category: "JobWalkProject",
    CompanyId: companyId,
  };
  const item = {
    pk1: companyId,
    sk1: projectSk(projectNumber),
    gsi2Pk2: `Data::JobWalkProject::${companyId}`,
    gsi2Sk2: createdAt,
    dataJSON: data,
  };
  if (clientProjectId) {
    item.gsi1Pk2 = `Data::JobWalkProjectClient::${companyId}::${clientProjectId}`;
    item.gsi1Sk2 = clientProjectId;
  }
  await putItem(item);
  return projectFromItem(item);
}

export async function updateJobWalkProject({ companyId, projectNumber, body }) {
  const project = await getJobWalkProject({ companyId, projectNumber });
  if (!project) {
    const error = new Error("Project not found.");
    error.status = 404;
    throw error;
  }
  const name = text(body.name) || project.name;
  const customerName = text(body.customerName) || project.customerName;
  const address = body.address == null ? project.address : text(body.address);
  if (!name || !customerName) {
    const error = new Error("Job walk name and customer are required.");
    error.status = 400;
    throw error;
  }
  await ensureCustomer({ companyId, name: customerName });
  const item = await getItem({ pk1: companyId, sk1: projectSk(project.projectNumber) });
  const data = {
    ...(parseData(item)?.data || {}),
    name,
    field1: name,
    customerName,
    address,
  };
  await putItem({
    ...item,
    dataJSON: data,
  });
  return projectFromItem({ ...item, dataJSON: data });
}
