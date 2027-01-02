"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Alert from "@mui/material/Alert"; 
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import { shortId } from "@/lib/ids";
import {
  buildPublicShareSurveyPath,
  linesWithShareBoxEnabled,
} from "@/lib/surveyShare";
import OnSiteShell, { ONSITE } from "@/components/OnSiteShell";
import ActionDrawer from "@/components/ActionDrawer";
import ClipboardCopy from "@/components/ClipboardCopy";
import SurveyFormEachLine from "@/components/SurveyFormEachLine";
import { useSignedInPerson } from "@/components/useSignedInPerson";
import { formCardSx, formFieldSx } from "@/lib/onSiteFormSx";
import { loadDraft, loadSurvey, saveDraft, saveSurvey } from "@/lib/offlineDb";
import { useSurveyPhotoSync } from "@/lib/useSurveyPhotoSync";
import ToggleOffIcon from '@mui/icons-material/ToggleOff';

function cloneLines(nextLines) {
  return (Array.isArray(nextLines) ? nextLines : []).map((line) => ({
    ...line,
    Options: Array.isArray(line?.Options)
      ? line.Options.map((option) => ({ ...option }))
      : [],
    Documents: Array.isArray(line?.Documents) ? [...line.Documents] : [],
    PhotoService: Array.isArray(line?.PhotoService)
      ? [...line.PhotoService]
      : [],
  }));
}

