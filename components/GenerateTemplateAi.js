"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { ONSITE } from "@/components/OnSiteShell";
import { buildTemplateFromInformation } from "@/lib/buildTemplateFromInformation";

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    bgcolor: "#fff",
    borderRadius: "14px",
  },
};

export default function GenerateTemplateAi() {
  const router = useRouter();
  const [requirements, setRequirements] = useState("");
  const [name, setName] = useState("");
  const [information, setInformation] = useState("");
  const [hasDraft, setHasDraft] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");

  async function runGenerate() {
    setError("");
    setSaveMessage("");
    const trimmed = requirements.trim();
    if (trimmed.length < 10) {
      setError("Please describe what you need in at least a few words.");
      return;
    }
    setGenerating(true);
    try {
      const response = await fetch("/api/templates/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requirements: trimmed }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "Could not generate a template.");
        return;
      }
      const draft = data.draft || {};
      setName(String(draft.name || "").trim());
      setInformation(String(draft.information || "").trim());
      setHasDraft(true);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setGenerating(false);
    }
  }

  async function saveTemplate() {
    setError("");
    setSaveMessage("");
    const payload = buildTemplateFromInformation(name, information);
    if (!payload.name || !payload.information) {
      setError("Template name and job walk steps are required.");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch("/api/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "Could not save this template.");
        return;
      }
      setSaveMessage("Template saved.");
      router.push("/dashboard?tab=setup");
    } catch {
      setError("Network error. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Stack spacing={2}>
      {error ? <Alert severity="error">{error}</Alert> : null}
      {saveMessage ? <Alert severity="success">{saveMessage}</Alert> : null}

      <Typography sx={{ color: ONSITE.MUTED, fontSize: "0.9rem" }}>
        Describe the job walk you want. The AI uses your company&apos;s existing templates as style
        examples.
      </Typography>

      <TextField
        label="Your requirements"
        value={requirements}
        onChange={(event) => setRequirements(event.target.value)}
        multiline
        minRows={5}
        fullWidth
        placeholder="Example: Roof inspection for a flat commercial building. Include safety, drainage, and membrane condition."
        sx={fieldSx}
      />

      <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
        <Button
          variant="contained"
          onClick={runGenerate}
          disabled={generating}
          sx={{ borderRadius: "14px", fontWeight: 700, textTransform: "none" }}
        >
          {generating ? "Generating…" : "Generate"}
        </Button>
        <Button
          variant="outlined"
          onClick={runGenerate}
          disabled={generating || !hasDraft}
          sx={{ borderRadius: "14px", fontWeight: 700, textTransform: "none" }}
        >
          Regenerate
        </Button>
      </Stack>

      {hasDraft ? (
        <Stack
          spacing={2}
          sx={{
            bgcolor: "#fff",
            borderRadius: "20px",
            p: 2,
            boxShadow: "0 8px 24px rgba(27,36,48,0.06)",
          }}
        >
          <Typography sx={{ fontWeight: 700, color: ONSITE.NAVY }}>Draft template</Typography>
          <TextField
            label="Template name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            fullWidth
            sx={fieldSx}
          />
          <TextField
            label="Job Walk Steps"
            value={information}
            onChange={(event) => setInformation(event.target.value)}
            required
            multiline
            minRows={8}
            fullWidth
            sx={fieldSx}
          />
          <Typography color="text.secondary" variant="body2">
            One step per line. Remove empty lines before saving.
          </Typography>
        </Stack>
      ) : null}

      <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ pt: 1 }}>
        <Button
          variant="contained"
          onClick={saveTemplate}
          disabled={saving || !hasDraft}
          sx={{
            borderRadius: "14px",
            fontWeight: 700,
            textTransform: "none",
            bgcolor: ONSITE.ORANGE,
            "&:hover": { bgcolor: "#DC7A16" },
          }}
        >
          {saving ? "Saving…" : "Save template"}
        </Button>
        <Button
          variant="text"
          onClick={() => router.push("/dashboard?tab=setup")}
          sx={{ borderRadius: "14px", fontWeight: 600, textTransform: "none", color: ONSITE.NAVY }}
        >
          Back to Setup
        </Button>
      </Stack>
    </Stack>
  );
}