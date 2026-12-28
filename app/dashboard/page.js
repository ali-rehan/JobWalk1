"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import JobWalkTab from "@/components/JobWalkTab";
import PersonnelTab from "@/components/PersonnelTab";
import SetupTab from "@/components/SetupTab";
import OnSiteShell, { ONSITE } from "@/components/OnSiteShell";
import { signOutAndLeave, useSignedInPerson } from "@/components/useSignedInPerson";
import { usePageDebug } from "@/lib/usePageDebug";
import { firstName } from "@/lib/homeCalendar";

const tabs = ["Job walk", "Personnel", "Setup"];

function tabIndexFromParam(value) {
  const key = String(value || "").trim().toLowerCase();
  if (key === "setup") return 2;
  if (key === "personnel") return 1;
  if (key === "job-walk" || key === "jobwalk" || key === "job walk") return 0;
  return 0;
}

const dashboardContentSx = {
  "& .MuiButton-contained": {
    bgcolor: ONSITE.BLUE,
    borderRadius: "14px",
    fontWeight: 700,
    textTransform: "none",
    boxShadow: "none",
    "&:hover": { bgcolor: "#245CD1", boxShadow: "none" },
  },
  "& .MuiCard-root": {
    borderRadius: "18px",
    boxShadow: "0 8px 24px rgba(27,36,48,0.06)",
  },
  "& .MuiTableContainer-root": {
    bgcolor: "#fff",
    borderRadius: "18px",
    boxShadow: "0 8px 24px rgba(27,36,48,0.06)",
  },
  "& .MuiTableHead .MuiTableCell-root": {
    fontWeight: 700,
    color: ONSITE.NAVY,
    borderColor: "#E7EBF1",
  },
  "& .MuiTableBody .MuiTableCell-root": {
    borderColor: "#E7EBF1",
    color: ONSITE.NAVY,
  },
  "& .MuiInputLabel-root": { color: "#8B93A1" },
  "& .MuiOutlinedInput-root": {
    borderRadius: "14px",
    bgcolor: "#fff",
    "& fieldset": { borderColor: "#E0E5EC" },
  },
};

function DashboardPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { person, ready } = useSignedInPerson();
  const [tab, setTab] = useState(() => tabIndexFromParam(searchParams.get("tab")));

  useEffect(() => {
    setTab(tabIndexFromParam(searchParams.get("tab")));
  }, [searchParams]);
  const companyId = person?.CompanyId || person?.companyId || "";
  const name = firstName(person);

  usePageDebug(
    "dashboard",
    {},
    { ready, tab, tabLabel: tabs[tab], companyId: companyId || null, personId: person?.id || person?.PersonId || null },
    [ready, tab, companyId, person],
  );

  return (
    <OnSiteShell
      backLabel="App"
      onBack={() => router.push("/home")}
      title="Dashboard"
      action={
        <Button
          onClick={() => signOutAndLeave(router)}
          sx={{ color: "#fff", minHeight: 40, px: 0.5, fontWeight: 600, fontSize: "0.82rem", textTransform: "none" }}
        >
          Sign out
        </Button>
      }
    >
      {!ready ? <Typography sx={{ color: "#7B8494" }}>Loading…</Typography> : null}
      {ready ? (
        <Stack spacing={2}>
          <Box>
            <Typography sx={{ fontWeight: 800, fontSize: "1.5rem", color: ONSITE.NAVY, lineHeight: 1.2 }}>
              {name ? `${name}'s office` : "Office"}
            </Typography>
            <Typography sx={{ color: ONSITE.MUTED, fontSize: "0.82rem", mt: 0.35 }}>
              Manage job walks, people, and templates
            </Typography>
          </Box>

          {!companyId ? (
            <Alert severity="warning" sx={{ borderRadius: "14px" }}>
              This account is not linked to a company, so company data cannot be loaded.
            </Alert>
          ) : null}

          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              gap: 0.5,
              bgcolor: "#E7EBF1",
              borderRadius: 999,
              p: 0.35,
              alignSelf: "flex-start",
              maxWidth: "100%",
            }}
          >
            {tabs.map((label, index) => (
              <Button
                key={label}
                onClick={() => setTab(index)}
                sx={{
                  minHeight: 34,
                  px: 1.6,
                  borderRadius: 999,
                  fontSize: "0.8rem",
                  fontWeight: 700,
                  whiteSpace: "nowrap",
                  bgcolor: tab === index ? ONSITE.NAVY : "transparent",
                  color: tab === index ? "#fff" : "#5C6675",
                  "&:hover": {
                    bgcolor: tab === index ? ONSITE.NAVY : "rgba(27,36,48,0.06)",
                    boxShadow: "none",
                  },
                }}
              >
                {label}
              </Button>
            ))}
          </Box>

          <Box sx={dashboardContentSx}>
            {companyId && tab === 0 ? <JobWalkTab /> : null}
            {companyId && tab === 1 ? <PersonnelTab /> : null}
            {companyId && tab === 2 ? <SetupTab /> : null}
          </Box>
        </Stack>
      ) : null}
    </OnSiteShell>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={null}>
      <DashboardPageContent />
    </Suspense>
  );
}