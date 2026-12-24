const DB_NAME = "jobwalk-offline";
const DB_VERSION = 4;
const PERSON_ID = "current";

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("person")) {
        db.createObjectStore("person", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("surveyLists")) {
        db.createObjectStore("surveyLists", { keyPath: "accountKey" });
      }
      if (!db.objectStoreNames.contains("surveys")) {
        db.createObjectStore("surveys", { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains("drafts")) {
        db.createObjectStore("drafts", { keyPath: "accountKey" });
      }
      if (!db.objectStoreNames.contains("pendingWalks")) {
        db.createObjectStore("pendingWalks", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("customers")) {
        db.createObjectStore("customers", { keyPath: "accountKey" });
      }
      if (!db.objectStoreNames.contains("pendingCustomers")) {
        db.createObjectStore("pendingCustomers", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("pendingProjects")) {
        db.createObjectStore("pendingProjects", { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function requestToPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transactionDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error("IndexedDB transaction aborted"));
  });
}

export function personEmail(person) {
  return String(person?.email || person?.Email || "")
    .trim()
    .toLowerCase();
}

export function personCompanyId(person) {
  return String(person?.CompanyId || person?.companyId || "").trim();
}

export function accountKeyFor(person) {
  const email = personEmail(person);
  if (!email) return "";
  return `${email}::${personCompanyId(person)}`;
}

function notify(name, detail) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(name, { detail }));
}

export async function savePerson(person) {
  const email = personEmail(person);
  if (!email) return;
  const db = await openDb();
  const record = {
    id: PERSON_ID,
    email,
    companyId: personCompanyId(person),
    accountKey: accountKeyFor(person),
    person,
    savedAt: new Date().toISOString(),
  };
  await requestToPromise(db.transaction("person", "readwrite").objectStore("person").put(record));
  db.close();
}

export async function loadPerson() {
  const db = await openDb();
  const record = await requestToPromise(db.transaction("person").objectStore("person").get(PERSON_ID));
  db.close();
  return record?.person || null;
}

export async function clearSignedInAccount() {
  const person = await loadPerson().catch(() => null);
  const accountKey = person ? accountKeyFor(person) : "";
  const db = await openDb();
  const personTx = db.transaction("person", "readwrite");
  personTx.objectStore("person").delete(PERSON_ID);
  await transactionDone(personTx);
  db.close();

  if (!accountKey) return;

  const listDb = await openDb();
  const listTx = listDb.transaction(["surveyLists", "drafts"], "readwrite");
  listTx.objectStore("surveyLists").delete(accountKey);
  listTx.objectStore("drafts").delete(accountKey);
  await transactionDone(listTx);
  listDb.close();

  const readDb = await openDb();
  const surveys = await requestToPromise(readDb.transaction("surveys").objectStore("surveys").getAll());
  readDb.close();
  const keys = (surveys || []).filter((item) => item.accountKey === accountKey).map((item) => item.key);
  if (keys.length === 0) return;

  const writeDb = await openDb();
  const surveyTx = writeDb.transaction("surveys", "readwrite");
  const store = surveyTx.objectStore("surveys");
  for (const key of keys) store.delete(key);
  await transactionDone(surveyTx);
  writeDb.close();
}

export async function saveSurveyList(person, surveys) {
  const accountKey = accountKeyFor(person);
  if (!accountKey) return;
  const db = await openDb();
  await requestToPromise(
    db.transaction("surveyLists", "readwrite").objectStore("surveyLists").put({
      accountKey,
      surveys,
      savedAt: new Date().toISOString(),
    }),
  );
  db.close();
}

export async function loadSurveyList(person) {
  const accountKey = accountKeyFor(person);
  if (!accountKey) return null;
  const db = await openDb();
  const record = await requestToPromise(
    db.transaction("surveyLists").objectStore("surveyLists").get(accountKey),
  );
  db.close();
  return Array.isArray(record?.surveys) ? record.surveys : null;
}

export async function saveSurvey(person, survey) {
  const accountKey = accountKeyFor(person);
  const id = String(survey?.id || "").trim();
  if (!accountKey || !id) return;
  const db = await openDb();
  await requestToPromise(
    db.transaction("surveys", "readwrite").objectStore("surveys").put({
      key: `${accountKey}::${id}`,
      accountKey,
      survey,
    }),
  );
  db.close();
}

export async function loadSurvey(person, id) {
  const accountKey = accountKeyFor(person);
  const surveyId = String(id || "").trim();
  if (!accountKey || !surveyId) return null;
  const db = await openDb();
  const record = await requestToPromise(
    db.transaction("surveys").objectStore("surveys").get(`${accountKey}::${surveyId}`),
  );
  db.close();
  return record?.survey || null;
}

export async function saveDraft(person, draft) {
  const accountKey = accountKeyFor(person);
  if (!accountKey) return;
  const db = await openDb();
  await requestToPromise(
    db.transaction("drafts", "readwrite").objectStore("drafts").put({
      accountKey,
      draft,
      savedAt: new Date().toISOString(),
    }),
  );
  db.close();
}

export async function loadDraft(person) {
  const accountKey = accountKeyFor(person);
  if (!accountKey) return null;
  const db = await openDb();
  const record = await requestToPromise(db.transaction("drafts").objectStore("drafts").get(accountKey));
  db.close();
  return record?.draft || null;
}

export async function clearDraft(person) {
  const accountKey = accountKeyFor(person);
  if (!accountKey) return;
  const db = await openDb();
  await requestToPromise(db.transaction("drafts", "readwrite").objectStore("drafts").delete(accountKey));
  db.close();
}

export async function saveCustomerList(person, customers) {
  const accountKey = accountKeyFor(person);
  if (!accountKey) return;
  const db = await openDb();
  await requestToPromise(
    db.transaction("customers", "readwrite").objectStore("customers").put({
      accountKey,
      customers,
      savedAt: new Date().toISOString(),
    }),
  );
  db.close();
}

export async function loadCustomerList(person) {
  const accountKey = accountKeyFor(person);
  if (!accountKey) return null;
  const db = await openDb();
  const record = await requestToPromise(db.transaction("customers").objectStore("customers").get(accountKey));
  db.close();
  return Array.isArray(record?.customers) ? record.customers : null;
}

export async function enqueueCustomer(person, name) {
  const email = personEmail(person);
  const customer = String(name || "").trim();
  if (!email || !customer) return;
  const db = await openDb();
  const items = await requestToPromise(
    db.transaction("pendingCustomers").objectStore("pendingCustomers").getAll(),
  );
  db.close();
  const key = customer.toLowerCase();
  if ((items || []).some((item) => item.email === email && String(item.name).trim().toLowerCase() === key)) {
    return;
  }
  const writeDb = await openDb();
  await requestToPromise(
    writeDb.transaction("pendingCustomers", "readwrite").objectStore("pendingCustomers").add({
      id: crypto.randomUUID(),
      email,
      accountKey: accountKeyFor(person),
      name: customer,
      createdAt: new Date().toISOString(),
    }),
  );
  writeDb.close();
}

let flushingCustomers = null;

async function flushCustomersInner(person) {
  const email = personEmail(person);
  if (!email) return { uploaded: 0 };
  if (typeof navigator !== "undefined" && !navigator.onLine) return { uploaded: 0 };
  const db = await openDb();
  const items = await requestToPromise(
    db.transaction("pendingCustomers").objectStore("pendingCustomers").getAll(),
  );
  db.close();
  let uploaded = 0;
  for (const item of items || []) {
    if (item.email !== email) continue;
    let response;
    try {
      response = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: item.name }),
      });
    } catch {
      break;
    }
    if (response.status === 401 || !response.ok) break;
    const writeDb = await openDb();
    await requestToPromise(
      writeDb.transaction("pendingCustomers", "readwrite").objectStore("pendingCustomers").delete(item.id),
    );
    writeDb.close();
    uploaded += 1;
  }
  return { uploaded };
}

