import { requireCompanyPerson } from "@/lib/companyContext";
import { errorResponse, json } from "@/lib/http";
import { personKeysFromEmail } from "@/lib/keys";
import {
  createSampleProposal,
  listSampleProposals,
} from "@/lib/sampleProposals";

const MAX_BYTES = 10 * 1024 * 1024;

export async function GET() {
  try {
    const { session } = await requireCompanyPerson();
    const personPk1 = personKeysFromEmail(session.email).pk1;
    const proposals = await listSampleProposals(personPk1);
    return json({ proposals });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request) {
  try {
    const { session } = await requireCompanyPerson();
    const form = await request.formData();
    const file = form.get("file");
    if (!file || typeof file.arrayBuffer !== "function") {
      return json({ error: "Choose a file to upload." }, 400);
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.length === 0) {
      return json({ error: "The file is empty." }, 400);
    }
    if (buffer.length > MAX_BYTES) {
      return json({ error: "File is too large. Maximum size is 10 MB." }, 400);
    }
    const proposal = await createSampleProposal({
      email: session.email,
      fileName: file.name || "proposal.txt",
      contentType: file.type || "",
      buffer,
    });
    return json({ proposal });
  } catch (error) {
    if (!error?.status || error.status >= 500) {
      console.error("POST /api/proposals/samples", error);
    }
    return errorResponse(error);
  }
}