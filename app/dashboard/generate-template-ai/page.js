"use client";

import { Suspense } from "react";
import { useRouter } from "next/navigation";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import GenerateTemplateAi from "@/components/GenerateTemplateAi";
import OnSiteShell, { ONSITE } from "@/components/OnSiteShell";
import { useSignedInPerson } from "@/components/useSignedInPerson";

function GenerateTemplateAiPage() {
  const router = useRouter();
  const { ready } = useSignedInPerson();

  return (
    <OnSiteShell
      backLabel="Setup"
      title="Generate template with AI"
      onBack={() => router.push("/dashboard?tab=setup")}
      action={
        <Button
          onClick={() => router.push("/dashboard?tab=setup")}
          sx={{ color: "#fff", fontSize: "0.82rem", textTransform: "none" }}
        >
          Dashboard
        </Button>
      }
    >
      {!ready ? <Typography sx={{ color: ONSITE.MUTED }}>Loading…</Typography> : null}
      {ready ? <GenerateTemplateAi /> : null}
    </OnSiteShell>
  );
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <GenerateTemplateAiPage />
    </Suspense>
  );
}