"use client";

import { useEffect, useMemo } from "react";
import { useParams } from "next/navigation";
import { useDispatch } from "react-redux";
import AppShell from "@/components/AppShell";
import CheckInSignInCard from "@/components/CheckInSignInCard";
import { parseCheckinSegments } from "@/lib/checkinPath";
import { setLinkContext } from "@/store/checkinSlice";

export default function CheckInLandingPage() {
  const params = useParams();
  const dispatch = useDispatch();

  const link = useMemo(() => {
    const segments = params.segments;
    if (!segments) return null;
    const list = Array.isArray(segments) ? segments : [segments];
    return parseCheckinSegments(list);
  }, [params.segments]);

  useEffect(() => {
    if (!link) return;
    dispatch(setLinkContext(link));
  }, [dispatch, link]);

  return (
    <AppShell title="Check in">
      <CheckInSignInCard />
    </AppShell>
  );
}
