"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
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

function dashboardContentSx(theme) {
  const isDark = theme.palette.mode === "dark";
  return {
    color: theme.palette.text.primary,
    "& .MuiButton-contained": {
      bgcolor: isDark ? theme.palette.primary.main : ONSITE.BLUE,
      borderRadius: "14px",
      fontWeight: 700,
      textTransform: "none",
      boxShadow: "none",
      "&:hover": {
        bgcolor: isDark ? theme.palette.primary.dark : "#245CD1",
        boxShadow: "none",
      },
    },
    "& .MuiCard-root": {
      borderRadius: "18px",
      bgcolor: isDark ? theme.palette.background.default : undefined,
      boxShadow: isDark ? "none" : "0 8px 24px rgba(27,36,48,0.06)",
    },
    "& .MuiTableContainer-root": {
      bgcolor: isDark ? theme.palette.background.default : "#fff",
      borderRadius: "18px",
      boxShadow: isDark ? "none" : "0 8px 24px rgba(27,36,48,0.06)",
    },
    "& .MuiTableHead .MuiTableCell-root": {
      fontWeight: 700,
      color: theme.palette.text.primary,
      borderColor: theme.palette.divider,
    },
    "& .MuiTableBody .MuiTableCell-root": {
      borderColor: theme.palette.divider,
      color: theme.palette.text.primary,
    },
    "& .MuiInputLabel-root": { color: theme.palette.text.secondary },
    "& .MuiOutlinedInput-root": {
      borderRadius: "14px",
      bgcolor: isDark ? theme.palette.background.default : "#fff",
      color: theme.palette.text.primary,
      "& fieldset": { borderColor: theme.palette.divider },
    },
    "& .MuiOutlinedInput-input": { color: theme.palette.text.primary },
  };
}

function DashboardPageContent() {
  const theme = useTheme();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { person, ready } = useSignedInPerson();
  const [tab, setTab] = useState(() => tabIndexFromParam(searchParams.get("tab")));

  useEffect(() => {
    setTab(tabIndexFromParam(searchParams.get("tab")));
  }, [searchParams]);
  const companyId = person?.CompanyId || person?.companyId || "";
  const companyName = String(person?.CompanyName || person?.companyName || "").trim();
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
      {!ready ? <Typography sx={{ color: "text.secondary" }}>Loading…</Typography> : null}
      {ready ? (
        <Stack spacing={2}>
          <Box>
            <Typography sx={{ fontWeight: 800, fontSize: "1.5rem", color: "text.primary", lineHeight: 1.2 }}>
              {name ? `${name}'s office` : "Office"}
            </Typography>
            <Typography sx={{ color: "text.secondary", fontSize: "0.82rem", mt: 0.35 }}>
              Manage job walks, people, and templates
            </Typography>
          </Box>

          {!companyId ? (
            <Alert severity="warning" sx={{ borderRadius: "14px" }}>
              This account is not linked to a company, so company data cannot be loaded.
            </Alert>
          ) : null}

          <Box
            sx={(t) => ({
              display: "flex",
              flexWrap: "wrap",
              gap: 0.5,
              bgcolor: t.palette.mode === "dark" ? t.palette.action.hover : "#E7EBF1",
              borderRadius: 999,
              p: 0.35,
              alignSelf: "flex-start",
              maxWidth: "100%",
            })}
          >
            {tabs.map((label, index) => (
              <Button
                key={label}
                onClick={() => setTab(index)}
                sx={(t) => {
                  const active = tab === index;
                  const isDark = t.palette.mode === "dark";
                  return {
                    minHeight: 34,
                    px: 1.6,
                    borderRadius: 999,
                    fontSize: "0.8rem",
                    fontWeight: 700,
                    whiteSpace: "nowrap",
                    bgcolor: active ? (isDark ? t.palette.primary.main : ONSITE.NAVY) : "transparent",
                    color: active ? "#fff" : t.palette.text.secondary,
                    "&:hover": {
                      bgcolor: active
                        ? isDark
                          ? t.palette.primary.dark
                          : ONSITE.NAVY
                        : t.palette.action.selected,
                      boxShadow: "none",
                    },
                  };
                }}
              >
                {label}
              </Button>
            ))}
          </Box>

          <Box sx={dashboardContentSx(theme)}>
            {companyId && tab === 0 ? <JobWalkTab /> : null}
            {companyId && tab === 1 ? (
              <PersonnelTab companyId={companyId} companyName={companyName} />
            ) : null}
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