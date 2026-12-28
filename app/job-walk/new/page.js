"use client";

import { Suspense } from "react";
import { NewJobWalkForm } from "./NewJobWalkForm";

export default function NewJobWalkPage() {
  return (
    <Suspense fallback={null}>
      <NewJobWalkForm />
    </Suspense>
  );
}