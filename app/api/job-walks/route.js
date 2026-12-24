import { requireCompanyPerson } from "@/lib/companyContext";
import { errorResponse, json } from "@/lib/http";
import { createJobWalk, listJobWalks } from "@/lib/jobWalks";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function defaultRange() {
  const to = new Date();
  const from = new Date();
  from.setDate(to.getDate() - 30);
  const format = (date) => {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
  };
  return { from: format(from), to: format(to) };
}

export async function GET(request) {
  try {
    const { companyId } = await requireCompanyPerson();
    const url = new URL(request.url);
    const fallback = defaultRange();
    const from = url.searchParams.get("from") || fallback.from;
    const to = url.searchParams.get("to") || fallback.to;
    if (!DATE.test(from) || !DATE.test(to) || from > to) {
      return json({ error: "Choose a valid from and to date." }, 400);
    }
    const jobWalks = await listJobWalks({ companyId, from, to });
    return json({ jobWalks });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request) {
  try {
    const { companyId, person } = await requireCompanyPerson();
    const body = await request.json();
    const jobWalk = await createJobWalk({ companyId, person, body });
    return json({ jobWalk });
  } catch (error) {
    return errorResponse(error);
  }
}
