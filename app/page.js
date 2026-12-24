"use client";

import AppShell from "@/components/AppShell";
import CheckInSignInCard from "@/components/CheckInSignInCard";

export default function HomePage() {
  return (
    <AppShell title="Sign in">
      <CheckInSignInCard />
    </AppShell>
  );
}
