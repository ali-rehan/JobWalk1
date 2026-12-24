"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import Typography from "@mui/material/Typography";
import AppShell from "@/components/AppShell";
import ProjectActions from "@/components/ProjectActions";
import { placeholderProject } from "@/lib/projectContent";
import { setPerson } from "@/store/checkinSlice";
import { resolveSignedInPerson } from "@/lib/offlineSession";

export default function SitePage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const params = useParams();
  const projectId = decodeURIComponent(String(params.projectId || ""));
  const [project, setProject] = useState(null);

  const content = useMemo(
    () => project || placeholderProject(projectId),
    [project, projectId],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const session = await resolveSignedInPerson();
      if (!session.person) {
        router.replace("/");
        return;
      }
      if (cancelled) return;
      dispatch(setPerson(session.person));
      if (session.offline) return;
      const response = await fetch("/api/projects");
      const data = await response.json();
      if (cancelled || !response.ok) return;
      const match = (data.projects || []).find((item) => item.projectId === projectId);
      if (match) setProject(match);
    })();
    return () => {
      cancelled = true;
    };
  }, [dispatch, projectId, router]);

  return (
    <AppShell title={content.name}>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        {content.address}
      </Typography>
      <ProjectActions projectId={projectId} content={content} />
    </AppShell>
  );
}
