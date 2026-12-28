"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import GeneratedProposals from "@/components/GeneratedProposals";
import OnSiteShell, { ONSITE } from "@/components/OnSiteShell";
import { useSignedInPerson } from "@/components/useSignedInPerson";

function GeneratedProposalsPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const projectNumber = String(searchParams.get("project") || "").trim();
  const subProjectId = String(searchParams.get("group") || "").trim();
  const { ready, person } = useSignedInPerson();
  const companyId = person?.CompanyId || person?.companyId || "";

  return (
    <OnSiteShell
      backLabel="Back"
      title="Proposals"
      onBack={() => {
        if (projectNumber) {
          router.push(`/job-walk/DisplayProject?project=${encodeURIComponent(projectNumber)}`);
          return;
        }
        router.push("/home");
      }}
    >
      {!ready ? <Typography sx={{ color: ONSITE.MUTED }}>Loading…</Typography> : null}
      {ready && !companyId ? (
        <Alert severity="warning">This account is not linked to a company.</Alert>
      ) : null}
      {ready && companyId && (!projectNumber || !subProjectId) ? (
        <>
          <Alert severity="error">Project and group are required.</Alert>
          <Button onClick={() => router.push("/home")} sx={{ mt: 2 }}>
            Home
          </Button>
        </>
      ) : null}
      {ready && companyId && projectNumber && subProjectId ? (
        <GeneratedProposals projectNumber={projectNumber} subProjectId={subProjectId} />
      ) : null}
    </OnSiteShell>
  );
}

export default function GeneratedProposalsPage() {
  return (
    <Suspense fallback={null}>
      <GeneratedProposalsPageInner />
    </Suspense>
  );
}