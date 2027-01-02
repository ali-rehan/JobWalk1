"use client";

import { useMemo, useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import Link from "@mui/material/Link";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import Step from "@mui/material/Step";
import StepLabel from "@mui/material/StepLabel";
import Stepper from "@mui/material/Stepper";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import { ONSITE } from "@/components/OnSiteShell";
import SurveyFormEachLine from "@/components/SurveyFormEachLine";
import { TEMPLATE_KIND_OPTIONS } from "@/components/GenerateTemplateAi";
import { buildTemplateFromInformation } from "@/lib/buildTemplateFromInformation";
import { formCardSx, formFieldSx, outlineButtonSx } from "@/lib/onSiteFormSx";

const STEPS = ["Generate", "Preview", "Join"];
const APP_URL = "https://apps.jobwalkapp.com";

const emptyForm = {
  name: "",
  personCompanyName: "",
  email: "",
  mobile: "",
  zipCode: "",
};

function noopUpdateLines(lines) {
  return lines;
}

export default function OnboardingsWizard() {
  const theme = useTheme();
  const fieldSx = formFieldSx(theme);
  const cardSx = formCardSx(theme);
  const secondaryBtnSx = outlineButtonSx(theme);

  const [activeStep, setActiveStep] = useState(0);
  const [requirements, setRequirements] = useState("");
  const [templateKind, setTemplateKind] = useState("Job_Walk");
  const [name, setName] = useState("");
  const [information, setInformation] = useState("");
  const [hasDraft, setHasDraft] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState("");
  const [joined, setJoined] = useState(false);

  const previewLines = useMemo(() => {
    if (!hasDraft) return [];
    return buildTemplateFromInformation(name, information, templateKind).Lines;
  }, [hasDraft, name, information, templateKind]);

  function updateForm(field) {
    return (event) =>
      setForm((current) => ({ ...current, [field]: event.target.value }));
  }

  async function runGenerate() {
    setError("");
    const trimmed = requirements.trim();
    if (trimmed.length < 10) {
      setError("Please describe what you need in at least a few words.");
      return;
    }
    setGenerating(true);
    try {
      const response = await fetch("/api/public/onboard/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requirements: trimmed, templateKind }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "Could not generate a template.");
        return;
      }
      const draft = data.draft || data;
      setName(String(draft.name || "").trim());
      setInformation(String(draft.information || "").trim());
      setHasDraft(true);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setGenerating(false);
    }
  }

  function goToPreview() {
    setError("");
    const payload = buildTemplateFromInformation(name, information, templateKind);
    if (!payload.name || !payload.information) {
      setError("Template name and job walk steps are required.");
      return;
    }
    setActiveStep(1);
  }

  async function onJoin(event) {
    event.preventDefault();
    setError("");
    const payload = buildTemplateFromInformation(name, information, templateKind);
    if (!payload.name || !payload.information) {
      setError("Template name and job walk steps are required.");
      return;
    }
    setJoining(true);
    try {
      const response = await fetch("/api/public/onboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          personCompanyName: form.personCompanyName,
          email: form.email,
          mobile: form.mobile,
          zipCode: form.zipCode,
          templateName: payload.name,
          information: payload.information,
          templateKind: payload.templateKind,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(
          data.error ||
            (response.status === 409
              ? `This company and zip are already set up. Sign in at ${APP_URL}.`
              : "Could not complete signup."),
        );
        return;
      }
      setJoined(true);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setJoining(false);
    }
  }

  return (
    <Stack spacing={2}>
      <Typography sx={{ fontWeight: 700, fontSize: "1.15rem" }}>Onboardings</Typography>

      <Stepper activeStep={activeStep} alternativeLabel>
        {STEPS.map((label) => (
          <Step key={label}>
            <StepLabel>{label}</StepLabel>
          </Step>
        ))}
      </Stepper>

      {error ? <Alert severity="error">{error}</Alert> : null}

      {activeStep === 0 ? (
        <Stack spacing={2}>
          <Typography sx={{ color: theme.palette.text.secondary, fontSize: "0.9rem" }}>
            Describe the job walk or Survey/Inspection you want. For example: Roof inspection for a
            flat commercial building. Include safety, drainage, and membrane condition. Or, Rooftop
            package unit replacement..
          </Typography>

          <FormControl fullWidth required sx={fieldSx}>
            <InputLabel id="onboardings-template-kind-label">Template type</InputLabel>
            <Select
              labelId="onboardings-template-kind-label"
              label="Template type"
              value={templateKind}
              onChange={(event) => setTemplateKind(event.target.value)}
            >
              {TEMPLATE_KIND_OPTIONS.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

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
              sx={{ ...secondaryBtnSx, fontWeight: 700, textTransform: "none" }}
            >
              Regenerate
            </Button>
          </Stack>

          {hasDraft ? (
            <Stack spacing={2} sx={cardSx}>
              <Typography sx={{ fontWeight: 700 }}>Draft template</Typography>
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

          <Button
            variant="contained"
            onClick={goToPreview}
            disabled={!hasDraft}
            sx={{
              borderRadius: "14px",
              fontWeight: 700,
              textTransform: "none",
              bgcolor: ONSITE.ORANGE,
              "&:hover": { bgcolor: "#DC7A16" },
            }}
          >
            Preview Template
          </Button>
        </Stack>
      ) : null}

      {activeStep === 1 ? (
        <Stack spacing={1.5}>
          <Typography variant="subtitle1">{name}</Typography>
          {previewLines.length === 0 ? (
            <Typography sx={{ color: theme.palette.text.secondary }}>
              This template has no steps.
            </Typography>
          ) : (
            previewLines.map((line, index) => (
              <SurveyFormEachLine
                key={line.key || `${index}-${line.field1}`}
                index={index}
                FormLine={line}
                FormLines={previewLines}
                ShareBox={false}
                NewFormLines={noopUpdateLines}
                PickCheckBox={false}
              />
            ))
          )}
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ pt: 1 }}>
            <Button
              variant="contained"
              onClick={() => {
                setError("");
                setActiveStep(2);
              }}
              sx={{
                borderRadius: "14px",
                fontWeight: 700,
                textTransform: "none",
                bgcolor: ONSITE.ORANGE,
                "&:hover": { bgcolor: "#DC7A16" },
              }}
            >
              Use this Template for your next Job Walk or Survey
            </Button>
            <Button
              variant="outlined"
              onClick={() => {
                setError("");
                setActiveStep(0);
              }}
              sx={{ ...secondaryBtnSx, fontWeight: 700, textTransform: "none" }}
            >
              Back
            </Button>
          </Stack>
        </Stack>
      ) : null}

      {activeStep === 2 ? (
        <Stack spacing={2}>
          {joined ? (
            <Alert severity="success">
              Check your email for access details, then go to{" "}
              <Link href={APP_URL} target="_blank" rel="noopener noreferrer">
                {APP_URL}
              </Link>
              .
            </Alert>
          ) : (
            <>
              <Typography sx={{ color: theme.palette.text.secondary }}>
                You can use this template for free. However, following information is needed to
                setup your access to the application so you can view and save the Job Walk or survey
                results.
              </Typography>
              <Stack component="form" spacing={2} onSubmit={onJoin} sx={cardSx}>
                <TextField
                  label="Your name"
                  value={form.name}
                  onChange={updateForm("name")}
                  required
                  sx={fieldSx}
                />
                <TextField
                  label="Your company name"
                  value={form.personCompanyName}
                  onChange={updateForm("personCompanyName")}
                  required
                  sx={fieldSx}
                />
                <TextField
                  label="Company Email"
                  type="email"
                  value={form.email}
                  onChange={updateForm("email")}
                  required
                  sx={fieldSx}
                />
                <TextField
                  label="Mobile number"
                  type="tel"
                  value={form.mobile}
                  onChange={updateForm("mobile")}
                  required
                  sx={fieldSx}
                />
                <TextField
                  label="Office Zip code"
                  value={form.zipCode}
                  onChange={updateForm("zipCode")}
                  required
                  inputProps={{ inputMode: "numeric" }}
                  sx={fieldSx}
                />
                <Button
                  type="submit"
                  variant="contained"
                  disabled={joining}
                  sx={{
                    minHeight: 46,
                    borderRadius: "14px",
                    bgcolor: ONSITE.ORANGE,
                    fontWeight: 700,
                    boxShadow: "none",
                    "&:hover": { bgcolor: "#DC7A16", boxShadow: "none" },
                  }}
                >
                  {joining ? "Saving…" : "Join"}
                </Button>
              </Stack>
              <Button
                variant="outlined"
                onClick={() => {
                  setError("");
                  setActiveStep(1);
                }}
                sx={{ ...secondaryBtnSx, fontWeight: 700, textTransform: "none", alignSelf: "flex-start" }}
              >
                Back
              </Button>
            </>
          )}
        </Stack>
      ) : null}
    </Stack>
  );
}
