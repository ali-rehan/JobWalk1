"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import DisplaySurveyFormEachLine from "@/components/DisplaySurveyFormEachLine";
import OnSiteShell from "@/components/OnSiteShell";
import { formCardSx } from "@/lib/onSiteFormSx";

function noopUpdateLines(lines) {
  return lines;
}

function PublicSharedSurveyPage() {
  const theme = useTheme();
  const infoCardSx = { ...formCardSx(theme), border: 1, borderColor: "divider" };
  const searchParams = useSearchParams();
  const surveyId = String(searchParams.get("surveyId") || "").trim();
  const projectNumber = String(searchParams.get("project") || "").trim();
  const token = String(searchParams.get("token") || "").trim();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [survey, setSurvey] = useState(null);
  const [project, setProject] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError("");
      if (!surveyId || !projectNumber || !token) {
        setError(
          "This link is missing information. Shared survey links must include survey, project, and token.",
        );
        setLoading(false);
        return;
      }
      try {
        const params = new URLSearchParams({
          surveyId,
          project: projectNumber,
          token,
        });
        const response = await fetch(`/api/public/share-survey?${params.toString()}`);
        const data = await response.json().catch(() => ({}));
        if (cancelled) return;
        if (!response.ok) {
          setError(data.error || "This shared survey could not be loaded.");
          return;
        }
        setSurvey(data.survey || null);
        setProject(data.project || null);
      } catch {
        if (!cancelled) setError("Network error. Try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [surveyId, projectNumber, token]);

  const lines = Array.isArray(survey?.lines) ? survey.lines : [];
  const title = survey?.surveyName || "Shared survey";

  return (
    <OnSiteShell
      backLabel="Sign in"
      title={title}
      onBack={() => {
        window.location.href = "/";
      }}
      action={
        <Button component={Link} href="/" sx={{ color: "#fff", fontSize: "0.82rem", textTransform: "none" }}>
          Job Walk
        </Button>
      }
    >
      {loading ? (
        <Typography sx={{ color: "text.secondary" }}>Loading shared survey…</Typography>
      ) : null}
      {error ? <Alert severity="error">{error}</Alert> : null}
      {!loading && !error && survey ? (
        <Stack spacing={2}>
          {project?.name ? (
            <Typography sx={{ color: "text.secondary", fontSize: "0.9rem" }}>
              {project.name}
              {project.customerName ? ` · ${project.customerName}` : ""}
            </Typography>
          ) : null}
          <Stack spacing={1.5} sx={infoCardSx}>
            {survey.surveyName ? (
              <Typography sx={{ fontSize: 18, fontWeight: 700, color: "text.primary" }}>
                {survey.surveyName}
              </Typography>
            ) : null}
            {survey.equipmentTag ? (
              <Typography sx={{ fontSize: 20, fontWeight: 600, color: "text.primary" }}>
                Equipment tag: {survey.equipmentTag}
              </Typography>
            ) : null}
            {survey.typicalFor ? (
              <Typography sx={{ fontSize: 16, fontWeight: 600, color: "text.primary" }}>
                Quantity (typical): {survey.typicalFor}
              </Typography>
            ) : null}
          </Stack>
          {lines.length === 0 ? (
            <Typography sx={{ color: "text.secondary" }}>
              This survey has no information lines.
            </Typography>
          ) : (
            <Stack spacing={1}>
              {lines.map((line, index) => (
                <DisplaySurveyFormEachLine
                  key={line.key || `${index}-${line.field1 || line}`}
                  index={index}
                  FormLine={line}
                  FormLines={lines}
                  ShareBox={false}
                  NewFormLines={noopUpdateLines}
                  PickCheckBox={false}
                  projectNumber={projectNumber}
                  surveyId={surveyId}
                />
              ))}
            </Stack>
          )}
        </Stack>
      ) : null}
    </OnSiteShell>
  );
}

export default function ShareSurveyPage() {
  return (
    <Suspense fallback={null}>
      <PublicSharedSurveyPage />
    </Suspense>
  );
}