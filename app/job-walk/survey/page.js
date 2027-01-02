"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import MobileMarkLocationPanel from "@/components/MobileMarkLocationPanel";
import OnSiteShell, { ONSITE } from "@/components/OnSiteShell";
import SurveyFormEachLine from "@/components/SurveyFormEachLine";
import { useSignedInPerson } from "@/components/useSignedInPerson";
import { shortId } from "@/lib/ids";
import { loadDraft, loadSurvey, saveDraft, saveSurvey } from "@/lib/offlineDb";
import { formCardSx, formFieldSx, outlineButtonSx } from "@/lib/onSiteFormSx";
import { usePageDebug } from "@/lib/usePageDebug";
import { useSurveyPhotoSync } from "@/lib/useSurveyPhotoSync";

const DEFAULT_TYPICAL_FOR = "1";

const EMPTY_LINE_OPTIONS = [
  { value: "Include", label: "Include" },
  { value: "Exclude", label: "Exclude" },
  { value: "N/A", label: "N/A" },
];

function createEmptySurveyLine(index) {
  return {
    field1: "",
    Documents: [],
    PhotoService: [],
    VariableInput: "",
    PhotoNotes: "",
    Options: EMPTY_LINE_OPTIONS.map((option) => ({ ...option })),
    CheckValue: "",
    SearchWords: "-",
    key: shortId(`box-${index}-`),
  };
}

function typicalForFromStorage(value) {
  const text = String(value ?? "").trim();
  return /^\d+(\.\d+)?$/.test(text) ? text : DEFAULT_TYPICAL_FOR;
}

