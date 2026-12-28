"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import GenerateProposal from "@/components/GenerateProposal";
import OnSiteShell, { ONSITE } from "@/components/OnSiteShell";
import { useSignedInPerson } from "@/components/useSignedInPerson";

function GenerateProposalPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const projectNumber = String(searchParams.get("project") || "").trim();
  const subProjectId = String(searchParams.get("group") || "").trim();
  const { ready, person } = useSignedInPerson();
  const companyId = person?.CompanyId || person?.companyId || "";

  return (
    <OnSiteShell
      backLabel="Back"
      title="Generate proposal"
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
        <StackMissing onBack={() => router.push("/home")} />
      ) : null}
      {ready && companyId && projectNumber && subProjectId ? (
        <GenerateProposal projectNumber={projectNumber} subProjectId={subProjectId} />
      ) : null}
    </OnSiteShell>
  );
}

function StackMissing({ onBack }) {
  return (
    <>
      <Alert severity="error">Open this flow from a survey group (project and group are required).</Alert>
      <Button onClick={onBack} sx={{ mt: 2 }}>
        Home
      </Button>
    </>
  );
}

export default function GenerateProposalPage() {
  return (
    <Suspense fallback={null}>
      <GenerateProposalPageInner />
    </Suspense>
  );
}