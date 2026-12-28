import { ensureCustomer } from "./customers";
import { putItem, queryGsi1All, queryGsi2Range } from "./dynamodb";
import { buildJobWalkShareText } from "./jobWalkShare";
import {
  findProjectByClientId,
  getJobWalkProject,
  listJobWalkProjectsInRange,
} from "./jobWalkProjects";
import { shortId } from "./ids";
import { parseData } from "./keys";

function text(value) {
  return String(value || "").trim();
}

export function jobWalkFromProject(project) {
  const customerName = text(project.customerName);
  const address = text(project.address);
  const locationCustomer =
    text(project.locationCustomer) || [address, customerName].filter(Boolean).join(" / ");
  return {
    id: project.id,
    name: text(project.name),
    customerName,
    address,
    locationCustomer,
    conductedBy: text(project.createdBy),
    conductedByEmail: text(project.createdByEmail),
    dateTime: project.createdAt || "",
    surveyId: "",
    surveyName: "",
    shareMode: "",
    sharedLines: [],
    projectNumber: text(project.projectNumber),
    clientProjectId: text(project.clientProjectId),
    fromProject: true,
  };
}

export function jobWalkFromItem(item) {
  const data = parseData(item)?.data || {};
  const customerName = text(data.customerName);
  const address = text(data.address);
  const locationCustomer = [address, customerName].filter(Boolean).join(" / ");
  return {
    id: item.sk1,
    name: text(data.name || data.field1),
    customerName,
    address,
    locationCustomer,
    conductedBy: text(data.conductedBy),
    conductedByEmail: text(data.conductedByEmail),
    dateTime: item.gsi2Sk2 || data.createdAt || "",
    surveyId: text(data.surveyId),
    surveyName: text(data.surveyName),
    shareMode: data.shareMode || "",
    sharedLines: Array.isArray(data.sharedLines) ? data.sharedLines : [],
    projectNumber: text(data.projectNumber),
    clientProjectId: text(data.clientProjectId),
  };
}

export function shareTextForWalk(walk) {
  return buildJobWalkShareText(walk);
}

function completedAt(value) {
  const now = new Date();
  const raw = text(value);
  if (!raw) return now.toISOString();
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return now.toISOString();
  if (date.getTime() > now.getTime() + 60 * 1000) return now.toISOString();
  return date.toISOString();
}

export async function listJobWalks({ companyId, from, to }) {
  const fromSk = `${from}T00:00:00.000Z`;
  const toSk = `${to}T23:59:59.999Z`;
  const items = await queryGsi2Range(`Data::JobWalk::${companyId}`, fromSk, toSk);
  const walks = items.map(jobWalkFromItem);
  const projects = await listJobWalkProjectsInRange({ companyId, from, to });
  const projectNumbersWithWalk = new Set(
    walks.map((walk) => text(walk.projectNumber)).filter(Boolean),
  );
  const projectWalks = projects
    .filter((project) => !projectNumbersWithWalk.has(text(project.projectNumber)))
    .map(jobWalkFromProject);
  return [...walks, ...projectWalks].sort((a, b) =>
    String(b.dateTime).localeCompare(String(a.dateTime)),
  );
}

export async function listJobWalksForProject({ companyId, projectNumber }) {
  const number = text(projectNumber);
  if (!number) return [];
  const items = await queryGsi1All(`Data::JobWalkProjectWalks::${companyId}::${number}`);
  return items
    .map(jobWalkFromItem)
    .sort((a, b) => String(b.dateTime).localeCompare(String(a.dateTime)));
}

export async function createJobWalk({ companyId, person, body }) {
  const name = text(body.name);
  const customerName = text(body.customerName);
  const address = text(body.address);
  const surveyId = text(body.surveyId);
  const surveyName = text(body.surveyName);
  const shareMode = body.shareMode === "full" ? "full" : "selected";
  const clientProjectId = text(body.clientProjectId);
  let projectNumber = text(body.projectNumber);
  const sharedLines = Array.isArray(body.sharedLines)
    ? body.sharedLines.map((line) => text(line)).filter(Boolean)
    : [];

  if (!name || !customerName || !surveyId) {
    const error = new Error("Job walk name, customer, and survey are required.");
    error.status = 400;
    throw error;
  }
  if (!projectNumber && clientProjectId) {
    const matched = await findProjectByClientId({ companyId, clientProjectId });
    projectNumber = text(matched?.projectNumber);
  }
  if (!projectNumber) {
    const error = new Error("A project number is required to save this job walk.");
    error.status = 400;
    throw error;
  }
  const project = await getJobWalkProject({ companyId, projectNumber });
  if (!project) {
    const error = new Error("Project not found.");
    error.status = 404;
    throw error;
  }
  if (shareMode === "selected" && sharedLines.length === 0) {
    const error = new Error("Select at least one survey line to share.");
    error.status = 400;
    throw error;
  }

  await ensureCustomer({ companyId, name: customerName });
  const now = completedAt(body.createdAt);
  const sk1 = `Data::JobWalk::${shortId("JW_")}`;
  const conductedBy = text(person.field1 || person.Activefield1 || person.name);
  const data = {
    name,
    field1: name,
    customerName,
    address,
    conductedBy,
    conductedByEmail: text(person.email),
    surveyId,
    surveyName,
    shareMode,
    sharedLines,
    projectNumber: project.projectNumber,
    clientProjectId: clientProjectId || project.clientProjectId,
    createdAt: now,
    Category: "JobWalk",
    CompanyId: companyId,
  };
  const item = {
    pk1: companyId,
    sk1,
    gsi1Pk2: `Data::JobWalkProjectWalks::${companyId}::${project.projectNumber}`,
    gsi1Sk2: now,
    gsi2Pk2: `Data::JobWalk::${companyId}`,
    gsi2Sk2: now,
    dataJSON: data,
  };
  await putItem(item);
  const walk = jobWalkFromItem(item);
  return { ...walk, shareText: shareTextForWalk(walk) };
}