function SurveyFormPage({
  surveyId: surveyIdFromParent,
  projectNumber: projectNumberFromParent,
  onClose,
} = {}) {
  const theme = useTheme();
  const fieldSx = formFieldSx(theme);
  const cardSx = { ...formCardSx(theme), mb: 1.5, color: theme.palette.text.primary };
  const router = useRouter();
  const searchParams = useSearchParams();
  const embedded = typeof onClose === "function";
  const querySurveyId = String(
    surveyIdFromParent ?? searchParams.get("surveyId") ?? "",
  ).trim();
  const queryProjectNumber = String(
    projectNumberFromParent ?? searchParams.get("project") ?? "",
  ).trim();
  const { person, ready, offline } = useSignedInPerson();
  const [draft, setDraft] = useState(null);
  const [surveyId, setSurveyId] = useState(querySurveyId);
  const [surveyName, setSurveyName] = useState("");
  const [lines, setLines] = useState([]);
  const [name, setName] = useState("(Share Selected)");
  const [equipmentTag, setEquipmentTag] = useState("");
  const [typicalFor, setTypicalFor] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [sharingSelected, setSharingSelected] = useState(false);
  const [shareLinkDrawerOpen, setShareLinkDrawerOpen] = useState(false);
  const [shareLinkUrl, setShareLinkUrl] = useState("");
  const [shareLinkTitle, setShareLinkTitle] = useState("");
  const draftRef = useRef(null);
  const linesRef = useRef([]);
  const surveyNameRef = useRef("");
  const equipmentTagRef = useRef("");
  const typicalForRef = useRef("");

  const activeProjectNumber = String(
    draft?.projectNumber || queryProjectNumber || "",
  );

  useSurveyPhotoSync({
    projectNumber: activeProjectNumber,
    surveyId,
    lines,
    setLines: (updater) =>
      setLines((current) =>
        cloneLines(typeof updater === "function" ? updater(current) : updater),
      ),
    loading,
  });

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  useEffect(() => {
    linesRef.current = lines;
  }, [lines]);

  useEffect(() => {
    surveyNameRef.current = surveyName;
  }, [surveyName]);

  useEffect(() => {
    equipmentTagRef.current = equipmentTag;
  }, [equipmentTag]);

  useEffect(() => {
    typicalForRef.current = typicalFor;
  }, [typicalFor]);

  async function persistDraft(nextLines = linesRef.current) {
    if (!person || !draftRef.current) return;
    const nextDraft = {
      ...draftRef.current,
      surveyId,
      surveyName: surveyNameRef.current,
      lines: nextLines,
      equipmentTag: equipmentTagRef.current,
      typicalFor: typicalForRef.current,
      step: 1,
      projectNumber: draftRef.current.projectNumber || queryProjectNumber,
    };
    draftRef.current = nextDraft;
    await saveDraft(person, nextDraft);
  }

  async function saveProjectSurvey(
    nextLines = linesRef.current,
    complete = false,
  ) {
    const projectNumber = String(
      draftRef.current?.projectNumber || queryProjectNumber || "",
    ).trim();
    const id = String(surveyId || querySurveyId || "").trim();
    if (!projectNumber || !id) return;
    try {
      let Datta = {
        surveyId: id,
        surveyName: surveyNameRef.current,
        lines: nextLines,
        equipmentTag: equipmentTagRef.current,
        typicalFor: typicalForRef.current,
        complete,
      };

      console.log("Each_update_2:", Datta);

      await fetch(
        `/api/job-walk-projects/${encodeURIComponent(projectNumber)}/surveys`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(Datta),
        },
      );
    } catch {
      /* answers stay in the draft until the next save reaches the server */
    }
  }

  useEffect(() => {
    if (!ready || !person) return undefined;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError("");
      let saved = (await loadDraft(person)) || {};
      console.log("Saved Draft", saved);
      if (cancelled) return;
      const id = querySurveyId || String(saved.surveyId || "").trim();
      const projectNumber =
        queryProjectNumber || String(saved.projectNumber || "").trim();
      if (
        projectNumber &&
        String(saved.projectNumber || "") !== projectNumber
      ) {
        try {
          const projectResponse = await fetch(
            `/api/job-walk-projects/${encodeURIComponent(projectNumber)}`,
          );
          const projectData = await projectResponse.json().catch(() => ({}));
          if (projectResponse.ok && projectData.project) {
            saved = {
              ...saved,
              name: projectData.project.name || saved.name || "",
              customerName:
                projectData.project.customerName || saved.customerName || "",
              address: projectData.project.address || saved.address || "",
              projectNumber,
              clientProjectId:
                projectData.project.clientProjectId ||
                saved.clientProjectId ||
                "",
            };
          }
        } catch {
          saved = { ...saved, projectNumber };
        }
      } else if (projectNumber) {
        saved = { ...saved, projectNumber };
      }
      setDraft(saved);
      draftRef.current = saved;
      setSurveyId(id);
      if (!id) {
        setError("Choose a survey first.");
        setLoading(false);
        return;
      }

      const draftMatchesProject =
        !projectNumber ||
        !saved.projectNumber ||
        String(saved.projectNumber) === projectNumber;
      const draftMatchesSurvey = draftMatchesProject && saved.surveyId === id;
      let reuseLines =
        draftMatchesSurvey &&
        Array.isArray(saved.lines) &&
        saved.lines.length > 0
          ? cloneLines(saved.lines)
          : null;
      if (draftMatchesSurvey) {
        setEquipmentTag(saved.equipmentTag || "");
        setName(`Selected Share: ${saved.equipmentTag}` || "");
        setTypicalFor(
          /^\d+(\.\d+)?$/.test(String(saved.typicalFor || ""))
            ? String(saved.typicalFor)
            : "",
        );
      }

      if (/^run_/.test(id) && reuseLines?.length) {
        setSurveyName((current) => current || saved.surveyName || "");
        setLines(reuseLines);
        if (!cancelled) setLoading(false);
        return;
      }

      if (projectNumber) {
        try {
          const savedResponse = await fetch(
            `/api/job-walk-projects/${encodeURIComponent(projectNumber)}/surveys/${encodeURIComponent(id)}`,
          );
          const savedData = await savedResponse.json().catch(() => ({}));
          if (savedResponse.ok && savedData.survey) {
            if (
              !reuseLines &&
              Array.isArray(savedData.survey.lines) &&
              savedData.survey.lines.length > 0
            ) {
              reuseLines = cloneLines(savedData.survey.lines);
            }
            setSurveyName(
              savedData.survey.surveyName || saved.surveyName || "",
            );
            if (
              !draftMatchesSurvey ||
              (!saved.equipmentTag && !saved.typicalFor)
            ) {
              setEquipmentTag(savedData.survey.equipmentTag || "");
              setName(`Selected Share: ${savedData.equipmentTag}` || "");
              setTypicalFor(
                /^\d+(\.\d+)?$/.test(String(savedData.survey.typicalFor || ""))
                  ? String(savedData.survey.typicalFor)
                  : "",
              );
            }
          } else if (/^run_/.test(id)) {
            setError(
              savedResponse.status === 401
                ? "Sign in again to open this survey."
                : savedData.error ||
                    "Could not load this saved survey from the project.",
            );
            if (!cancelled) setLoading(false);
            return;
          }
        } catch {
          if (/^run_/.test(id)) {
            setError("Could not load this saved survey. Check your connection.");
            if (!cancelled) setLoading(false);
            return;
          }
        }
      } else if (/^run_/.test(id)) {
        setError("Open this survey from a job walk project.");
        if (!cancelled) setLoading(false);
        return;
      }
      if (reuseLines) {
        setSurveyName((current) => current || saved.surveyName || "");
        setLines(reuseLines);
      }

      if (/^run_/.test(id)) {
        if (reuseLines) {
          if (!cancelled) setLoading(false);
          return;
        }
        setError("This saved survey has no lines yet.");
        if (!cancelled) setLoading(false);
        return;
      }

      try {
        const response = await fetch(`/api/surveys/${encodeURIComponent(id)}`);
        const data = await response.json();
        if (cancelled) return;
        if (!response.ok) {
          const cached = await loadSurvey(person, id);
          if (cached) {
            setSurveyName(cached.name || saved.surveyName || "");
            if (!reuseLines) setLines(cloneLines(cached.lines || []));
            return;
          }
          setError(data.error || "Could not load this survey.");
          return;
        }
        setSurveyName(data.survey.name || saved.surveyName || "");
        if (!reuseLines) setLines(cloneLines(data.survey.lines || []));
        await saveSurvey(person, data.survey);
      } catch {
        if (cancelled) return;
        const cached = await loadSurvey(person, id);
        if (cached) {
          setSurveyName(cached.name || saved.surveyName || "");
          if (!reuseLines) setLines(cloneLines(cached.lines || []));
          setError("");
          return;
        }
        if (!reuseLines) setError("Network error. Try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, person, querySurveyId, queryProjectNumber]);

  useEffect(() => {
    if (!person || !draft || loading) return undefined;
    const handle = setTimeout(() => {
      persistDraft(lines);
      saveProjectSurvey(lines, false);
    }, 250);
    return () => clearTimeout(handle);
  }, [
    person,
    draft,
    loading,
    lines,
    surveyId,
    surveyName,
    equipmentTag,
    typicalFor,
  ]);

  useEffect(() => {
    function saveNow() {
      persistDraft(linesRef.current);
      saveProjectSurvey(linesRef.current, false);
    }
    function onHide() {
      if (document.visibilityState === "hidden") saveNow();
    }
    window.addEventListener("pagehide", saveNow);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", saveNow);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [person, surveyId]);

  function updateLines(nextLines) {
    const cloned = cloneLines(nextLines);

    console.log("Each_update_1:", cloned);

    setLines(cloned);
    persistDraft(cloned);
    saveProjectSurvey(cloned, false);
  }

  const selectedCount = useMemo(
    () => lines.filter((line) => line?.ShareBox).length,
    [lines],
  );

  function shareUrl(forSurveyId = surveyId, token = "") {
    const id = String(forSurveyId || querySurveyId || "").trim();
    const projectNumber = String(
      draftRef.current?.projectNumber || queryProjectNumber || "",
    ).trim();
    if (!id || typeof window === "undefined") return "";
    const path = buildPublicShareSurveyPath({
      surveyId: id,
      projectNumber,
      token,
    });
    return `${window.location.origin}${path}`;
  }

  async function ensurePublicShareToken() {
    const projectNumber = String(
      draftRef.current?.projectNumber || queryProjectNumber || "",
    ).trim();
    const id = String(surveyId || querySurveyId || "").trim();
    if (!projectNumber || !id) {
      throw new Error("Project and survey are required for a share link.");
    }
    const response = await fetch(
      `/api/job-walk-projects/${encodeURIComponent(projectNumber)}/surveys`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          surveyId: id,
          surveyName: surveyNameRef.current,
          lines: cloneLines(linesRef.current),
          equipmentTag: equipmentTagRef.current,
          typicalFor: typicalForRef.current,
          complete: true,
          publicShare: true,
          shareMode: "all",
        }),
      },
    );
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || "Could not create a share link.");
    }
    const shareToken = String(data.survey?.shareToken || "").trim();
    if (!shareToken) {
      throw new Error("Share link was not created.");
    }
    return shareToken;
  }

  async function saveSelectedLinesAsNewSurvey(selectedLines) {
    const projectNumber = String(
      draftRef.current?.projectNumber || queryProjectNumber || "",
    ).trim();
    const sourceSurveyId = String(surveyId || querySurveyId || "").trim();
    if (!projectNumber || !sourceSurveyId) {
      throw new Error("Project and survey are required to save a shared selection.");
    }
    const newSurveyId = shortId("shr_");
    const baseName = surveyNameRef.current || surveyName || "Survey";
    const response = await fetch(
      `/api/job-walk-projects/${encodeURIComponent(projectNumber)}/surveys`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          surveyId: newSurveyId,
          surveyName: `${baseName} ${name}`,
          lines: cloneLines(selectedLines),
          equipmentTag: `${equipmentTagRef.current} ${name}`, //equipmentTagRef.current,
          ShareName: name,
          typicalFor: typicalForRef.current,
          complete: true,
          sourceSurveyId,
          shareMode: "selected",
          publicShare: true,
        }),
      },
    );

