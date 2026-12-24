import { putItem, queryByPkAndSkPrefix, queryGsi2 } from "./dynamodb";
import { parseData, personKeysFromEmail, projectOwnerGsi } from "./keys";
import { placeholderProject } from "./projectContent";

export async function listProjectsForEmail(email) {
  const items = await queryGsi2(projectOwnerGsi(email));
  return items
    .map((item) => {
      const parsed = parseData(item);
      if (!parsed.data?.projectId) return null;
      const extra = placeholderProject(parsed.data.projectId);
      return {
        projectId: parsed.data.projectId,
        checkedInAt: parsed.data.checkedInAt || null,
        checkedOutAt: parsed.data.checkedOutAt || null,
        ...extra,
        ...parsed.data,
      };
    })
    .filter(Boolean);
}

export async function saveProjectNote({ email, projectId, note }) {
  const now = new Date().toISOString();
  const person = personKeysFromEmail(email);
  const sk1 = `Note::ContractorCheckIn::${projectId}::${now}`;
  await putItem({
    pk1: person.pk1,
    sk1,
    gsi1Pk2: `notes::ContractorCheckIn::${email}`,
    gsi1Sk2: sk1,
    dataJSON: JSON.stringify({
      email,
      projectId,
      note,
      createdAt: now,
    }),
  });
  return { createdAt: now };
}

export async function saveProjectNameplate({ email, projectId, text, s3Key, createdAt }) {
  const now = createdAt || new Date().toISOString();
  const person = personKeysFromEmail(email);
  const sk1 = `Nameplate::ContractorCheckIn::${projectId}::${now}`;
  await putItem({
    pk1: person.pk1,
    sk1,
    gsi1Pk2: `nameplates::ContractorCheckIn::${email}`,
    gsi1Sk2: sk1,
    dataJSON: JSON.stringify({
      email,
      projectId,
      text,
      s3Key,
      createdAt: now,
    }),
  });
  return { createdAt: now, sk1 };
}

export async function listProjectNameplates({ email, projectId }) {
  const person = personKeysFromEmail(email);
  const prefix = `Nameplate::ContractorCheckIn::${projectId}::`;
  const items = await queryByPkAndSkPrefix(person.pk1, prefix);
  return items
    .map((item) => {
      const parsed = parseData(item);
      if (!parsed?.data?.s3Key) return null;
      return {
        sk1: item.sk1,
        projectId: parsed.data.projectId,
        text: parsed.data.text || "",
        createdAt: parsed.data.createdAt || null,
        imageUrl: `/api/nameplates?photo=${encodeURIComponent(item.sk1)}`,
      };
    })
    .filter(Boolean)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export async function saveCheckEvent({ email, projectId, type }) {
  const now = new Date().toISOString();
  const person = personKeysFromEmail(email);
  const sk1 = `${type}::ContractorCheckIn::${projectId}::${now}`;
  await putItem({
    pk1: person.pk1,
    sk1,
    gsi1Pk2: `events::ContractorCheckIn::${email}`,
    gsi1Sk2: sk1,
    dataJSON: JSON.stringify({
      email,
      projectId,
      type,
      at: now,
    }),
  });
  return { at: now };
}
