"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardHeader from "@mui/material/CardHeader";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import ActionDrawer from "@/components/ActionDrawer";
import SurveyFormEachLine from "@/components/SurveyFormEachLine";
import NewTemplateForm, { TEMPLATE_KIND_OPTIONS } from "@/components/NewTemplateForm";

function noopUpdateLines(lines) {
  return lines;
}

const DEFAULT_OPTIONS = [
  { value: "Include", label: "Include" },
  { value: "Exclude", label: "Exclude" },
  { value: "N/A", label: "N/A" },
];

function templatePreviewLines(template) {
  if (Array.isArray(template?.Lines) && template.Lines.length > 0) {
    return template.Lines;
  }
  return String(template?.information || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((field1, index) => ({
      field1,
      Documents: [],
      PhotoService: [],
      VariableInput: "",
      Options: DEFAULT_OPTIONS,
      SearchWords: "-",
      key: `preview-${index}`,
    }));
}


export default function SetupTab() {
  const router = useRouter();
  const [templates, setTemplates] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [drawer, setDrawer] = useState(null);
  const [activeTemplate, setActiveTemplate] = useState(null);
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [name, setName] = useState("");
  const [information, setInformation] = useState("");
  const [templateKind, setTemplateKind] = useState(TEMPLATE_KIND_OPTIONS[0].value);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch("/api/templates");
        const data = await response.json();
        if (cancelled) return;
        if (!response.ok) {
          setError(data.error || "Could not load templates.");
          return;
        }
        setTemplates(data.templates || []);
      } catch {
        if (!cancelled) setError("Network error. Try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function closeDrawer() {
    setDrawer(null);
    setActiveTemplate(null);
    setFormError("");
  }

  function openCreateDrawer() {
    setName("");
    setInformation("");
    setTemplateKind(TEMPLATE_KIND_OPTIONS[0].value);
    setFormError("");
    setActiveTemplate(null);
    setDrawer("create");
  }

  function openTemplateMenu(event, template) {
    setMenuAnchor(event.currentTarget);
    setActiveTemplate(template);
  }

  function closeTemplateMenu() {
    setMenuAnchor(null);
  }

  function openPreviewDrawer() {
    setDrawer("preview");
    closeTemplateMenu();
  }

  function openEditDrawer() {
    if (!activeTemplate) return;
    setName(activeTemplate.name || "");
    setInformation(activeTemplate.information || "");
    setTemplateKind(
      activeTemplate.templateKind || TEMPLATE_KIND_OPTIONS[0].value,
    );
    setFormError("");
    setDrawer("edit");
    closeTemplateMenu();
  }

  function openDeleteDialog() {
    setDeleteError("");
    setDeleteDialogOpen(true);
    closeTemplateMenu();
  }

  function closeDeleteDialog() {
    if (deleting) return;
    setDeleteDialogOpen(false);
    setDeleteError("");
  }

  async function confirmDeleteTemplate() {
    if (!activeTemplate?.id) return;
    setDeleteError("");
    setDeleting(true);
    try {
      const response = await fetch(`/api/templates/${encodeURIComponent(activeTemplate.id)}`, {
        method: "DELETE",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setDeleteError(data.error || "Could not delete this template.");
        return;
      }
      const deletedId = activeTemplate.id;
      setTemplates((current) => current.filter((item) => item.id !== deletedId));
      if (drawer !== null) closeDrawer();
      setDeleteDialogOpen(false);
      setActiveTemplate(null);
    } catch {
      setDeleteError("Network error. Try again.");
    } finally {
      setDeleting(false);
    }
  }

  async function onSave(template) {
    setFormError("");
    setSaving(true);
    const editingId = drawer === "edit" ? activeTemplate?.id : "";
    try {
      const response = await fetch(
        editingId
          ? `/api/templates/${encodeURIComponent(editingId)}`
          : "/api/templates",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(template),
        },
      );
      const data = await response.json();
      if (!response.ok) {
        setFormError(
          data.error ||
            (editingId ? "Could not update this template." : "Could not save this template."),
        );
        return;
      }
      setTemplates((current) => {
        const next = editingId
          ? current.map((item) => (item.id === data.template.id ? data.template : item))
          : [...current, data.template];
        return next.sort((a, b) => a.name.localeCompare(b.name));
      });
      setName("");
      setInformation("");
      setTemplateKind(TEMPLATE_KIND_OPTIONS[0].value);
      closeDrawer();
    } catch {
      setFormError("Network error. Try again.");
    } finally {
      setSaving(false);
    }
  }

  const previewLines =
    drawer === "preview" && activeTemplate ? templatePreviewLines(activeTemplate) : [];

  const drawerTitle =
    drawer === "preview"
      ? `Preview template`
      : drawer === "edit"
        ? "Edit template"
        : drawer === "create"
          ? "New template"
          : "";

  return (
    <Stack spacing={2}>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        <Button variant="contained" onClick={openCreateDrawer}>
          New template
        </Button>
        <Button
          variant="outlined"
          onClick={() => router.push("/dashboard/generate-template-ai")}
        >
          Generate Template with AI
        </Button>
      </Box>

      {error ? <Alert severity="error">{error}</Alert> : null}
      {loading ? <Typography sx={{ color: "#7B8494" }}>Loading templates…</Typography> : null}
      {!loading && !error && templates.length === 0 ? (
        <Typography sx={{ color: "#7B8494" }}>No job walk templates yet.</Typography>
      ) : null}

      <Stack spacing={1.5}>
        {templates.map((template) => (
          <Card key={template.id} elevation={0}>
            <CardHeader
              title={<Typography variant="subtitle1">{template.name}</Typography>}
              action={
                <IconButton
                  aria-label="Template options"
                  onClick={(event) => openTemplateMenu(event, template)}
                >
                  <MoreVertIcon />
                </IconButton>
              }
            />
          </Card>
        ))}
      </Stack>

      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={closeTemplateMenu}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <MenuItem onClick={openEditDrawer}>Edit</MenuItem>
        <MenuItem onClick={openPreviewDrawer}>Preview</MenuItem>
        <MenuItem onClick={openDeleteDialog} sx={{ color: "error.main" }}>
          Delete
        </MenuItem>
      </Menu>

      <Dialog open={deleteDialogOpen} onClose={closeDeleteDialog} fullWidth maxWidth="xs">
        <DialogTitle>Delete template?</DialogTitle>
        <DialogContent>
          {deleteError ? (
            <Alert severity="error" sx={{ mb: 1.5 }}>
              {deleteError}
            </Alert>
          ) : null}
          <DialogContentText>
            {activeTemplate?.name
              ? `“${activeTemplate.name}” will be removed permanently. This cannot be undone.`
              : "This template will be removed permanently. This cannot be undone."}
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={closeDeleteDialog} disabled={deleting}>
            Cancel
          </Button>
          <Button
            onClick={confirmDeleteTemplate}
            color="error"
            variant="contained"
            disabled={deleting}
          >
            {deleting ? "Deleting…" : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>

      <ActionDrawer
        open={drawer !== null}
        title={drawerTitle}
        onClose={closeDrawer}
        actions={
          drawer === "preview" ? null : (
            <Button
              type="submit"
              form="new-template-form"
              variant="contained"
              fullWidth
              disabled={saving}
            >
              {saving ? "Saving…" : "Save template"}
            </Button>
          )
        }
      >
        {drawer === "preview" && activeTemplate ? (
          <Stack spacing={1.5}>
            <Typography variant="subtitle1">{activeTemplate.name}</Typography>
            {previewLines.length === 0 ? (
              <Typography sx={{ color: "#7B8494" }}>This template has no steps.</Typography>
            ) : (
              previewLines.map((line, index) => (
                <SurveyFormEachLine
                  key={line.key || `${index}-${line.field1}`}
                  index={index}
                  FormLine={line}
                  FormLines={previewLines}
                  ShareBox={false}
                  NewFormLines={noopUpdateLines}
                  PickCheckBox={false}
                />
              ))
            )}
          </Stack>
        ) : drawer === "create" || drawer === "edit" ? (
          <NewTemplateForm
            formError={formError}
            name={name}
            setName={setName}
            templateKind={templateKind}
            setTemplateKind={setTemplateKind}
            information={information}
            setInformation={setInformation}
            onSave={onSave}
          />
        ) : null}
      </ActionDrawer>
    </Stack>
  );
}