let ShowDatatt = {
  surveyId: newSurveyId,
  surveyName: `${baseName} ${name}`,
  lines: cloneLines(selectedLines),
  equipmentTag: `${equipmentTagRef.current} ${name}`,
  ShareName: name,
  typicalFor: typicalForRef.current,
  complete: true,
  sourceSurveyId,
  shareMode: "selected",
}

    console.log("Each_update_4:", ShowDatatt);

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || "Could not save the shared selection.");
    }
    const shareToken = String(data.survey?.shareToken || "").trim();
    if (!shareToken) {
      throw new Error("Share link was not created for this survey.");
    }
    return { surveyId: newSurveyId, shareToken };
  }

  async function shareSurvey(mode) {
    setError("");
    setNotice("");
    if (mode === "selected" && selectedCount === 0) {
      setError("Turn on at least one item to share selected information.");
      return;
    }

    setSharingSelected(true);
    try {
      if (mode === "selected") {
        const selectedLines = linesWithShareBoxEnabled(linesRef.current);
        const saved = await saveSelectedLinesAsNewSurvey(selectedLines);
        const url = shareUrl(saved.surveyId, saved.shareToken);
        setShareLinkTitle(name.trim() || "Share selected");
        setShareLinkUrl(url);
        setShareLinkDrawerOpen(true);
        setNotice("Share link includes the lines you selected.");
        return;
      }

      if (mode === "all") {
        if (!linesRef.current.length) {
          setError("Add survey lines before sharing.");
          return;
        }
        await saveProjectSurvey(linesRef.current, true);
        const shareToken = await ensurePublicShareToken();
        const url = shareUrl(surveyId, shareToken);
        const linkTitle =
          surveyNameRef.current.trim() ||
          surveyName.trim() ||
          "Full survey";
        setShareLinkTitle(linkTitle);
        setShareLinkUrl(url);
        setShareLinkDrawerOpen(true);
        setNotice("Share link includes all survey lines.");
        return;
      }
    } catch (saveError) {
      setError(saveError.message || "Could not prepare the share link.");
      return;
    } finally {
      setSharingSelected(false);
    }
  }

  async function goBack() {
    await persistDraft(linesRef.current);
    await saveProjectSurvey(linesRef.current, true);
    if (embedded) {
      onClose();
      return;
    }
    const projectNumber = String(
      draftRef.current?.projectNumber || queryProjectNumber || "",
    ).trim();
    router.push(
      projectNumber
        ? `/job-walk/new?project=${encodeURIComponent(projectNumber)}`
        : "/job-walk/new",
    );
  }

  


  const body = (
    <>
      {!ready || loading ? (
        <Typography sx={{ color: "text.secondary" }}>Loading survey…</Typography>
      ) : null}
      {offline ? (
        <Alert
          severity="info"
          sx={{ mb: 2 }}
        >
          No signal. Answers stay on this phone.
        </Alert>
      ) : null}
      {error ? <Alert severity="error">{error}</Alert> : null}
      {notice ? (
        <Alert severity="success" sx={{ mb: 2 }}>
          {notice}
        </Alert>
      ) : null}
      {!loading && !error ? (
        <>
        <Stack spacing={1.5} sx={cardSx}>
        <Typography sx={{ fontSize: 24, fontWeight: 800, color: "text.primary" }}>
        Instructions: Selected Share 
        </Typography>
        <Typography sx={{ fontSize: 16, fontWeight: 400, color: "text.secondary" }}>
        Typically, Selected Share is used to send limited information to sub-contractors or vendors. 
        Use on/off switches <ToggleOffIcon color="primary" /> on top right in each box to select which boxes to share. 
          You can edit the notes and pictures in each box, this will not effect the original survey.
          Use the buttons at the bottom of the page to get the share link that you can copy or email directly.
        </Typography>
        <TextField
                label="Selected Share Label"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                sx={fieldSx}
              />  
        </Stack>
        
        <Stack spacing={1.5} sx={cardSx}>
        <Typography sx={{ fontSize: 24, fontWeight: 800, color: "text.primary" }}>
          Instructions: Share All Boxes 
        </Typography>
      <Typography sx={{ fontSize: 16, fontWeight: 400, color: "text.secondary" }}>
          Use Share All button to share all boxes at once. The notes and pictures will stay the same as the original survey.
        </Typography>
        

        </Stack>

        <Stack spacing={1.5} sx={cardSx}>
        <Typography sx={{ fontSize: 20, fontWeight: 600, color: "text.primary" }}>
          {`Equipment tag: ${equipmentTag}`}
        </Typography>
        <Typography sx={{ fontSize: 16, fontWeight: 600, color: "text.primary" }}>
          Quantity (typical): {typicalFor}
        </Typography>
        </Stack>
        </>
      ) : null}
      {!loading && !error && lines.length === 0 ? (
        <Typography sx={{ color: "text.secondary" }}>
          This survey has no information lines.
        </Typography>
      ) : null}
      <Stack spacing={1}>
        {lines.map((line, index) => (
          <SurveyFormEachLine
            key={line.key || `${index}-${line.field1 || line}`}
            index={index}
            FormLine={line}
            FormLines={lines}
            ShareBox={true}
            NewFormLines={updateLines}
            PickCheckBox={false}
            projectNumber={String(draft?.projectNumber || queryProjectNumber || "")}
            surveyId={surveyId}
          />
        ))}
        
      </Stack>
      <Stack direction="row" spacing={1.25} sx={{ mt: 2 }}>
        <Button
          variant="contained"
          disabled={sharingSelected || lines.length === 0}
          onClick={() => shareSurvey("all")}
          sx={{
            flex: 1,
            minHeight: 46,
            borderRadius: "14px",
            bgcolor: ONSITE.ORANGE,
            color: "#fff",
            fontWeight: 700,
            boxShadow: "none",
            "&:hover": { bgcolor: "#DC7A16", boxShadow: "none" },
          }}
        >
          {sharingSelected ? "Saving…" : "Share all"}
        </Button>
        <Button
          variant="contained"
          disabled={selectedCount === 0 || sharingSelected}
          onClick={() => shareSurvey("selected")}
          sx={{
            flex: 1,
            minHeight: 46,
            borderRadius: "14px",
            bgcolor: ONSITE.BLUE,
            color: "#fff",
            fontWeight: 700,
            boxShadow: "none",
            "&:hover": { bgcolor: "#245CD1", boxShadow: "none" },
            "&.Mui-disabled": {
              bgcolor: "#A8B8D8",
              color: "#fff",
            },
          }}
        >
          {sharingSelected ? "Saving…" : "Share selected"}
        </Button>
      </Stack>
      <ActionDrawer
        stackLevel={embedded ? 2 : 1}
        open={shareLinkDrawerOpen}
        title={shareLinkTitle.trim() || name.trim() || "Share link"}
        onClose={() => setShareLinkDrawerOpen(false)}
      >
        <ClipboardCopy
          copyText={shareLinkUrl}
          newtitle={shareLinkTitle.trim() || name.trim() || "Share link"}
        />
      </ActionDrawer>
    </>
  );

  if (embedded) {
    return body;
  }

  return (
    <OnSiteShell
      backLabel="Job walk"
      title={surveyName || "Survey"}
      onBack={goBack}
    >
      {body}
    </OnSiteShell>
  );
}

/** Embed selected-share UI in a parent ActionDrawer (e.g. DisplayProject). */
export function ShowSurveyPanel(props) {
  return <SurveyFormPage {...props} />;
}

export default function JobWalkSurveyPage() {
  return (
    <Suspense fallback={null}>
      <SurveyFormPage />
    </Suspense>
  );
}
