import {
  BedrockRuntimeClient,
  ConverseCommand,
} from "@aws-sdk/client-bedrock-runtime";
import { awsClientConfig, awsRegion } from "./awsEnv";
import { buildSampleExcerptsForPrompt } from "./extractProposalText";
import { logAwsError } from "./awsLog";

const MAX_STRATEGY = 4000;
const MAX_PROPOSED_WORK = 2000;
const MAX_TOKENS = 4096;

function text(value) {
  return String(value || "").trim();
}

function bedrockModelId() {
  const id = text(process.env.BEDROCK_MODEL_ID);
  if (!id) {
    const error = new Error("Proposal generation is not configured.");
    error.status = 503;
    throw error;
  }
  return id;
}

function bedrockClient() {
  if (!awsRegion()) {
    const error = new Error("Proposal generation is not configured.");
    error.status = 503;
    throw error;
  }
  return new BedrockRuntimeClient(awsClientConfig());
}

function formatSurveyProposals(surveyProposals, contextSurveys) {
  const byId = new Map((contextSurveys || []).map((s) => [s.surveyId, s]));
  const items = Array.isArray(surveyProposals) ? surveyProposals : [];
  return items
    .map((item) => {
      const surveyId = text(item.surveyId);
      const proposedWork = text(item.proposedWork).slice(0, MAX_PROPOSED_WORK);
      const ctx = byId.get(surveyId);
      const surveyName = text(item.surveyName) || text(ctx?.surveyName) || surveyId;
      const findings = text(ctx?.findings);
      return [
        `## Survey: ${surveyName}`,
        `Proposed work (contractor scope):`,
        proposedWork || "(none specified)",
        `Job walk findings:`,
        findings || "(no line items recorded)",
      ].join("\n");
    })
    .join("\n\n");
}

function formatProjectHeader(context) {
  const project = context?.project || {};
  const lines = [
    context?.groupName ? `Group: ${context.groupName}` : "",
    project.name ? `Project: ${project.name}` : "",
    project.customerName ? `Customer: ${project.customerName}` : "",
    project.address ? `Site: ${project.address}` : "",
  ].filter(Boolean);
  return lines.join("\n");
}

async function converse(client, modelId, systemText, userText) {
  try {
    const response = await client.send(
      new ConverseCommand({
        modelId,
        system: [{ text: systemText }],
        messages: [{ role: "user", content: [{ text: userText }] }],
        inferenceConfig: { maxTokens: MAX_TOKENS, temperature: 0.35 },
      }),
    );
    const parts = response.output?.message?.content || [];
    return parts.map((part) => part.text || "").join("\n").trim();
  } catch (error) {
    logAwsError("Bedrock Converse proposal", error);
    const error2 = new Error("Could not generate a proposal right now. Try again.");
    error2.status = 502;
    throw error2;
  }
}

export async function generateProposalWithBedrock({
  strategy,
  surveyProposals,
  groupContext,
  sampleProposals,
}) {
  const strategyText = text(strategy);
  if (strategyText.length < 20) {
    const error = new Error("Please describe your strategy in at least a few words.");
    error.status = 400;
    throw error;
  }
  if (strategyText.length > MAX_STRATEGY) {
    const error = new Error("Strategy text is too long. Please shorten it.");
    error.status = 400;
    throw error;
  }

  const samplesBlock = buildSampleExcerptsForPrompt(sampleProposals);
  const surveyBlock = formatSurveyProposals(surveyProposals, groupContext?.surveys);
  const header = formatProjectHeader(groupContext);

  const systemText = `You are an experienced construction and building-services contractor writing a client-facing project proposal.
Write in clear, professional prose. Structure the proposal with sections that match the surveys and proposed scopes provided.
Use the job walk findings as evidence and justification. Mirror the tone and formatting habits of the sample proposals when samples are provided.
Do not invent site conditions that contradict the job walk findings. Output the proposal document only (markdown is OK).`;

  const userText = `Project context:
${header}

---

Contractor strategy and competitive advantage:
${strategyText}

---

Scope by survey (proposed work + job walk evidence):
${surveyBlock}

---

Reference sample proposals (look for heading of scope of work, exclusion, not included, type sections only):
${samplesBlock || "No samples selected."}

---

Write scope of work and exclusion sections only.`;

console.log("Bedrock.surveyBlock", surveyBlock);
console.log("Bedrock.userText", userText);

  const client = bedrockClient();
  const modelId = bedrockModelId();
  const body = await converse(client, modelId, systemText, userText);
  if (!body) {
    const error = new Error("The AI returned an empty proposal. Try again.");
    error.status = 502;
    throw error;
  }
  return body;
}