function typicalForForSave(value) {
  const text = String(value ?? "").trim();
  return /^\d+(\.\d+)?$/.test(text) ? text : DEFAULT_TYPICAL_FOR;
}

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
  templateId: templateIdFromParent,
  startFresh: startFreshFromParent,
  onClose,
} = {}) {
  const theme = useTheme();
  const fieldSx = formFieldSx(theme);
  const cardSx = { ...formCardSx(theme), mb: 1.5 };
  const outlinedSx = outlineButtonSx(theme);
  const router = useRouter();
  const searchParams = useSearchParams();
  const embedded = typeof onClose === "function";
  const querySurveyId = String(
    surveyIdFromParent ?? searchParams.get("surveyId") ?? "",
  ).trim();
  const queryProjectNumber = String(
    projectNumberFromParent ?? searchParams.get("project") ?? "",
  ).trim();
  const queryTemplateId = String(
    templateIdFromParent ?? searchParams.get("template") ?? "",
  ).trim();
  const startFreshVisit =
    startFreshFromParent === true || searchParams.get("fresh") === "1";
  const { person, ready, offline } = useSignedInPerson();
  const [draft, setDraft] = useState(null);
  const [surveyId, setSurveyId] = useState(querySurveyId);
  const [surveyName, setSurveyName] = useState("");
  const [lines, setLines] = useState([]);
  const [equipmentTag, setEquipmentTag] = useState("");
  const [typicalFor, setTypicalFor] = useState(DEFAULT_TYPICAL_FOR);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const draftRef = useRef(null);
  const linesRef = useRef([]);
  const surveyNameRef = useRef("");
  const equipmentTagRef = useRef("");
  const typicalForRef = useRef(DEFAULT_TYPICAL_FOR);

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

  usePageDebug(
    "job-walk/survey",
    {
      surveyId: querySurveyId || null,
      project: queryProjectNumber || null,
    },
    {
      ready,
      offline,
      draft,
      surveyId,
      surveyName,
      lines,
      equipmentTag,
      typicalFor,
      loading,
      error,
    },
    [
      ready,
      offline,
      draft,
      surveyId,
      surveyName,
      lines,
      equipmentTag,
      typicalFor,
      loading,
      error,
      querySurveyId,
      queryProjectNumber,
    ],
  );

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
      typicalFor: typicalForForSave(typicalForRef.current),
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
      const templateId = String(
        draftRef.current?.templateId || queryTemplateId || "",
      ).trim();
      let Datta = {
        surveyId: id,
        surveyName: surveyNameRef.current,
        lines: nextLines,
        equipmentTag: equipmentTagRef.current,
        typicalFor: typicalForForSave(typicalForRef.current),
        complete,
        ...(templateId ? { templateId } : {}),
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
      setEquipmentTag("");
      setTypicalFor(DEFAULT_TYPICAL_FOR);
      typicalForRef.current = DEFAULT_TYPICAL_FOR;
      let saved = (await loadDraft(person)) || {};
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
        setTypicalFor(typicalForFromStorage(saved.typicalFor));
      }

      if (
        !startFreshVisit &&
        draftMatchesSurvey &&
        reuseLines &&
        reuseLines.length > 0
      ) {
        setSurveyName((current) => current || saved.surveyName || "");
        setLines(reuseLines);
        if (!cancelled) setLoading(false);
        if (projectNumber && /^run_/.test(id)) {
          (async () => {
            try {
              const savedResponse = await fetch(
                `/api/job-walk-projects/${encodeURIComponent(projectNumber)}/surveys/${encodeURIComponent(id)}`,
              );
              const savedData = await savedResponse.json().catch(() => ({}));
              if (savedResponse.ok && savedData.survey && !cancelled) {
                if (
                  Array.isArray(savedData.survey.lines) &&
                  savedData.survey.lines.length > 0
                ) {
                  setLines(cloneLines(savedData.survey.lines));
                }
                if (!saved.equipmentTag && savedData.survey.equipmentTag) {
                  setEquipmentTag(savedData.survey.equipmentTag);
                }
                if (!saved.typicalFor && savedData.survey.typicalFor) {
                  setTypicalFor(
                    typicalForFromStorage(savedData.survey.typicalFor),
                  );
                }
              }
            } catch {
              /* draft already shown */
            }
          })();
        }
        return;
      }

      let projectSurveyRecord = null;
      if (projectNumber && !startFreshVisit) {
        try {
          const savedResponse = await fetch(
            `/api/job-walk-projects/${encodeURIComponent(projectNumber)}/surveys/${encodeURIComponent(id)}`,
          );
          const savedData = await savedResponse.json().catch(() => ({}));
          if (savedResponse.ok && savedData.survey) {
            projectSurveyRecord = savedData.survey;
          } else if (/^run_/.test(id)) {
            setError(
              "Could not load this saved survey from the project. Go back and tap Edit again.",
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
      } else if (!startFreshVisit && /^run_/.test(id)) {
        setError(
          "This survey is missing its project link. Open it again from the job walk.",
        );
        if (!cancelled) setLoading(false);
        return;
      }

      const definitionId =
        queryTemplateId ||
        String(projectSurveyRecord?.templateId || saved.templateId || "").trim() ||
        (id.includes("JobWalkTemplate") ? id : "") ||
        (startFreshVisit || /^run_/.test(id) ? "" : id);

      if (!startFreshVisit && projectSurveyRecord) {
        const serverLines = Array.isArray(projectSurveyRecord.lines)
          ? projectSurveyRecord.lines
          : [];
        const mergedLines =
          draftMatchesSurvey && reuseLines?.length ? reuseLines : serverLines;
        const nextLines =
          mergedLines.length > 0 ? cloneLines(mergedLines) : reuseLines;
        if (nextLines?.length) {
          setLines(nextLines);
        } else if (definitionId) {
          try {
            const response = await fetch(
              `/api/surveys/${encodeURIComponent(definitionId)}`,
            );
            const data = await response.json();
            if (!cancelled && response.ok) {
              setLines(cloneLines(data.survey.lines || []));
            }
          } catch {
            /* empty lines are still editable */
          }
        }
        setSurveyName(
          projectSurveyRecord.surveyName ||
            saved.surveyName ||
            surveyNameRef.current ||
            "",
        );
        if (!draftMatchesSurvey || !saved.equipmentTag) {
          setEquipmentTag(projectSurveyRecord.equipmentTag || "");
          setTypicalFor(typicalForFromStorage(projectSurveyRecord.typicalFor));
        }
        if (!cancelled) setLoading(false);
        return;
      }

      if (reuseLines && !startFreshVisit) {
        setSurveyName((current) => current || saved.surveyName || "");
        setLines(reuseLines);
        if (!cancelled) setLoading(false);
        return;
      }

      if (startFreshVisit) {
        if (reuseLines) {
          setSurveyName((current) => current || saved.surveyName || "");
          setLines(reuseLines);
        } else if (definitionId) {
          try {
            const response = await fetch(
              `/api/surveys/${encodeURIComponent(definitionId)}`,
            );
            const data = await response.json();
            if (!cancelled && response.ok) {
              setSurveyName(data.survey.name || saved.surveyName || "");
              if (!reuseLines) setLines(cloneLines(data.survey.lines || []));
            }
          } catch {
            /* draft is required for a fresh visit */
          }
        }
        if (!cancelled) setLoading(false);
        return;
      }

      const templateLookupId = definitionId || (/^run_/.test(id) ? "" : id);
      if (!templateLookupId) {
        if (!cancelled) {
          setError(
            projectNumber
              ? "Could not load this survey."
              : "Open this survey from a job walk project.",
          );
          setLoading(false);
        }
        return;
      }

      try {
        const response = await fetch(
          `/api/surveys/${encodeURIComponent(templateLookupId)}`,
        );
        const data = await response.json();
        if (cancelled) return;
        if (!response.ok) {
          if (reuseLines?.length) {
            if (!cancelled) setLoading(false);
            return;
          }
          const cached = await loadSurvey(person, templateLookupId);
          if (cached) {
            setSurveyName(cached.name || saved.surveyName || "");
            if (!reuseLines) setLines(cloneLines(cached.lines || []));
            if (!cancelled) setLoading(false);
            return;
          }
          setError(data.error || "Could not load this survey.");
          if (!cancelled) setLoading(false);
          return;
        }
        setSurveyName(data.survey.name || saved.surveyName || "");
        if (!reuseLines) setLines(cloneLines(data.survey.lines || []));
        await saveSurvey(person, data.survey);
      } catch {
        if (cancelled) return;
        const cached = await loadSurvey(person, templateLookupId);
        if (cached) {
          setSurveyName(cached.name || saved.surveyName || "");
          if (!reuseLines) setLines(cloneLines(cached.lines || []));
          setError("");
          if (!cancelled) setLoading(false);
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
  }, [
    ready,
    person,
    querySurveyId,
    queryProjectNumber,
    queryTemplateId,
    startFreshVisit,
  ]);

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

  function addBox() {
    const current = linesRef.current;
    const nextLines = cloneLines([
      ...current,
      createEmptySurveyLine(current.length + 1),
    ]);
    const qty = typicalForForSave(String(nextLines.length));
    setTypicalFor(qty);
    typicalForRef.current = qty;
    updateLines(nextLines);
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
      {!loading && !error && surveyId && !activeProjectNumber ? (
        <Alert severity="warning" sx={{ mb: 2 }}>
          This survey is not linked to a project. Go back to the job walk, complete
          Details, tap Next, then open the survey again before saving photos.
        </Alert>
      ) : null}
      {!loading && !error ? (
        <Stack spacing={1.5} sx={cardSx}>
          <TextField
            label="Equipment tag"
            value={equipmentTag}
            onChange={(event) => setEquipmentTag(event.target.value)}
            fullWidth
            sx={fieldSx}
          />
          <TextField
            label="Quantity (typical)"
            type="number"
            value={typicalFor}
            onChange={(event) => setTypicalFor(event.target.value)}
            fullWidth
            slotProps={{ htmlInput: { min: 0, inputMode: "numeric", step: 1 } }}
            sx={fieldSx}
          />
          <MobileMarkLocationPanel />
        </Stack>
      ) : null}
      {!loading && !error && lines.length === 0 ? (
        <Typography sx={{ color: "text.secondary" }}>
          This survey has no information lines.
        </Typography>
      ) : null}
      <Stack spacing={1}>
        {lines &&
          lines.map((line, index) => (
            <SurveyFormEachLine
              key={line.key || `${index}-${line.field1 || line}`}
              index={index}
              FormLine={line}
              FormLines={lines}
              NewFormLines={updateLines}
              PickCheckBox={false}
              projectNumber={String(
                draft?.projectNumber || queryProjectNumber || "",
              )}
              surveyId={surveyId}
            />
          ))}

        <Button
          variant="outlined"
          onClick={addBox}
          sx={{
            ...outlinedSx,
            flex: 1,
            minHeight: 46,
            fontWeight: 700,
            boxShadow: "none",
            "&:hover": { bgcolor: "action.hover", boxShadow: "none" },
          }}
        >
          Add Box
        </Button>
      </Stack>
      <Button
        variant="contained"
        fullWidth
        onClick={goBack}
        sx={{
          mt: 2,
          bgcolor: ONSITE.ORANGE,
          "&:hover": { bgcolor: "#DC7A16" },
          borderRadius: "14px",
        }}
      >
        Done
      </Button>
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

/** Embed survey editor in a parent ActionDrawer (e.g. DisplayProject). */
export function SurveyPanel(props) {
  return <SurveyFormPage {...props} />;
}

export default function JobWalkSurveyPage() {
  return (
    <Suspense fallback={null}>
      <SurveyFormPage />
    </Suspense>
  );
}
