"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Alert from "@mui/material/Alert";
import Autocomplete, { createFilterOptions } from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import { formCardSx, formFieldSx, outlineButtonSx } from "@/lib/onSiteFormSx";
import ActionDrawer from "@/components/ActionDrawer";
import ClipboardCopy from "@/components/ClipboardCopy";
import GoogleAddressTextField from "@/components/GoogleAddressTextField";
import OnSiteShell, { ONSITE } from "@/components/OnSiteShell";
import JobWalkSubGroupList from "@/components/JobWalkSubGroupList";
import SurveyVisitCard from "@/components/SurveyVisitCard";
import { useSignedInPerson } from "@/components/useSignedInPerson";
import {
  customerName as normalizeCustomerName,
  customerNameKey,
} from "@/lib/customerName";
import { buildJobWalkShareText } from "@/lib/jobWalkShare";
import {
  clearDraft,
  enqueueCustomer,
  enqueueJobWalk,
  enqueueJobWalkProject,
  loadCustomerList,
  loadDraft,
  loadSurvey,
  loadSurveyList,
  saveCustomerList,
  saveDraft,
  saveSurvey,
  saveSurveyList,
} from "@/lib/offlineDb";
import { shareTitleForGroup } from "@/lib/jobWalkSubGroupDisplay";
import { surveyCardSubtitle, surveyDisplayTitle } from "@/lib/surveyDisplay";
import { shortId } from "@/lib/ids";
import { surveyDefinitionFromTemplate } from "@/lib/surveyTemplateShape";
import { usePageDebug } from "@/lib/usePageDebug";
const filterCustomers = createFilterOptions();
const steps = ["Details", "Survey", "Share"];

