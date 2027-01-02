import { buildTemplateFromInformation } from "@/lib/buildTemplateFromInformation";
import { errorResponse, json } from "@/lib/http";
import { sendAppAccessEmail } from "@/lib/notify";
import { APP_ACCESS_URL, saveOnboardPerson } from "@/lib/people";
import { createTemplate } from "@/lib/templates";

function text(value) {
  return String(value || "").trim();
}

function onboardBody(body) {
  const explicitPersonName = text(body.personName);
  const explicitTemplateName = text(body.templateName);
  return {
    personName: explicitPersonName || text(body.name),
    companyName: text(body.personCompanyName ?? body.companyName),
    email: body.email,
    mobile: body.mobile,
    zipCode: body.zipCode,
    templateName: explicitTemplateName || (explicitPersonName ? text(body.name) : ""),
    information: String(body.information || ""),
    templateKind: text(body.templateKind) || "Job_Walk",
  };
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const fields = onboardBody(body);

    if (!fields.templateName || !text(fields.information)) {
      return json({ error: "Template name and job walk information are required." }, 400);
    }

    const onboarded = await saveOnboardPerson({
      name: fields.personName,
      companyName: fields.companyName,
      email: fields.email,
      mobile: fields.mobile,
      zipCode: fields.zipCode,
    });

    const built = buildTemplateFromInformation(
      fields.templateName,
      fields.information,
      fields.templateKind,
    );
    const template = await createTemplate({
      companyId: onboarded.companyId,
      name: built.name,
      information: built.information,
      Lines: built.Lines,
      templateKind: built.templateKind,
    });

    try {
      await sendAppAccessEmail({ to: onboarded.email, name: onboarded.name });
    } catch (emailError) {
      console.error("[onboard] welcome email failed", emailError);
    }

    return json({
      ok: true,
      appUrl: APP_ACCESS_URL,
      companyId: onboarded.companyId,
      template,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