export function flushCustomerQueue(person) {
  if (!flushingCustomers) {
    flushingCustomers = flushCustomersInner(person).finally(() => {
      flushingCustomers = null;
    });
  }
  return flushingCustomers;
}

export async function enqueueJobWalk({ person, body }) {
  const email = personEmail(person);
  const record = {
    id: crypto.randomUUID(),
    email,
    accountKey: accountKeyFor(person),
    body,
    createdAt: body?.createdAt || new Date().toISOString(),
  };
  const db = await openDb();
  await requestToPromise(db.transaction("pendingWalks", "readwrite").objectStore("pendingWalks").add(record));
  db.close();
  notify("jobwalks-changed");
  return record;
}

export async function listPendingJobWalks(person) {
  const email = personEmail(person);
  if (!email) return [];
  const db = await openDb();
  const items = await requestToPromise(db.transaction("pendingWalks").objectStore("pendingWalks").getAll());
  db.close();
  return (items || [])
    .filter((item) => item.email === email)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

async function removePendingJobWalk(id) {
  const db = await openDb();
  await requestToPromise(db.transaction("pendingWalks", "readwrite").objectStore("pendingWalks").delete(id));
  db.close();
}

let flushing = null;

async function flushInner(person) {
  const email = personEmail(person);
  if (!email) return { uploaded: 0, needsSignIn: false };
  if (typeof navigator !== "undefined" && !navigator.onLine) return { uploaded: 0, needsSignIn: false };

  const db = await openDb();
  const items = await requestToPromise(db.transaction("pendingWalks").objectStore("pendingWalks").getAll());
  db.close();

  let uploaded = 0;
  const pending = (items || [])
    .filter((item) => item.email === email)
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));

  const projectSync = await flushJobWalkProjectQueue(person);
  const numbers = projectSync?.numbers || {};

  for (const item of pending) {
    const body = { ...(item.body || {}) };
    if (!body.projectNumber && body.clientProjectId && numbers[body.clientProjectId]) {
      body.projectNumber = numbers[body.clientProjectId];
    }
    let response;
    try {
      response = await fetch("/api/job-walks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    } catch {
      break;
    }
    if (response.status === 401) {
      notify("jobwalks-sync", { needsSignIn: true });
      return { uploaded, needsSignIn: true };
    }
    if (!response.ok) break;
    await removePendingJobWalk(item.id);
    uploaded += 1;
  }

  if (uploaded) notify("jobwalks-changed");
  return { uploaded, needsSignIn: false };
}

