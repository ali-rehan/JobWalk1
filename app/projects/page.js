"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { setPerson } from "@/store/checkinSlice";
import { resolveSignedInPerson } from "@/lib/offlineSession";
import { signOutAndLeave } from "@/components/useSignedInPerson";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AppShell from "@/components/AppShell";
import ProjectActions from "@/components/ProjectActions";
import { placeholderProject } from "@/lib/projectContent";

export default function ProjectsPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const storedPerson = useSelector((state) => state.checkin.person);
  const storedProject = useSelector((state) => state.checkin.project);
  const [person, setPersonLocal] = useState(storedPerson);
  const [projects, setProjects] = useState([]);
  const [activeProjectId, setActiveProjectId] = useState("");
  const [error, setError] = useState("");
  const [checkingIn, setCheckingIn] = useState(false);
  const [offlineSession, setOfflineSession] = useState(false);

  const activeProject = useMemo(
    () => projects.find((project) => project.projectId === activeProjectId) || null,
    [projects, activeProjectId],
  );

  const content = useMemo(
    () => activeProject || placeholderProject(activeProjectId),
    [activeProject, activeProjectId],
  );

  const checkIn = useCallback(async (projectId) => {
    if (!projectId) return;
    setCheckingIn(true);
    setError("");
    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Could not check in.");
        return;
      }
    } catch {
      setError("Network error. Try again.");
    } finally {
      setCheckingIn(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const session = await resolveSignedInPerson();
      if (!session.person) {
        router.replace("/");
        return;
      }
      if (cancelled) return;
      setPersonLocal(session.person);
      dispatch(setPerson(session.person));
      if (session.offline) {
        setOfflineSession(true);
        setError("No signal. You are still signed in on this phone.");
        return;
      }

      const response = await fetch("/api/projects");
      const data = await response.json();
      if (cancelled) return;
      if (!response.ok) {
        setError(data.error || "Could not load projects.");
        return;
      }
      let list = data.projects || [];
      if (storedProject?.projectId) {
        const linked = list.find((item) => item.projectId === storedProject.projectId);
        if (!linked) {
          list = [storedProject, ...list];
        }
      }
      setProjects(list);
      if (list.length > 0) {
        const preferredId = storedProject?.projectId || list[0].projectId;
        setActiveProjectId(preferredId);
        await checkIn(preferredId);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router, checkIn, dispatch, storedProject?.projectId]);

  async function signOut() {
    await signOutAndLeave(router);
  }

  async function selectProject(projectId) {
    if (projectId === activeProjectId) return;
    setActiveProjectId(projectId);
    await checkIn(projectId);
  }

  
  return (
    <AppShell
      title={person ? `Welcome, ${person.field1 || "contractor"}` : "Check in"}
      action={
        <Button variant="text" onClick={signOut}>
          Sign out
        </Button>
      }
    >
      <Stack spacing={2}>
        {error ? <Alert severity="error">{error}</Alert> : null}
        {projects.length === 0 && !offlineSession ? (
          <Card elevation={0}>
            <CardContent>
              <Typography color="text.secondary">
                No projects are assigned yet. Ask the facility manager to add you to a job site.
              </Typography>
            </CardContent>
          </Card>
        ) : (
          <>
            {projects.length > 1 ? (
              <Stack spacing={1}>
                <Typography variant="subtitle2" color="text.secondary">
                  Your projects
                </Typography>
                {projects.map((project) => (
                  <Card
                    key={project.projectId}
                    elevation={0}
                    sx={{
                      boxShadow: "0 8px 30px rgba(15,18,24,0.08)",
                      outline:
                        project.projectId === activeProjectId
                          ? "2px solid"
                          : "none",
                      outlineColor: "primary.main",
                    }}
                  >
                    <CardActionArea
                      onClick={() => selectProject(project.projectId)}
                      disabled={checkingIn}
                      sx={{ minHeight: 72 }}
                    >
                      <CardContent>
                        <Typography variant="subtitle1">{project.name}</Typography>
                        <Typography color="text.secondary" variant="body2">
                          {project.address}
                        </Typography>
                      </CardContent>
                    </CardActionArea>
                  </Card>
                ))}
              </Stack>
            ) : null}

            {activeProjectId ? (
              <>
                <Typography variant="h6">{content.name}</Typography>
                <Typography color="text.secondary">{content.address}</Typography>
                {checkingIn ? (
                  <Typography color="text.secondary">Checking in…</Typography>
                ) : (
                  <ProjectActions projectId={activeProjectId} content={content} />
                )}
              </>
            ) : null}
          </>
        )}
      </Stack>
    </AppShell>
  );
}
