"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import OnSiteShell, { ONSITE } from "@/components/OnSiteShell";
import SurveyVisitCard from "@/components/SurveyVisitCard";
import { useSignedInPerson } from "@/components/useSignedInPerson";
import { formatWalkTime } from "@/lib/homeCalendar";
import { surveyCardSubtitle, surveyDisplayTitle } from "@/lib/surveyDisplay";
import { usePageDebug } from "@/lib/usePageDebug";

function initials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "JW";
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

export default function JobWalkProjectPage() {
  const router = useRouter();
  const params = useParams();
  const projectNumber = String(params?.projectNumber || "").trim();
  const { person, ready } = useSignedInPerson();
  const [project, setProject] = useState(null);
  const [walks, setWalks] = useState([]);
  const [surveys, setSurveys] = useState([]);
  const [error, setError] = useState("");

  usePageDebug(
    "job-walk/project",
    { projectNumber },
    { ready, project, walks, surveys, error },
    [ready, projectNumber, project, walks, surveys, error],
  );

  useEffect(() => {
    if (!ready || !projectNumber) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch(`/api/job-walk-projects/${encodeURIComponent(projectNumber)}`);
        const data = await response.json();
        if (cancelled) return;
        if (!response.ok) {
          setError(data.error || "Could not load this project.");
          return;
        }
        setProject(data.project);
        setWalks(Array.isArray(data.jobWalks) ? data.jobWalks : []);
        setSurveys(Array.isArray(data.surveys) ? data.surveys : []);
      } catch {
        if (!cancelled) setError("No signal. Open this project again when you are online.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, projectNumber]);

  const personName = person?.field1 || person?.Activefield1 || person?.name || project?.createdBy || "";

  return (
    <OnSiteShell backLabel="Jobs" title={`Project ${projectNumber}`} onBack={() => router.push("/home")}>
      {!ready ? <Typography sx={{ color: ONSITE.MUTED }}>Loading…</Typography> : null}
      {error ? <Typography sx={{ color: "#B45309" }}>{error}</Typography> : null}
      {project ? (
        <Stack spacing={2}>
          <Box>
            <Typography sx={{ fontWeight: 800, fontSize: "1.7rem", color: ONSITE.NAVY, lineHeight: 1.15 }}>
              {project.name}
            </Typography>
            <Typography sx={{ color: ONSITE.MUTED, mt: 0.5 }}>
              {project.locationCustomer || "Customer and address"}
            </Typography>
          </Box>

          <Stack direction="row" spacing={1.25} alignItems="center">
            <Box
              sx={{
                width: 42,
                height: 42,
                borderRadius: "50%",
                bgcolor: ONSITE.ORANGE,
                color: "#fff",
                display: "grid",
                placeItems: "center",
                fontWeight: 800,
              }}
            >
              {initials(personName)}
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 800, color: ONSITE.NAVY }}>{personName || "On site"}</Typography>
              <Typography sx={{ color: ONSITE.MUTED, fontSize: "0.82rem" }}>On site</Typography>
            </Box>
          </Stack>

          <Stack spacing={1.25}>
            <Stack direction="row" alignItems="baseline" justifyContent="space-between" sx={{ px: 0.25 }}>
              <Typography sx={{ fontWeight: 800, fontSize: "1.15rem", color: ONSITE.NAVY }}>Surveys</Typography>
              <Typography sx={{ color: ONSITE.MUTED, fontSize: "0.82rem" }}>
                {surveys.length} saved
              </Typography>
            </Stack>
            {surveys.length === 0 ? (
              <Typography sx={{ color: ONSITE.MUTED }}>No surveys saved yet.</Typography>
            ) : (
              surveys.map((survey, index) => (
                <SurveyVisitCard
                  key={survey.id || survey.surveyId}
                  leading={String(index + 1)}
                  title={surveyDisplayTitle(survey)}
                  subtitle={surveyCardSubtitle(survey)}
                  badge={survey.status || "Saved"}
                  onEdit={() =>
                    router.push(
                      `/job-walk/survey?surveyId=${encodeURIComponent(survey.surveyId)}&project=${encodeURIComponent(project.projectNumber)}`,
                    )
                  }
                  onShare={() =>
                    router.push(
                    //  `/job-walk/new?project=${encodeURIComponent(project.projectNumber)}&share=${encodeURIComponent(survey.surveyId)}`,
                    `/job-walk/ShowSurvey?surveyId=${encodeURIComponent(survey.surveyId)}&project=${encodeURIComponent(project.projectNumber)}`,
                    )
                  }
                />
              ))
            )}
          </Stack>
{/* 
          <Box sx={{ bgcolor: "#fff", borderRadius: "20px", overflow: "hidden", boxShadow: "0 8px 24px rgba(27,36,48,0.06)" }}>
            <Stack direction="row" alignItems="center" spacing={1.25} sx={{ px: 2, py: 1.5 }}>
              <CheckCircleIcon sx={{ color: walks.length ? "#1F9D55" : ONSITE.MUTED }} />
              <Box sx={{ flex: 1 }}>
                <Typography sx={{ fontWeight: 800, color: ONSITE.NAVY }}>Job walks</Typography>
                <Typography sx={{ color: ONSITE.MUTED, fontSize: "0.82rem" }}>
                  {walks.length} saved under project {project.projectNumber}
                </Typography>
              </Box>
            </Stack>
            {walks.length === 0 ? (
              <Typography sx={{ px: 2, pb: 2, color: ONSITE.MUTED }}>No job walks saved yet.</Typography>
            ) : (
              walks.map((walk) => (
                <Box key={walk.id} sx={{ px: 2, py: 1.4, borderTop: "1px solid #EEF1F5" }}>
                  <Typography sx={{ fontWeight: 700, color: ONSITE.NAVY }}>{walk.name}</Typography>
                  <Typography sx={{ color: ONSITE.MUTED, fontSize: "0.82rem" }}>
                    {formatWalkTime(walk.dateTime)}
                    {walk.conductedBy ? ` · ${walk.conductedBy}` : ""}
                    {walk.surveyName ? ` · ${walk.surveyName}` : ""}
                  </Typography>
                </Box>
              ))
            )}
          </Box> */}

          <Button
            component={Link}
            href={`/job-walk/DisplayProject?project=${encodeURIComponent(project.projectNumber)}`}
            variant="contained"
            sx={{ bgcolor: ONSITE.ORANGE, "&:hover": { bgcolor: "#DC7A16" }, borderRadius: "14px" }}
          >
            Add job walk
          </Button>
        </Stack>
      ) : null}
    </OnSiteShell>
  );
}
