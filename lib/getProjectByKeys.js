import { getItem } from "./dynamodb";
import { parseData } from "./keys";
import { placeholderProject } from "./projectContent";

export async function getProjectByKeys(pk1, sk1) {
  if (!pk1 || !sk1) return null;

  const item = await getItem({ pk1, sk1 });
  const parsed = parseData(item);
  if (!parsed) return null;

  const projectId =
    parsed.data?.projectId ||
    parsed.data?.id ||
    String(sk1).split("::").pop() ||
    "unknown";

  const extra = placeholderProject(projectId);

  return {
    projectId,
    checkedInAt: parsed.data?.checkedInAt || null,
    checkedOutAt: parsed.data?.checkedOutAt || null,
    ...extra,
    ...parsed.data,
    dynamoKeys: { pk1, sk1 },
  };
}