export function flushJobWalkQueue(person) {
  if (!flushing) {
    flushing = flushInner(person).finally(() => {
      flushing = null;
    });
  }
  return flushing;
}

export async function enqueueJobWalkProject({ person, body }) {
  const email = personEmail(person);
  const clientProjectId = String(body?.clientProjectId || "").trim();
  if (!email || !clientProjectId) return null;
  const db = await openDb();
  const existing = await requestToPromise(
    db.transaction("pendingProjects").objectStore("pendingProjects").getAll(),
  );
  db.close();
  const match = (existing || []).find(
    (item) => item.email === email && item.body?.clientProjectId === clientProjectId,
  );
  if (match) return match;
  const record = {
    id: clientProjectId,
    email,
    accountKey: accountKeyFor(person),
    body,
    createdAt: body?.createdAt || new Date().toISOString(),
  };
  const writeDb = await openDb();
  await requestToPromise(
    writeDb.transaction("pendingProjects", "readwrite").objectStore("pendingProjects").put(record),
  );
  writeDb.close();
  notify("projects-changed");
  return record;
}

export async function listPendingJobWalkProjects(person) {
  const email = personEmail(person);
  if (!email) return [];
  const db = await openDb();
  const items = await requestToPromise(
    db.transaction("pendingProjects").objectStore("pendingProjects").getAll(),
  );
  db.close();
  return (items || [])
    .filter((item) => item.email === email)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

async function removePendingJobWalkProject(id) {
  const db = await openDb();
  await requestToPromise(
    db.transaction("pendingProjects", "readwrite").objectStore("pendingProjects").delete(id),
  );
  db.close();
}

let flushingProjects = null;

async function flushProjectsInner(person) {
  const email = personEmail(person);
  if (!email) return { uploaded: 0, needsSignIn: false, numbers: {} };
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { uploaded: 0, needsSignIn: false, numbers: {} };
  }

  const db = await openDb();
  const items = await requestToPromise(
    db.transaction("pendingProjects").objectStore("pendingProjects").getAll(),
  );
  db.close();

  let uploaded = 0;
  const numbers = {};
  const pending = (items || [])
    .filter((item) => item.email === email)
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));

  for (const item of pending) {
    let response;
    try {
      response = await fetch("/api/job-walk-projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item.body),
      });
    } catch {
      break;
    }
    if (response.status === 401) {
      notify("jobwalks-sync", { needsSignIn: true });
      return { uploaded, needsSignIn: true, numbers };
    }
    if (!response.ok) break;
    const data = await response.json().catch(() => ({}));
    const projectNumber = String(data.project?.projectNumber || "").trim();
    if (projectNumber && item.body?.clientProjectId) {
      numbers[item.body.clientProjectId] = projectNumber;
    }
    await removePendingJobWalkProject(item.id);
    uploaded += 1;
  }

  if (uploaded) notify("projects-changed");
  return { uploaded, needsSignIn: false, numbers };
}

export function flushJobWalkProjectQueue(person) {
  if (!flushingProjects) {
    flushingProjects = flushProjectsInner(person).finally(() => {
      flushingProjects = null;
    });
  }
  return flushingProjects;
}
