"use client";

import { useEffect, useRef, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import ClipboardCopy from "@/components/ClipboardCopy";
import { ONSITE } from "@/components/OnSiteShell";

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    bgcolor: "#fff",
    borderRadius: "14px",
  },
};

const steps = ["Strategy", "Samples", "Generate"];

export default function GenerateProposal({ projectNumber, subProjectId }) {
  const [step, setStep] = useState(0);
  const [loadingContext, setLoadingContext] = useState(true);
  const [contextError, setContextError] = useState("");
  const [groupName, setGroupName] = useState("");
  const [surveys, setSurveys] = useState([]);
  const [strategy, setStrategy] = useState("");
  const [surveyProposedWork, setSurveyProposedWork] = useState({});
  const [samples, setSamples] = useState([]);
  const [selectedSampleIds, setSelectedSampleIds] = useState(() => new Set());
  const [loadingSamples, setLoadingSamples] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generatedBody, setGeneratedBody] = useState("");
  const [generatedId, setGeneratedId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const fileInputRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoadingContext(true);
      setContextError("");
      const params = new URLSearchParams({
        project: projectNumber,
        group: subProjectId,
      });
      try {
        const response = await fetch(`/api/proposals/group-context?${params.toString()}`);
        const data = await response.json().catch(() => ({}));
        if (cancelled) return;
        if (!response.ok) {
          setContextError(data.error || "Could not load this group.");
          return;
        }
        setGroupName(data.groupName || "");
        const list = Array.isArray(data.surveys) ? data.surveys : [];
        setSurveys(list);
        const initial = {};
        for (const survey of list) {
          initial[survey.surveyId] = "";
        }
        setSurveyProposedWork(initial);
      } catch {
        if (!cancelled) setContextError("Network error. Try again.");
      } finally {
        if (!cancelled) setLoadingContext(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [projectNumber, subProjectId]);

  async function loadSamples() {
    setLoadingSamples(true);
    setError("");
    try {
      const response = await fetch("/api/proposals/samples");
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "Could not load sample proposals.");
        setSamples([]);
        return;
      }
      setSamples(Array.isArray(data.proposals) ? data.proposals : []);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoadingSamples(false);
    }
  }

  useEffect(() => {
    if (step === 1) loadSamples();
  }, [step]);

  function setProposedWork(surveyId, value) {
    setSurveyProposedWork((current) => ({ ...current, [surveyId]: value }));
  }

  function toggleSample(proposalId, checked) {
    setSelectedSampleIds((current) => {
      const next = new Set(current);
      if (checked) next.add(proposalId);
      else next.delete(proposalId);
      return next;
    });
  }

  function validateStep1() {
    const trimmedStrategy = strategy.trim();
    if (trimmedStrategy.length < 20) {
      setError("Describe your strategy in at least a few words (20+ characters).");
      return false;
    }
    for (const survey of surveys) {
      if (!String(surveyProposedWork[survey.surveyId] || "").trim()) {
        setError(`Describe proposed work for "${survey.surveyName || survey.surveyId}".`);
        return false;
      }
    }
    setError("");
    return true;
  }

  function validateStep2() {
    if (selectedSampleIds.size === 0) {
      setError("Select at least one uploaded sample proposal.");
      return false;
    }
    setError("");
    return true;
  }

  function goNext() {
    if (step === 0 && !validateStep1()) return;
    if (step === 1 && !validateStep2()) return;
    setStep((current) => Math.min(current + 1, 2));
  }

  function goBack() {
    setError("");
    setStep((current) => Math.max(current - 1, 0));
  }

  async function onUploadFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    setError("");
    setNotice("");
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch("/api/proposals/samples", {
        method: "POST",
        body: form,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "Could not upload this file.");
        return;
      }
      setNotice(`Uploaded ${data.proposal?.fileName || "file"}.`);
      await loadSamples();
      if (data.proposal?.proposalId) {
        setSelectedSampleIds((current) => new Set(current).add(data.proposal.proposalId));
      }
    } catch {
      setError("Network error. Try again.");
    } finally {
      setUploading(false);
    }
  }

  async function runGenerate() {
    setError("");
    setNotice("");
    setGenerating(true);
    try {
      const surveyProposals = surveys.map((survey) => ({
        surveyId: survey.surveyId,
        proposedWork: String(surveyProposedWork[survey.surveyId] || "").trim(),
      }));
      const response = await fetch("/api/proposals/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectNumber,
          subProjectId,
          strategy: strategy.trim(),
          surveyProposals,
          sampleProposalIds: [...selectedSampleIds],
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "Could not generate the proposal.");
        return;
      }
      setGeneratedBody(String(data.body || ""));
      setGeneratedId(String(data.generatedProposalId || ""));
      setNotice("Proposal saved to your account.");
    } catch {
      setError("Network error. Try again.");
    } finally {
      setGenerating(false);
    }
  }

  if (loadingContext) {
    return <Typography sx={{ color: ONSITE.MUTED }}>Loading group…</Typography>;
  }
  if (contextError) {
    return <Alert severity="error">{contextError}</Alert>;
  }

  return (
    <Stack spacing={2}>
      <Box>
        <Typography sx={{ color: ONSITE.MUTED, fontSize: "0.82rem" }}>
          {steps[step]} · Step {step + 1} of 3
        </Typography>
        <Typography sx={{ fontWeight: 800, fontSize: "1.45rem", color: ONSITE.NAVY, lineHeight: 1.2 }}>
          Generate proposal
        </Typography>
        {groupName ? (
          <Typography sx={{ color: ONSITE.MUTED, mt: 0.4 }}>{groupName}</Typography>
        ) : null}
      </Box>

      {error ? <Alert severity="error">{error}</Alert> : null}
      {notice ? <Alert severity="success">{notice}</Alert> : null}

      {step === 0 ? (
        <Stack spacing={2}>
          <TextField
            label="Your strategy and advantage"
            value={strategy}
            onChange={(event) => setStrategy(event.target.value)}
            multiline
            minRows={4}
            fullWidth
            helperText="Past experience and what gives you an edge on this type of project."
            sx={fieldSx}
          />
          <Typography sx={{ fontWeight: 700, color: ONSITE.NAVY, fontSize: "0.95rem" }}>
            Proposed work by survey
          </Typography>
          {surveys.map((survey) => (
            <Box key={survey.surveyId}>
              <Typography sx={{ fontWeight: 700, color: ONSITE.NAVY, mb: 0.75 }}>
                {survey.surveyName || survey.surveyId}
              </Typography>
              <TextField
                label="What work are you proposing for this survey?"
                value={surveyProposedWork[survey.surveyId] || ""}
                onChange={(event) => setProposedWork(survey.surveyId, event.target.value)}
                multiline
                minRows={3}
                fullWidth
                sx={fieldSx}
              />
            </Box>
          ))}
        </Stack>
      ) : null}

      {step === 1 ? (
        <Stack spacing={1.5}>
          <Typography sx={{ color: ONSITE.MUTED, fontSize: "0.9rem" }}>
            Upload successful proposals similar to this work, then select which samples the AI should
            follow.
          </Typography>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.txt,.md"
            hidden
            onChange={onUploadFile}
          />
          <Button
            variant="outlined"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            sx={{ borderRadius: "14px", alignSelf: "flex-start" }}
          >
            {uploading ? "Uploading…" : "Upload proposal"}
          </Button>
          {loadingSamples ? (
            <Typography sx={{ color: ONSITE.MUTED }}>Loading samples…</Typography>
          ) : samples.length === 0 ? (
            <Typography sx={{ color: ONSITE.MUTED }}>No samples yet. Upload one above.</Typography>
          ) : (
            <Stack spacing={0.5}>
              {samples.map((sample) => (
                <Box
                  key={sample.proposalId}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                    bgcolor: "#fff",
                    borderRadius: "14px",
                    px: 1,
                    py: 0.5,
                    boxShadow: "0 4px 16px rgba(27,36,48,0.05)",
                  }}
                >
                  <Checkbox
                    checked={selectedSampleIds.has(sample.proposalId)}
                    onChange={(event) => toggleSample(sample.proposalId, event.target.checked)}
                  />
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 600, fontSize: "0.9rem" }} noWrap>
                      {sample.fileName}
                    </Typography>
                    {sample.createdAt ? (
                      <Typography sx={{ color: ONSITE.MUTED, fontSize: "0.75rem" }}>
                        {new Date(sample.createdAt).toLocaleString()}
                      </Typography>
                    ) : null}
                  </Box>
                </Box>
              ))}
            </Stack>
          )}
        </Stack>
      ) : null}

      {step === 2 ? (
        <Stack spacing={2}>
          <Typography sx={{ color: ONSITE.MUTED, fontSize: "0.9rem" }}>
            {surveys.length} survey{surveys.length === 1 ? "" : "s"} · {selectedSampleIds.size} sample
            {selectedSampleIds.size === 1 ? "" : "s"} selected
          </Typography>
          {!generatedBody ? (
            <Button
              variant="contained"
              disabled={generating}
              onClick={runGenerate}
              sx={{
                bgcolor: ONSITE.ORANGE,
                "&:hover": { bgcolor: "#DC7A16" },
                borderRadius: "14px",
                minHeight: 48,
              }}
            >
              {generating ? "Generating…" : "Generate proposal"}
            </Button>
          ) : (
            <>
              <TextField
                value={generatedBody}
                multiline
                minRows={14}
                fullWidth
                InputProps={{ readOnly: true }}
                sx={fieldSx}
              />
              <ClipboardCopy copyText={generatedBody} newtitle={groupName || "Proposal"} />
              {generatedId ? (
                <Typography sx={{ color: ONSITE.MUTED, fontSize: "0.82rem" }}>
                  Saved as {generatedId}
                </Typography>
              ) : null}
              <Button
                variant="outlined"
                disabled={generating}
                onClick={runGenerate}
                sx={{ borderRadius: "14px" }}
              >
                {generating ? "Regenerating…" : "Regenerate"}
              </Button>
            </>
          )}
        </Stack>
      ) : null}

      <Stack direction="row" spacing={1}>
        {step > 0 ? (
          <Button variant="outlined" onClick={goBack} sx={{ flex: 1, borderRadius: "14px" }}>
            Back
          </Button>
        ) : null}
        {step < 2 ? (
          <Button
            variant="contained"
            onClick={goNext}
            sx={{
              flex: 1,
              borderRadius: "14px",
              bgcolor: ONSITE.ORANGE,
              "&:hover": { bgcolor: "#DC7A16" },
            }}
          >
            Next
          </Button>
        ) : null}
      </Stack>
    </Stack>
  );
}