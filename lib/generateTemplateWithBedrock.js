import {
  BedrockRuntimeClient,
  ConverseCommand,
} from "@aws-sdk/client-bedrock-runtime";
import { awsClientConfig, awsRegion } from "./awsEnv";
import { logAwsError } from "./awsLog";

const MAX_EXAMPLE_CHARS = 8000;
const MAX_TOKENS = 2048;

function text(value) {
  return String(value || "").trim();
}

function bedrockModelId() {
  const id = text(process.env.BEDROCK_MODEL_ID);
  if (!id) {
    const error = new Error("Template generation is not configured.");
    error.status = 503;
    throw error;
  }
  return id;
}

function bedrockClient() {
  if (!awsRegion()) {
    const error = new Error("Template generation is not configured.");
    error.status = 503;
    throw error;
  }
  return new BedrockRuntimeClient(awsClientConfig());
}

export function formatTemplateExamples(templates, templateKind) {
  if (!Array.isArray(templates) || templates.length === 0) {
    return "No existing templates yet. Use clear, field-appropriate " + templateKind + " checklist steps.";
  }

  const blocks = [];
  let total = 0;
  for (const template of templates) {
    const name = text(template.name) || "Unnamed";
    const information = text(template.information);
    const block = `### ${name} - ${templateKind}\n${information}`;
    if (total + block.length > MAX_EXAMPLE_CHARS && blocks.length > 0) break;
    blocks.push(block);
    total += block.length + 2;
  }
  return blocks.join("\n\n");
}

function extractJsonObject(raw) {
  const trimmed = text(raw);
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(trimmed.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

function validateDraft(payload) {
  const name = text(payload?.name);
  const information = String(payload?.information || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .join("\n");
  if (!name || !information) {
    const error = new Error("The AI response was incomplete. Try again or edit the draft.");
    error.status = 502;
    throw error;
  }
  return { name, information };
}

async function converse(client, modelId, systemText, userText) {
  try {
    const response = await client.send(
      new ConverseCommand({
        modelId,
        system: [{ text: systemText }],
        messages: [{ role: "user", content: [{ text: userText }] }],
        inferenceConfig: { maxTokens: MAX_TOKENS, temperature: 0.4 },
      }),
    );
    const parts = response.output?.message?.content || [];
    const textPart = parts.map((part) => part.text || "").join("\n");
    return textPart;
  } catch (error) {
    logAwsError("Bedrock Converse", error);
    const error2 = new Error("Could not generate a template right now. Try again.");
    error2.status = 502;
    throw error2;
  }
}

export async function generateTemplateWithBedrock({ requirements, templates, templateKind }) {
  const userRequirements = text(requirements);
  if (userRequirements.length < 10) {
    const error = new Error("Please describe what you need in at least a few words.");
    error.status = 400;
    throw error;
  }
  if (userRequirements.length > 4000) {
    const error = new Error("Requirements are too long. Please shorten your description.");
    error.status = 400;
    throw error;
  }

  const examples = formatTemplateExamples(templates, templateKind);
  const systemText = `You create ${templateKind} checklist templates for construction and facilities site visits.
Each template has a short name and "information": newline-separated checklist steps (one step per line).
Match the tone, granularity, and style of the example templates when examples are provided.
Do not use markdown, numbering prefixes, or empty lines in information.
Respond with JSON only, no other text: {"name":"...","information":"line1\\nline2\\n..."}`;

  const userText = `Example templates from this company:\n\n${examples}\n\n---\n\nUser requirements:\n${userRequirements}`;

  const client = bedrockClient();
  const modelId = bedrockModelId();

  let raw = await converse(client, modelId, systemText, userText);
  let parsed = extractJsonObject(raw);
  if (!parsed) {
    raw = await converse(
      client,
      modelId,
      systemText,
      `${userText}\n\nReturn valid JSON only. No markdown fences.`,
    );
    parsed = extractJsonObject(raw);
  }
  if (!parsed) {
    const error = new Error("The AI response could not be read. Try Regenerate.");
    error.status = 502;
    throw error;
  }
  return validateDraft(parsed);
}