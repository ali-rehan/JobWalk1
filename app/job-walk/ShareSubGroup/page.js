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
import OnSiteShell, { ONSITE } from "@/components/OnSiteShell";
import { formCardSx } from "@/lib/onSiteFormSx";

function noopUpdateLines(lines) {
  return lines;
}

function PublicSharedSubGroupPage() {
  const theme = useTheme();
  const infoCardSx = { ...formCardSx(theme), border: 1, borderColor: "divider" };
  const searchParams = useSearchParams();
  const projectNumber = String(searchParams.get("project") || "").trim();
  const subProjectId = String(searchParams.get("group") || "").trim();
  const token = String(searchParams.get("token") || "").trim();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [project, setProject] = useState(null);
  const [group, setGroup] = useState(null);
  const [surveys, setSurveys] = useState([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError("");
      if (!subProjectId || !projectNumber || !token) {
        setError(
          "This link is missing information. Shared group links must include project, group, and token.",
        );
        setLoading(false);
        return;
      }
      try {
        const params = new URLSearchParams({
          project: projectNumber,
          group: subProjectId,
          token,
        });
        const response = await fetch(`/api/public/share-sub-group?${params.toString()}`);
        const data = await response.json().catch(() => ({}));
        if (cancelled) return;
        if (!response.ok) {
          setError(data.error || "This shared group could not be loaded.");
          return;
        }
        setProject(data.project || null);
        setGroup(data.group || null);
        setSurveys(Array.isArray(data.surveys) ? data.surveys : []);
      } catch {
        if (!cancelled) setError("Network error. Try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [subProjectId, projectNumber, token]);

  const title =
    String(group?.name || "").trim() || subProjectId || "Shared group";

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
      {loading ? <Typography sx={{ color: ONSITE.MUTED }}>Loading shared group…</Typography> : null}
      {error ? <Alert severity="error">{error}</Alert> : null}
      {!loading && !error ? (
        <Stack spacing={2}>
          {project?.name ? (
            <Typography sx={{ color: ONSITE.MUTED, fontSize: "0.9rem" }}>
              {project.name}
              {project.customerName ? ` · ${project.customerName}` : ""}
            </Typography>
          ) : null}
          {surveys.length === 0 ? (
            <Typography sx={{ color: ONSITE.MUTED }}>This group has no surveys to show.</Typography>
          ) : (
            surveys.map((survey) => {
              const lines = Array.isArray(survey.lines) ? survey.lines : [];
              const surveyTitle = survey.surveyName || survey.surveyId || "Survey";
              return (
                <Stack key={survey.surveyId || surveyTitle} spacing={1.5}>
                  <Typography
                    sx={{ fontWeight: 800, fontSize: "1.05rem", color: "text.primary" }}
                  >
                    {surveyTitle}
                  </Typography>
                  {(survey.equipmentTag || survey.typicalFor) && (
                    <Stack spacing={0.75} sx={infoCardSx}>
                      {survey.equipmentTag ? (
                        <Typography
                          sx={{ fontSize: 18, fontWeight: 600, color: "text.primary" }}
                        >
                          Equipment tag: {survey.equipmentTag}
                        </Typography>
                      ) : null}
                      {survey.typicalFor ? (
                        <Typography
                          sx={{ fontSize: 16, fontWeight: 600, color: "text.primary" }}
                        >
                          Quantity (typical): {survey.typicalFor}
                        </Typography>
                      ) : null}
                    </Stack>
                  )}
                  {lines.length === 0 ? (
                    <Typography sx={{ color: ONSITE.MUTED, fontSize: "0.9rem" }}>
                      No information lines in this survey.
                    </Typography>
                  ) : (
                    <Stack spacing={1}>
                      {lines.map((line, index) => (
                        <DisplaySurveyFormEachLine
                          key={line.key || `${survey.surveyId}-${index}-${line.field1 || line}`}
                          index={index}
                          FormLine={line}
                          FormLines={lines}
                          ShareBox={false}
                          NewFormLines={noopUpdateLines}
                          PickCheckBox={false}
                          projectNumber={projectNumber}
                          surveyId={survey.surveyId}
                        />
                      ))}
                    </Stack>
                  )}
                </Stack>
              );
            })
          )}
        </Stack>
      ) : null}
    </OnSiteShell>
  );
}

export default function ShareSubGroupPage() {
  return (
    <Suspense fallback={null}>
      <PublicSharedSubGroupPage />
    </Suspense>
  );
}