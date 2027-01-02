"use client";

import OnSiteShell from "@/components/OnSiteShell";
import OnboardingsWizard from "@/components/OnboardingsWizard";

export default function OnboardingsPage() {
  return (
    <OnSiteShell hideHeader title="Onboardings">
      <OnboardingsWizard />
    </OnSiteShell>
  );
}
