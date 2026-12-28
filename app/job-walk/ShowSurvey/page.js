"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Alert from "@mui/material/Alert"; 
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { shortId } from "@/lib/ids";
import {
  buildPublicShareSurveyPath,
  buildShowSurveyShareText,
  linesWithShareBoxEnabled,
} from "@/lib/surveyShare";
import OnSiteShell, { ONSITE } from "@/components/OnSiteShell";
import ActionDrawer from "@/components/ActionDrawer";
import ClipboardCopy from "@/components/ClipboardCopy";
import SurveyFormEachLine from "@/components/SurveyFormEachLine";
import { useSignedInPerson } from "@/components/useSignedInPerson";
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

function SurveyFormPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const querySurveyId = String(searchParams.get("surveyId") || "").trim();
  const queryProjectNumber = String(searchParams.get("project") || "").trim();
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
  const [sharePreview, setSharePreview] = useState("");
  const [sharingSelected, setSharingSelected] = useState(false);
  const [shareLinkDrawerOpen, setShareLinkDrawerOpen] = useState(false);
  const [shareLinkUrl, setShareLinkUrl] = useState("");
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

  const fieldSx = {
    "& .MuiOutlinedInput-root": {
      bgcolor: "#fff",
      borderRadius: "14px",
    },
  };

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
          }
        } catch {
          /* fall through to the survey template */
        }
      }
      if (reuseLines) {
        setSurveyName((current) => current || saved.surveyName || "");
        setLines(reuseLines);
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
          lines: linesRef.current,
          equipmentTag: equipmentTagRef.current,
          typicalFor: typicalForRef.current,
          complete: true,
          publicShare: true,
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

  async function deliverShare(text) {
    const title = String(draftRef.current?.name || surveyName || "Survey").trim();
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text });
        return "shared";
      } catch (shareError) {
        if (shareError?.name === "AbortError") return "cancelled";
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      return "copied";
    } catch {
      setSharePreview(text);
      return "preview";
    }
  }

  async function shareSurvey(mode) {
    setError("");
    setNotice("");
    if (mode === "selected" && selectedCount === 0) {
      setError("Turn on at least one item to share selected information.");
      return;
    }

    let linesForShare = linesRef.current;
    let url = shareUrl();
    let savedSelectionMessage = "";

    setSharingSelected(true);
    try {
      if (mode === "selected") {
        const selectedLines = linesWithShareBoxEnabled(linesRef.current);
        const saved = await saveSelectedLinesAsNewSurvey(selectedLines);
        linesForShare = selectedLines;
        url = shareUrl(saved.surveyId, saved.shareToken);
        savedSelectionMessage = "Shared selection saved to the project.";
        setShareLinkUrl(url);
        setShareLinkDrawerOpen(true);
        setNotice(savedSelectionMessage);
        return;
      }
      const shareToken = await ensurePublicShareToken();
      url = shareUrl(surveyId, shareToken);
    } catch (saveError) {
      setError(saveError.message || "Could not prepare the share link.");
      return;
    } finally {
      setSharingSelected(false);
    }

    const text = buildShowSurveyShareText({
      mode,
      draft: draftRef.current,
      surveyName,
      equipmentTag: equipmentTagRef.current,
      typicalFor: typicalForRef.current,
      lines: linesForShare,
      shareUrl: url,
    });
    if (!text.trim()) {
      setError("Nothing to share yet.");
      return;
    }
    const outcome = await deliverShare(text);
    if (outcome === "copied") {
      setNotice(
        savedSelectionMessage
          ? `${savedSelectionMessage} Share text copied.`
          : "Share text copied. Paste it into email or messages.",
      );
    } else if (outcome === "shared") {
      setNotice(
        savedSelectionMessage
          ? `${savedSelectionMessage} Share sheet opened.`
          : "Share sheet opened.",
      );
    } else if (outcome === "cancelled") {
      setNotice(savedSelectionMessage || "Share cancelled.");
    } else if (savedSelectionMessage) {
      setNotice(savedSelectionMessage);
    }
  }

  async function goBack() {
    await persistDraft(linesRef.current);
    await saveProjectSurvey(linesRef.current, true);
    const projectNumber = String(
      draftRef.current?.projectNumber || queryProjectNumber || "",
    ).trim();
    router.push(
      projectNumber
        ? `/job-walk/DisplayProject?project=${encodeURIComponent(projectNumber)}`
        : "/job-walk/DisplayProject",
    );
  }

  


  return (
    <OnSiteShell
      backLabel="Job walk"
      title={surveyName || "Survey"}
      onBack={goBack}
    >
      {!ready || loading ? (
        <Typography sx={{ color: ONSITE.MUTED }}>Loading survey…</Typography>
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
        <Stack
          spacing={1.5}
          sx={{
            bgcolor: "#fff",
            borderRadius: "20px",
            p: 2,
            mb: 1.5,
            boxShadow: "0 8px 24px rgba(27,36,48,0.06)",
          }}
        >       

        <Typography sx={{ fontSize: 24, fontWeight: 800 }}>
        Instructions: Selected Share 
        </Typography>
        <Typography sx={{ fontSize: 16, fontWeight: 400 }}>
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
        
        <Stack
          spacing={1.5}
          sx={{
            bgcolor: "#fff",
            borderRadius: "20px",
            p: 2,
            mb: 1.5,
            boxShadow: "0 8px 24px rgba(27,36,48,0.06)",
          }}
        >     
        <Typography sx={{ fontSize: 24, fontWeight: 800 }}>
          Instructions: Share All Boxes 
        </Typography>
      <Typography sx={{ fontSize: 16, fontWeight: 400 }}>
          Use Share All button to share all boxes at once. The notes and pictures will stay the same as the original survey.
        </Typography>
        

        </Stack>

        <Stack
          spacing={1.5}
          sx={{
            bgcolor: "#fff",
            borderRadius: "20px",
            p: 2,
            mb: 1.5,
            boxShadow: "0 8px 24px rgba(27,36,48,0.06)",
          }}
        >     
        <Typography sx={{ fontSize: 20, fontWeight: 600 }}>
          {`Equipment tag: ${equipmentTag}`}
        </Typography>
        <Typography sx={{ fontSize: 16, fontWeight: 600 }}>
          Quantity (typical): {typicalFor}
        </Typography>
        </Stack>
        </>
      ) : null}
      {!loading && !error && lines.length === 0 ? (
        <Typography sx={{ color: ONSITE.MUTED }}>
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
          Share all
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
      <Dialog open={Boolean(sharePreview)} onClose={() => setSharePreview("")} fullWidth maxWidth="sm">
        <DialogTitle>Share survey</DialogTitle>
        <DialogContent>
          <Typography sx={{ whiteSpace: "pre-wrap" }}>{sharePreview}</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSharePreview("")}>Close</Button>
        </DialogActions>
      </Dialog>
      <ActionDrawer
        open={shareLinkDrawerOpen}
        title={name.trim() || "Share link"}
        onClose={() => setShareLinkDrawerOpen(false)}
      >
        <ClipboardCopy copyText={shareLinkUrl} newtitle={name} />
      </ActionDrawer>
    </OnSiteShell>
  );
}

export default function JobWalkSurveyPage() {
  return (
    <Suspense fallback={null}>
      <SurveyFormPage />
    </Suspense>
  );
}
