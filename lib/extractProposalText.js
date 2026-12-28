const PER_FILE_EXCERPT = 15000;
const TOTAL_EXCERPT = 40000;

function text(value) {
  return String(value || "").trim();
}

function extensionFromName(fileName) {
  const match = String(fileName || "").toLowerCase().match(/\.([a-z0-9]+)$/);
  return match ? match[1] : "";
}

export function truncateExcerpt(fullText, maxLen = PER_FILE_EXCERPT) {
  const raw = String(fullText || "");
  if (raw.length <= maxLen) return raw;
  return `${raw.slice(0, maxLen)}\n… [truncated]`;
}

export async function extractTextFromProposalFile({ buffer, fileName, contentType }) {
  const ext = extensionFromName(fileName);
  const type = text(contentType).toLowerCase();

  try {
    if (ext === "txt" || ext === "md" || type === "text/plain" || type === "text/markdown") {
      return buffer.toString("utf8");
    }

    if (ext === "pdf" || type === "application/pdf") {
      const { PDFParse } = await import("pdf-parse");
      const parser = new PDFParse({ data: buffer });
      try {
        const result = await parser.getText();
        return String(result?.text || "");
      } finally {
        await parser.destroy().catch(() => {});
      }
    }

    if (
      ext === "docx" ||
      type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ) {
      const mammoth = await import("mammoth");
      const result = await mammoth.extractRawText({ buffer });

      console.log("Bedrock.result", result);
      
      return String(result?.value || "");
    }
  } catch (cause) {
    const error = new Error(
      "Could not read text from this file. Try another export or use .txt.",
    );
    error.status = 400;
    error.cause = cause;
    throw error;
  }

  const error = new Error("Upload a .pdf, .docx, .txt, or .md file.");
  error.status = 400;
  throw error;
}

export function buildSampleExcerptsForPrompt(samples) {
  const list = Array.isArray(samples) ? samples : [];
  const blocks = [];
  let total = 0;
  for (const sample of list) {
    const name = text(sample.fileName) || "Sample";
    const excerpt = text(sample.textExcerpt);
    if (!excerpt) continue;
    const block = `### ${name}\n${excerpt}`;
    if (total + block.length > TOTAL_EXCERPT && blocks.length > 0) break;
    blocks.push(block);
    total += block.length + 2;
  }
  return blocks.join("\n\n");
}