export function NewJobWalkForm({ projectNumber: projectNumberFromParent } = {}) {
  const theme = useTheme();
  const fieldSx = formFieldSx(theme);
  const cardSx = formCardSx(theme);
  const outlinedSx = outlineButtonSx(theme);
  const router = useRouter();
  const searchParams = useSearchParams();
  const existingProjectNumber = String(
    projectNumberFromParent ?? searchParams.get("project") ?? "",
  ).trim();
  const shareSurveyId = String(searchParams.get("share") || "").trim();
  const startFresh = searchParams.get("fresh") === "1";
  const { person, ready, offline } = useSignedInPerson();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customers, setCustomers] = useState([]);
  const [address, setAddress] = useState("");
  const [surveys, setSurveys] = useState([]);
  const [projectSurveys, setProjectSurveys] = useState([]);
  const [selectedSurveyIds, setSelectedSurveyIds] = useState(() => new Set());
  const [subGroups, setSubGroups] = useState([]);
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [shareLinkDrawerOpen, setShareLinkDrawerOpen] = useState(false);
  const [shareLinkUrl, setShareLinkUrl] = useState("");
  const [shareLinkTitle, setShareLinkTitle] = useState("");
  const [sharingGroupId, setSharingGroupId] = useState("");
  const [surveyId, setSurveyId] = useState("");
  const [templateSelectValue, setTemplateSelectValue] = useState("");
  const [surveyName, setSurveyName] = useState("");
  const [lines, setLines] = useState([]);
  const [listError, setListError] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [creatingProject, setCreatingProject] = useState(false);
  const [sharePreview, setSharePreview] = useState("");
  const [usingCachedSurveys, setUsingCachedSurveys] = useState(false);
  const [draftReady, setDraftReady] = useState(false);
  const [projectNumber, setProjectNumber] = useState(existingProjectNumber);
  const [clientProjectId, setClientProjectId] = useState("");
  const keepDraft = useRef(true);
  const customersRef = useRef([]);
  const committedCustomer = useRef("");

  usePageDebug(
    "job-walk/new",
    {
      project: existingProjectNumber || null,
      share: shareSurveyId || null,
      fresh: startFresh,
    },
    {
      ready,
      offline,
      step,
      stepLabel: steps[step],
      projectNumber,
      clientProjectId,
      name,
      customerName,
      address,
      customers,
      surveys,
      projectSurveys,
      surveyId,
      surveyName,
      lines,
      listError,
      error,
      notice,
      saving,
      saved,
      creatingProject,
      sharePreview,
      usingCachedSurveys,
      draftReady,
    },
    [
      ready,
      offline,
      step,
      projectNumber,
      clientProjectId,
      name,
      customerName,
      address,
      customers,
      surveys,
      projectSurveys,
      surveyId,
      surveyName,
      lines,
      listError,
      error,
      notice,
      saving,
      saved,
      creatingProject,
      sharePreview,
      usingCachedSurveys,
      draftReady,
      existingProjectNumber,
      shareSurveyId,
      startFresh,
    ],
  );

  useEffect(() => {
    customersRef.current = customers;
  }, [customers]);

  useEffect(() => {
    if (!ready || !person) return undefined;
    let cancelled = false;
    (async () => {
      const cached = await loadCustomerList(person);
      if (!cancelled && cached) setCustomers(cached);
      try {
        const response = await fetch("/api/customers");
        const data = await response.json();
        if (cancelled || !response.ok) return;
        const list = Array.isArray(data.customers) ? data.customers : [];
        setCustomers(list);
        await saveCustomerList(person, list);
      } catch {
        /* keep the customer names saved on this phone */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, person]);

  useEffect(() => {
    if (!ready || !person) return undefined;
    let cancelled = false;
    (async () => {
      if (startFresh) {
        keepDraft.current = false;
        await clearDraft(person);
        keepDraft.current = true;
        setDraftReady(true);
        router.replace("/job-walk/new");
        return;
      }
      const draft = await loadDraft(person);
      if (existingProjectNumber) {
        try {
          const response = await fetch(
            `/api/job-walk-projects/${encodeURIComponent(existingProjectNumber)}`,
          );
          const data = await response.json();
          if (!cancelled && response.ok && data.project) {
            setProjectNumber(data.project.projectNumber);
            setClientProjectId(
              data.project.clientProjectId || draft?.clientProjectId || "",
            );
            setName(data.project.name || "");
            setCustomerName(data.project.customerName || "");
            setAddress(data.project.address || "");
            if (shareSurveyId) {
              let shared = null;
              try {
                const surveyResponse = await fetch(
                  `/api/job-walk-projects/${encodeURIComponent(data.project.projectNumber)}/surveys/${encodeURIComponent(shareSurveyId)}`,
                );
                const surveyData = await surveyResponse
                  .json()
                  .catch(() => ({}));
                if (surveyResponse.ok) shared = surveyData.survey;
              } catch {
                shared = null;
              }
              const nextName = shared?.surveyName || draft?.surveyName || "";
              const nextLines = Array.isArray(shared?.lines)
                ? shared.lines
                : Array.isArray(draft?.lines)
                  ? draft.lines
                  : [];
              setSurveyId(shareSurveyId);
              setSurveyName(nextName);
              setLines(nextLines);
              setStep(2);
              await saveDraft(person, {
                name: data.project.name || "",
                customerName: data.project.customerName || "",
                address: data.project.address || "",
                surveyId: shareSurveyId,
                surveyName: nextName,
                lines: nextLines,
                step: 2,
                projectNumber: data.project.projectNumber,
                clientProjectId:
                  data.project.clientProjectId || draft?.clientProjectId || "",
              });
              router.replace(
                `/job-walk/new?project=${encodeURIComponent(data.project.projectNumber)}`,
              );
            } else if (
              draft &&
              String(draft.projectNumber || "") ===
                String(data.project.projectNumber)
            ) {
              setSurveyId(draft.surveyId || "");
              setSurveyName(draft.surveyName || "");
              setLines(Array.isArray(draft.lines) ? draft.lines : []);
              setStep(Number.isInteger(draft.step) ? draft.step : 1);
            } else {
              setStep(1);
            }
            setDraftReady(true);
            return;
          }
        } catch {
          /* fall through to the saved draft */
        }
      }
      if (cancelled) return;
      if (draft) {
        setName(draft.name || "");
        setCustomerName(draft.customerName || "");
        setAddress(draft.address || "");
        setSurveyId(draft.surveyId || "");
        setSurveyName(draft.surveyName || "");
        setLines(Array.isArray(draft.lines) ? draft.lines : []);
        setStep(Number.isInteger(draft.step) ? draft.step : 0);
        setProjectNumber(draft.projectNumber || "");
        setClientProjectId(draft.clientProjectId || "");
      }
      setDraftReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, person, existingProjectNumber, shareSurveyId, startFresh, router]);

  useEffect(() => {
    if (!draftReady || !person || saved) return undefined;
    const handle = setTimeout(() => {
      if (!keepDraft.current) return;
      loadDraft(person).then((existing) => {
        if (!keepDraft.current) return;
        saveDraft(person, {
          ...(existing || {}),
          name,
          customerName,
          address,
          surveyId,
          surveyName,
          lines,
          step,
          projectNumber,
          clientProjectId,
        });
      });
    }, 300);
    return () => clearTimeout(handle);
  }, [
    draftReady,
    person,
    saved,
    name,
    customerName,
    address,
    surveyId,
    surveyName,
    lines,
    step,
    projectNumber,
    clientProjectId,
  ]);

  useEffect(() => {
    if (!draftReady || !person || saved) return undefined;
    function saveNow() {
      if (!keepDraft.current) return;
      loadDraft(person).then((existing) => {
        if (!keepDraft.current) return;
        saveDraft(person, {
          ...(existing || {}),
          name,
          customerName,
          address,
          surveyId,
          surveyName,
          lines,
          step,
          projectNumber,
          clientProjectId,
        });
      });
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
  }, [
    draftReady,
    person,
    saved,
    name,
    customerName,
    address,
    surveyId,
    surveyName,
    lines,
    step,
    projectNumber,
    clientProjectId,
  ]);

  // useEffect(() => {
  //   if (!ready || !person) return undefined;
  //   let cancelled = false;
  //   (async () => {
  //     try {
  //       const response = await fetch("/api/templates");
  //       const data = await response.json();
  //       if (cancelled) return;
  //       if (!response.ok) {
  //         setError(data.error || "Could not load templates.");
  //         return;
  //       }
  //       setTemplates(data.templates || []);
  //     } catch {
  //       if (!cancelled) setError("Network error. Try again.");
  //     } finally {
  //       if (!cancelled) setLoading(false);
  //     }
  //   })();
  //   return () => {
  //     cancelled = true;
  //   };
  // }, [ready, person]);

  useEffect(() => {
    if (!ready || !person) return undefined;
    let cancelled = false;
    (async () => {
      try {
        //  const response = await fetch("/api/surveys");
        const response = await fetch("/api/templates");
        const data = await response.json();
        console.log("Survey-list-data", data);
        if (cancelled) return;
        if (!response.ok) {
          const cached = await loadSurveyList(person);
          if (cached) {
            setSurveys(cached);
            setUsingCachedSurveys(true);
            setListError("");
            return;
          }
          setListError(data.error || "Could not load surveys.");
          return;
        }
        const list = data.templates || [];
        setSurveys(list);
        setUsingCachedSurveys(false);
        await saveSurveyList(person, list);
        await Promise.all(
          list.map(async (survey) => {
            try {
              const detailResponse = await fetch(
                `/api/surveys/${encodeURIComponent(survey.id)}`,
              );
              const detail = await detailResponse.json().catch(() => ({}));
              console.log("Template-detail-data", detail);
              if (detailResponse.ok && detail.survey) {
                await saveSurvey(person, detail.survey);
                return;
              }
              const fromList = surveyDefinitionFromTemplate(survey);
              if (fromList.lines.length) await saveSurvey(person, fromList);
            } catch {
              /* a missing detail can still be loaded the next time this page is online */
            }
          }),
        );
      } catch {
        if (cancelled) return;
        const cached = await loadSurveyList(person);
        if (cached) {
          setSurveys(cached);
          setUsingCachedSurveys(true);
          setListError("");
          return;
        }
        setListError("Network error. Try again.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, person]);

  useEffect(() => {
    if (!ready || !person || !projectNumber) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch(
          `/api/job-walk-projects/${encodeURIComponent(projectNumber)}/surveys`,
        );
        const data = await response.json();
        if (!cancelled && response.ok) {
          setProjectSurveys(Array.isArray(data.surveys) ? data.surveys : []);
        }
      } catch {
        /* cards still open from the company survey list */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, person, projectNumber]);

  async function loadSubGroups() {
    if (!projectNumber) {
      setSubGroups([]);
      return;
    }
    try {
      const response = await fetch(
        `/api/job-walk-projects/${encodeURIComponent(projectNumber)}/sub-groups`,
      );
      const data = await response.json().catch(() => ({}));
      console.log("Sub-project-data", data);
      if (response.ok) {
        setSubGroups(Array.isArray(data.groups) ? data.groups : []);
      }
    } catch {
      /* keep existing list */
    }
  }

  useEffect(() => {
    if (!ready || !person || !projectNumber || step !== 1) return undefined;
    loadSubGroups();
    return undefined;
  }, [ready, person, projectNumber, step]);

  function setSurveySelected(surveyId, checked) {
    const id = String(surveyId || "").trim();
    if (!id) return;
    setSelectedSurveyIds((current) => {
      const next = new Set(current);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function generateGroupProposal(group) {
    const subId = String(group?.subProjectId || "").trim();
    const number = String(projectNumber || "").trim();
    if (!number || !subId) {
      setError("Save the project before generating a proposal.");
      return;
    }
    router.push(
      `/job-walk/generated-proposals?project=${encodeURIComponent(number)}&group=${encodeURIComponent(subId)}`,
    );
  }

  async function openShareSubGroup(group) {
    const subId = String(group?.subProjectId || "").trim();
    if (!projectNumber || !subId) {
      setError("Save the project before sharing a group.");
      return;
    }
    setSharingGroupId(subId);
    setError("");
    try {
      const response = await fetch(
        `/api/job-walk-projects/${encodeURIComponent(projectNumber)}/sub-groups/${encodeURIComponent(subId)}/share-link`,
        { method: "POST" },
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || "Could not create share link.");
      }
      const path = String(data.path || "").trim();
      const url =
        path && typeof window !== "undefined"
          ? `${window.location.origin}${path}`
          : path;
      setShareLinkTitle(shareTitleForGroup(group, { projectSurveys }));
      setShareLinkUrl(url);
      setShareLinkDrawerOpen(true);
    } catch (shareError) {
      setError(shareError.message || "Could not prepare the share link.");
    } finally {
      setSharingGroupId("");
    }
  }

  async function createSurveyGroup() {
    if (!projectNumber) {
      setError("Save the project details before creating a group.");
      return;
    }
    const ids = [...selectedSurveyIds];
    if (ids.length === 0) {
      setError("Select at least one survey.");
      return;
    }
    setError("");
    setNotice("");
    setCreatingGroup(true);
    try {
      const response = await fetch(
        `/api/job-walk-projects/${encodeURIComponent(projectNumber)}/sub-groups`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ surveyIds: ids }),
        },
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "Could not create this group.");
        return;
      }
      setSelectedSurveyIds(new Set());
      await loadSubGroups();
      setNotice(
        `Group created with ${ids.length} survey${ids.length === 1 ? "" : "s"}.`,
      );
    } catch {
      setError("Network error. Try again.");
    } finally {
      setCreatingGroup(false);
    }
  }

  async function saveCurrentProjectSurvey(complete = false) {
    if (!projectNumber || !surveyId) return;
    try {
      const response = await fetch(
        `/api/job-walk-projects/${encodeURIComponent(projectNumber)}/surveys`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            surveyId,
            surveyName,
            lines,
            complete,
          }),
        },
      );
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.survey) {
        setProjectSurveys((current) => {
          const next = current.filter(
            (item) => item.surveyId !== data.survey.surveyId,
          );
          return [data.survey, ...next];
        });
      }
    } catch {
      /* the draft still holds the answers on this phone */
    }
  }

  async function loadBlankTemplateLines(templateKey) {
    const key = String(templateKey || "").trim();
    if (!key) return [];
    const match = surveys.find((survey) => survey.id === key);
    if (match) {
      const fromTemplate = surveyDefinitionFromTemplate(match);
      if (fromTemplate.lines.length) return fromTemplate.lines;
    }
    try {
      const response = await fetch(`/api/surveys/${encodeURIComponent(key)}`);
      const data = await response.json().catch(() => ({}));
      if (
        response.ok &&
        Array.isArray(data.survey?.lines) &&
        data.survey.lines.length > 0
      ) {
        return data.survey.lines;
      }
    } catch {
      /* offline cache below */
    }
    if (person) {
      const cached = await loadSurvey(person, key);
      if (Array.isArray(cached?.lines) && cached.lines.length > 0) {
        return cached.lines;
      }
    }
    return [];
  }

  async function openSurvey(id, { fresh = false } = {}) {
    const surveyKey = String(id || "").trim();
    if (!surveyKey) return;
    setError("");
    setNotice("");

    if (!name.trim() || !normalizeCustomerName(customerName)) {
      setError(
        "Enter the job walk name and customer on Details before opening a survey.",
      );
      setStep(0);
      return;
    }

    let activeProjectNumber = String(projectNumber || "").trim();
    if (!activeProjectNumber) {
      try {
        await commitCustomer(customerName);
        const saved = await ensureProject();
        activeProjectNumber = String(saved.projectNumber || "").trim();
        if (saved.projectNumber) {
          setProjectNumber(saved.projectNumber);
          if (saved.clientProjectId) setClientProjectId(saved.clientProjectId);
        }
        if (!activeProjectNumber) {
          setError(
            "Save the project first (tap Next on Details while online), then choose a survey.",
          );
          setStep(0);
          return;
        }
      } catch (saveError) {
        setError(saveError.message || "Could not save this project.");
        return;
      }
    }

    const templateKey = fresh ? surveyKey : "";
    const instanceId = fresh ? shortId("run_") : surveyKey;
    const match = surveys.find((survey) => survey.id === surveyKey);
    const saved = projectSurveys.find((survey) => survey.surveyId === surveyKey);
    const templateName =
      match?.name || saved?.surveyName || surveyName || "Survey";
    let nextName = templateName;
    let nextLines = [];
    let nextTemplateId = templateKey;

    if (fresh) {
      if (surveyId) {
        await saveCurrentProjectSurvey(false);
      }
      nextTemplateId = surveyKey;
      nextLines = await loadBlankTemplateLines(surveyKey);
    } else {
      if (activeProjectNumber && surveyId && surveyId !== surveyKey) {
        await saveCurrentProjectSurvey(false);
      }
      nextLines = surveyKey === surveyId ? lines : [];
      let savedProjectSurvey = saved;
      if (activeProjectNumber) {
        try {
          const response = await fetch(
            `/api/job-walk-projects/${encodeURIComponent(activeProjectNumber)}/surveys/${encodeURIComponent(surveyKey)}`,
          );
          const data = await response.json().catch(() => ({}));
          if (response.ok && data.survey) {
            savedProjectSurvey = data.survey;
            if (
              Array.isArray(data.survey.lines) &&
              data.survey.lines.length > 0
            ) {
              nextLines = data.survey.lines;
            }
            nextName = data.survey.surveyName || nextName;
          } else if (/^run_/.test(surveyKey)) {
            setError(
              data.error ||
                "Could not open this saved survey. Refresh the page and try again.",
            );
            return;
          }
        } catch {
          if (/^run_/.test(surveyKey)) {
            setError("Could not open this saved survey. Check your connection.");
            return;
          }
        }
      } else if (/^run_/.test(surveyKey)) {
        setError("Save the project before opening this survey.");
        return;
      }
      nextTemplateId = String(
        savedProjectSurvey?.templateId || saved?.templateId || "",
      ).trim();
      if (!nextTemplateId && surveyKey.includes("JobWalkTemplate")) {
        nextTemplateId = surveyKey;
      }
      if (!nextLines || nextLines.length === 0) {
        if (nextTemplateId) {
          nextLines = await loadBlankTemplateLines(nextTemplateId);
        } else if (!surveyKey.startsWith("run_")) {
          nextLines = await loadBlankTemplateLines(surveyKey);
        }
      }
    }

    const templateIdForSave = String(
      nextTemplateId ||
        (match?.id && String(match.id).includes("JobWalkTemplate") ? match.id : "") ||
        (surveyKey.includes("JobWalkTemplate") ? surveyKey : "") ||
        (fresh ? surveyKey : ""),
    ).trim();

    try {
      const response = await fetch(
        `/api/job-walk-projects/${encodeURIComponent(activeProjectNumber)}/surveys`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            surveyId: instanceId,
            ...(templateIdForSave ? { templateId: templateIdForSave } : {}),
            surveyName: nextName,
            lines: nextLines,
            equipmentTag: fresh ? "" : undefined,
            typicalFor: fresh ? "1" : undefined,
            complete: false,
          }),
        },
      );
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.survey) {
        setProjectSurveys((current) => {
          const next = current.filter(
            (item) => item.surveyId !== data.survey.surveyId,
          );
          return [data.survey, ...next];
        });
      }
    } catch {
      /* survey page draft still works if this request fails */
    }

    setSurveyId(instanceId);
    setSurveyName(nextName);
    setLines(nextLines);
    if (fresh) setTemplateSelectValue("");
    if (person) {
      await saveDraft(person, {
        name,
        customerName,
        address,
        surveyId: instanceId,
        ...(templateIdForSave ? { templateId: templateIdForSave } : {}),
        surveyName: nextName,
        lines: nextLines,
        equipmentTag: fresh ? "" : undefined,
        typicalFor: fresh ? "1" : undefined,
        step: 1,
        projectNumber: activeProjectNumber,
        clientProjectId,
      });
    }
    const projectQuery = `&project=${encodeURIComponent(activeProjectNumber)}`;
    const templateForUrl = templateIdForSave || nextTemplateId || (fresh ? surveyKey : "");
    const templateQuery = templateForUrl
      ? `&template=${encodeURIComponent(templateForUrl)}`
      : "";
    const freshQuery = fresh ? "&fresh=1" : "";
    router.push(
      `/job-walk/survey?surveyId=${encodeURIComponent(instanceId)}${projectQuery}${freshQuery}${templateQuery}`,
    );
  }

  function shareSavedSurvey(survey) {
    const id = String(survey?.surveyId || "").trim();
    const number = String(projectNumber || "").trim();
    if (!id || !number) return;
    router.push(
      `/job-walk/ShowSurvey?surveyId=${encodeURIComponent(id)}&project=${encodeURIComponent(number)}`,
    );
  }

  function lineText(line) {
    return typeof line === "string"
      ? line.trim()
      : String(line?.field1 || "").trim();
  }

  function rememberCustomer(value) {
    const next = normalizeCustomerName(value);
    const key = customerNameKey(next);
    const match = customersRef.current.find(
      (item) => customerNameKey(item) === key,
    );
    const chosen = match || next;
    if (!match && next) {
      const list = [...customersRef.current, chosen].sort((a, b) =>
        a.localeCompare(b),
      );
      customersRef.current = list;
      setCustomers(list);
      if (person) saveCustomerList(person, list);
    }
    if (chosen) setCustomerName(chosen);
    return { chosen, isNew: Boolean(next) && !match };
  }

  async function commitCustomer(value) {
    const { chosen, isNew } = rememberCustomer(value);
    if (
      !chosen ||
      !isNew ||
      committedCustomer.current === customerNameKey(chosen)
    )
      return;
    try {
      const response = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: chosen }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        const savedName = normalizeCustomerName(data.customer?.name) || chosen;
        committedCustomer.current = customerNameKey(savedName);
        if (customerNameKey(savedName) !== customerNameKey(chosen))
          rememberCustomer(savedName);
        return;
      }
      if (response.status === 401) await enqueueCustomer(person, chosen);
    } catch {
      await enqueueCustomer(person, chosen);
    }
  }

  async function persistJobWalkDraft({
    nextStep,
    nextProjectNumber,
    nextClientId,
  }) {
    if (!person || !keepDraft.current) return;
    const existing = (await loadDraft(person)) || {};
    await saveDraft(person, {
      ...existing,
      name,
      customerName,
      address,
      surveyId,
      surveyName,
      lines,
      step: nextStep,
      projectNumber: nextProjectNumber ?? projectNumber,
      clientProjectId: nextClientId ?? clientProjectId,
    });
  }

  async function ensureProject() {
    const nextClientId = clientProjectId || crypto.randomUUID();
    if (!clientProjectId) setClientProjectId(nextClientId);
    const body = {
      name: name.trim(),
      customerName: customerName.trim(),
      address: address.trim(),
      clientProjectId: nextClientId,
      createdAt: new Date().toISOString(),
    };

    if (projectNumber) {
      try {
        const response = await fetch(
          `/api/job-walk-projects/${encodeURIComponent(projectNumber)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          },
        );
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          if (response.status === 401 || !navigator.onLine) {
            return {
              projectNumber,
              clientProjectId: nextClientId,
              queued: true,
            };
          }
          throw new Error(data.error || "Could not save this project.");
        }
        const number = data.project?.projectNumber || projectNumber;
        return {
          projectNumber: number,
          clientProjectId: data.project?.clientProjectId || nextClientId,
          queued: false,
        };
      } catch (patchError) {
        if (navigator.onLine && patchError?.message) throw patchError;
        return { projectNumber, clientProjectId: nextClientId, queued: true };
      }
    }

    try {
      const response = await fetch("/api/job-walk-projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.project?.projectNumber) {
        return {
          projectNumber: data.project.projectNumber,
          clientProjectId: data.project.clientProjectId || nextClientId,
          queued: false,
        };
      }
      if (response.status !== 401 && navigator.onLine) {
        throw new Error(data.error || "Could not create this project.");
      }
    } catch (createError) {
      if (
        navigator.onLine &&
        createError?.message &&
        !/network|fetch/i.test(createError.message)
      ) {
        throw createError;
      }
    }

    await enqueueJobWalkProject({ person, body });
    return { projectNumber: "", clientProjectId: nextClientId, queued: true };
  }

  async function goNext() {
    if (step === 0 && (!name.trim() || !normalizeCustomerName(customerName)))
      return;
    setError("");
    if (step === 0) {
      setCreatingProject(true);
      try {
        await commitCustomer(customerName);
        const saved = await ensureProject();
        const nextProjectNumber = saved.projectNumber || projectNumber;
        if (saved.projectNumber) setProjectNumber(saved.projectNumber);
        if (saved.clientProjectId) setClientProjectId(saved.clientProjectId);
        await persistJobWalkDraft({
          nextStep: 1,
          nextProjectNumber,
          nextClientId: saved.clientProjectId,
        });
        if (
          saved.projectNumber &&
          saved.projectNumber !== existingProjectNumber
        ) {
          router.replace(
            `/job-walk/new?project=${encodeURIComponent(saved.projectNumber)}`,
          );
        }
        if (saved.queued && navigator.onLine) {
          setNotice(
            "Project details are saved on this phone and will sync when you are back online.",
          );
        }
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("jobwalks-changed"));
        }
      } catch (createError) {
        setError(createError.message || "Could not save this project.");
        setCreatingProject(false);
        return;
      }
      setCreatingProject(false);
    }
    if (step === 1) {
      await createSurveyGroup();
      return;
    }
    setStep((current) => Math.min(current + 1, 2));
  }

  async function deliverShare(text) {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: name.trim(), text });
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

  async function share(mode) {
    const sharedLines =
      mode === "full"
        ? lines.map(lineText).filter(Boolean)
        : lines
            .filter((line) => line?.PickSelected)
            .map(lineText)
            .filter(Boolean);
    const payload = {
      name: name.trim(),
      customerName: customerName.trim(),
      address: address.trim(),
      surveyId,
      surveyName,
      shareMode: mode,
      sharedLines,
      projectNumber,
      clientProjectId,
      createdAt: new Date().toISOString(),
    };
    const conductedBy =
      person?.field1 || person?.Activefield1 || person?.name || "";
    setError("");
    setNotice("");
    setSaving(true);
    try {
      let queued = false;
      let queuedBecause = "offline";
      let shareText = "";
      try {
        const response = await fetch("/api/job-walks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await response.json().catch(() => ({}));
        if (response.ok) {
          shareText =
            data.jobWalk?.shareText ||
            buildJobWalkShareText({ ...payload, conductedBy });
          if (data.jobWalk?.projectNumber)
            setProjectNumber(data.jobWalk.projectNumber);
        } else if (response.status === 401 || !navigator.onLine) {
          queuedBecause = response.status === 401 ? "signin" : "offline";
          await enqueueJobWalk({ person, body: payload });
          queued = true;
          shareText = buildJobWalkShareText({ ...payload, conductedBy });
        } else {
          setError(data.error || "Could not save this job walk.");
          return;
        }
      } catch {
        await enqueueJobWalk({ person, body: payload });
        queued = true;
        queuedBecause = "offline";
        shareText = buildJobWalkShareText({ ...payload, conductedBy });
      }

      keepDraft.current = false;
      await clearDraft(person);
      setSaved(true);
      const outcome = await deliverShare(shareText);
      if (queued) {
        const waiting =
          queuedBecause === "signin"
            ? "Sign in again to upload it."
            : "It will upload when you are back online.";
        if (outcome === "cancelled") {
          setNotice(`Saved on this phone. Share was cancelled. ${waiting}`);
        } else if (outcome === "shared") {
          setNotice(`Saved on this phone and shared. ${waiting}`);
        } else if (outcome === "copied") {
          setNotice(
            `Saved on this phone. The survey text was copied. ${waiting}`,
          );
        } else {
          setNotice(`Saved on this phone. ${waiting}`);
        }
        return;
      }
      if (outcome === "cancelled") {
        setNotice("Job walk saved. Share was cancelled.");
        return;
      }
      if (outcome === "shared") {
        setNotice("Job walk saved and shared.");
        return;
      }
      if (outcome === "copied") {
        setNotice("Job walk saved. The survey text was copied.");
        return;
      }
      setNotice("Job walk saved.");
    } finally {
      setSaving(false);
    }
  }

  console.log("surveys", surveys, "creatingProject", creatingProject);

  const selectedCount = lines.filter((line) => line?.PickSelected).length;
  const companyId = person?.CompanyId || person?.companyId || "";
  const conductedBy =
    person?.field1 || person?.Activefield1 || person?.name || "";

    
  return (
    <OnSiteShell
      backLabel="App"
      title="Job Walk App" //{projectNumber ? `Project ${projectNumber}` : "New Job Walk"}
      // onBack={() => router.push(projectNumber ? `/job-walk/project/${projectNumber}` : "/home")}
      onBack={() => router.push("/home")}
    >
      {!ready ? (
        <Typography sx={{ color: "text.secondary" }}>Loading…</Typography>
      ) : null}
      {ready && !companyId ? (
        <Alert severity="warning">
          This account is not linked to a company.
        </Alert>
      ) : null}
      {ready && companyId ? (
        <Stack spacing={2}>
          <Box>
            <Typography sx={{ color: "text.secondary", fontSize: "0.82rem" }}>
              {steps[step]} · Step {step + 1} of 3
            </Typography>
            <Typography
              sx={{
                fontWeight: 800,
                fontSize: "1.55rem",
                color: "text.primary",
                lineHeight: 1.2,
              }}
            >
              {name.trim() || "New Job Walk"}
            </Typography>
            <Typography sx={{ color: "text.secondary", mt: 0.4 }}>
              {[customerName, address].filter(Boolean).join(" · ") ||
                "Add the customer and site details."}
            </Typography>
          </Box>

          {error ? <Alert severity="error">{error}</Alert> : null}
          {offline ? (
            <Alert severity="info">
              No signal. You are signed in from this phone.
            </Alert>
          ) : usingCachedSurveys ? (
            <Alert severity="info">Using surveys saved on this phone.</Alert>
          ) : null}
          {notice ? <Alert severity="success">{notice}</Alert> : null}

          {step === 0 ? (
            <Stack spacing={1.5} sx={cardSx}>
              <TextField
                label="Job Walk name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                sx={fieldSx}
              />
              <Autocomplete
                freeSolo
                fullWidth
                selectOnFocus
                clearOnBlur={false}
                handleHomeEndKeys
                options={customers}
                inputValue={customerName}
                onInputChange={(event, value) => setCustomerName(value)}
                onChange={(event, value) => {
                  const next =
                    typeof value === "string" ? value : value?.inputValue || "";
                  setCustomerName(next);
                  commitCustomer(next);
                }}
                onBlur={(event) => {
                  if (
                    event.relatedTarget?.closest?.(
                      ".MuiAutocomplete-popper, .MuiAutocomplete-listbox",
                    )
                  )
                    return;
                  commitCustomer(customerName);
                }}
                filterOptions={(options, params) => {
                  const filtered = filterCustomers(options, params);
                  const typed = normalizeCustomerName(params.inputValue);
                  const exists = options.some(
                    (option) =>
                      customerNameKey(option) === customerNameKey(typed),
                  );
                  if (typed && !exists)
                    filtered.push({
                      inputValue: typed,
                      title: `Add "${typed}"`,
                    });
                  return filtered;
                }}
                getOptionLabel={(option) => {
                  if (typeof option === "string") return option;
                  return option.inputValue || option.title || "";
                }}
                renderOption={(props, option) => {
                  const { key, ...rest } = props;
                  return (
                    <li
                      key={key}
                      {...rest}
                    >
                      {typeof option === "string" ? option : option.title}
                    </li>
                  );
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Customer name"
                    required
                    sx={fieldSx}
                  />
                )}
              />
              <GoogleAddressTextField
                label="Address"
                value={address}
                onValueChange={setAddress}
                sx={fieldSx}
              />
            </Stack>
          ) : null}

          {step === 1 ? (
            <Stack spacing={1.25}>
              <Stack spacing={1.5} sx={cardSx}>
                {listError ? <Alert severity="error">{listError}</Alert> : null}
                <TextField
                  select
                  label="Select a survey type"
                  value={templateSelectValue}
                  onChange={(event) => {
                    const value = event.target.value;
                    setTemplateSelectValue(value);
                    if (value) void openSurvey(value, { fresh: true });
                  }}
                  helperText={
                    surveys.length === 0
                      ? "No surveys are available for this company."
                      : "Choosing a survey type opens it on a new page."
                  }
                  slotProps={{ select: { displayEmpty: true } }}
                  sx={fieldSx}
                >
                  <MenuItem
                    value=""
                    disabled
                  >
                    Select a survey type
                  </MenuItem>
                  {surveys.map((survey) => (
                    <MenuItem
                      key={survey.id}
                      value={survey.id}
                    >
                      {survey.name}
                    </MenuItem>
                  ))}
                </TextField>
              </Stack>
              <Stack
                direction="row"
                alignItems="baseline"
                justifyContent="space-between"
                sx={{ px: 0.25, pt: 0.5 }}
              >
                <Typography
                  sx={{
                    fontWeight: 800,
                    fontSize: "1.15rem",
                    color: "text.primary",
                  }}
                >
                  Surveys
                </Typography>
                <Typography sx={{ color: "text.secondary", fontSize: "0.82rem" }}>
                  {projectSurveys.length} saved
                </Typography>
              </Stack>
              {projectSurveys.length === 0 ? (
                <Typography sx={{ color: "text.secondary", px: 0.25 }}>
                  Completed surveys for this project will show here.
                </Typography>
              ) : (
                projectSurveys.map((survey) => (
                  <SurveyVisitCard
                    key={survey.id || survey.surveyId}
                    selectable
                    selected={selectedSurveyIds.has(survey.surveyId)}
                    onSelectedChange={(checked) =>
                      setSurveySelected(survey.surveyId, checked)
                    }
                    title={surveyDisplayTitle(survey)}
                    subtitle={surveyCardSubtitle(survey)}
                    badge={survey.status || "Saved"}
                    onEdit={() => openSurvey(survey.surveyId)}
                    onShare={() => shareSavedSurvey(survey)}
                  />
                ))
              )}
            </Stack>
          ) : null}

          {step === 2 ? (
            <Stack spacing={1.5} sx={cardSx}>
              <Typography sx={{ color: "text.secondary" }}>
                {surveyName
                  ? `Survey: ${surveyName}`
                  : "Choose a survey before sharing."}
                {selectedCount > 0
                  ? ` ${selectedCount} line${selectedCount === 1 ? "" : "s"} selected.`
                  : ""}
              </Typography>
              {conductedBy ? (
                <Typography sx={{ color: "text.primary", fontWeight: 700 }}>
                  {conductedBy}
                </Typography>
              ) : null}
              <Button
                variant="contained"
                disabled={saving || saved || selectedCount === 0}
                onClick={() => share("selected")}
                sx={{
                  bgcolor: ONSITE.ORANGE,
                  "&:hover": { bgcolor: "#DC7A16" },
                  borderRadius: "14px",
                }}
              >
                Share selected information from survey
              </Button>
              <Button
                variant="outlined"
                disabled={saving || saved || !surveyId}
                onClick={() => share("full")}
                sx={outlinedSx}
              >
                Share full survey
              </Button>
              {saved && projectNumber ? (
                <Button
                  component={Link}
                  href={`/job-walk/project/${projectNumber}`}
                  variant="text"
                  sx={{ color: "primary.main" }}
                >
                  Open project {projectNumber}
                </Button>
              ) : null}
            </Stack>
          ) : null}

          {step < 2 ? (
            <Stack
              direction="row"
              spacing={1.25}
            >
              {step > 0 ? (
                <Button
                  variant="outlined"
                  onClick={() => setStep((current) => current - 1)}
                  fullWidth
                  sx={outlinedSx}
                >
                  Back
                </Button>
              ) : null}
              <Button
                variant="contained"
                onClick={goNext}
                fullWidth
                disabled={
                  creatingProject ||
                  creatingGroup ||
                  (step === 0 && (!name.trim() || !customerName.trim())) ||
                  (step === 1 &&
                    (!projectNumber ||
                      projectSurveys.length === 0 ||
                      selectedSurveyIds.size === 0))
                }
                sx={{
                  bgcolor: ONSITE.ORANGE,
                  "&:hover": { bgcolor: "#DC7A16" },
                  borderRadius: "14px",
                }}
              >
                {creatingProject
                  ? "Saving project…"
                  : step === 1
                    ? creatingGroup
                      ? "Creating group…"
                      : "Create Group"
                    : "Next"}
              </Button>
            </Stack>
          ) : null}

          {step === 1 ? (
            <JobWalkSubGroupList
              groups={subGroups}
              projectSurveys={projectSurveys}
              projectNumber={projectNumber}
              sharingGroupId={sharingGroupId}
              onShare={openShareSubGroup}
              onGenerateProposal={generateGroupProposal}
              onGroupSaved={loadSubGroups}
              onError={setError}
            />
          ) : null}

          {step >= 2 ? (
            <Button
              variant="outlined"
              onClick={() => setStep(1)}
              disabled={saving}
              fullWidth
              sx={outlinedSx}
            >
              Back
            </Button>
          ) : null}
        </Stack>
      ) : null}

      <Dialog
        open={Boolean(sharePreview)}
        onClose={() => setSharePreview("")}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Shared survey</DialogTitle>
        <DialogContent>
          <Typography sx={{ whiteSpace: "pre-wrap" }}>
            {sharePreview}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setSharePreview("")}>Close</Button>
          <Button
            component={Link}
            href={
              projectNumber
                ? `/job-walk/project/${projectNumber}`
                : "/dashboard"
            }
            variant="contained"
          >
            {projectNumber ? "Open project" : "Dashboard"}
          </Button>
        </DialogActions>
      </Dialog>
      <ActionDrawer
        open={shareLinkDrawerOpen}
        title={shareLinkTitle.trim() || "Share link"}
        onClose={() => setShareLinkDrawerOpen(false)}
      >
        <ClipboardCopy
          copyText={shareLinkUrl}
          newtitle={shareLinkTitle}
        />
      </ActionDrawer>
    </OnSiteShell>
  );
}

