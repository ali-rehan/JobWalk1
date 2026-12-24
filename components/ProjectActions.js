"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import ChecklistOutlinedIcon from "@mui/icons-material/ChecklistOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import NotesOutlinedIcon from "@mui/icons-material/NotesOutlined";
import PhotoCameraOutlinedIcon from "@mui/icons-material/PhotoCameraOutlined";
import WorkOutlineIcon from "@mui/icons-material/WorkOutline";
import ActionDrawer from "@/components/ActionDrawer";
import NameplateCapture from "@/components/NameplateCapture";

const ACTIONS = [
  { id: "details", label: "Project details", icon: <WorkOutlineIcon /> },
  { id: "scope", label: "Scope of work", icon: <AssignmentOutlinedIcon /> },
  { id: "punch", label: "Punch list", icon: <ChecklistOutlinedIcon /> },
  { id: "notes", label: "Add notes", icon: <NotesOutlinedIcon /> },
  { id: "nameplate", label: "Nameplate", icon: <PhotoCameraOutlinedIcon /> },
  { id: "checkout", label: "Check out", icon: <LogoutOutlinedIcon /> },
];

export default function ProjectActions({ projectId, content }) {
  const router = useRouter();
  const [open, setOpen] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function saveNote() {
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, note }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Could not save note.");
        return;
      }
      setNote("");
      setMessage("Note saved.");
      setOpen("");
    } catch {
      setError("Network error. Try again.");
    } finally {
      setSaving(false);
    }
  }

  async function checkOut() {
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Could not check out.");
        return;
      }
      setOpen("");
      setMessage("Checked out.");
      router.refresh();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      {error ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      ) : null}
      {message ? (
        <Alert severity="success" sx={{ mb: 2 }}>
          {message}
        </Alert>
      ) : null}
      <Stack direction="row" spacing={1.5} sx={{ overflowX: "auto", pb: 1 }}>
        {ACTIONS.map((action) => (
          <Button
            key={action.id}
            variant={action.id === "checkout" ? "contained" : "outlined"}
            color={action.id === "checkout" ? "secondary" : "primary"}
            onClick={() => setOpen(action.id)}
            startIcon={action.icon}
            sx={{ flex: "0 0 auto", px: 2.2, whiteSpace: "nowrap" }}
          >
            {action.label}
          </Button>
        ))}
      </Stack>

      <ActionDrawer
        open={open === "details"}
        title="Project details"
        onClose={() => setOpen("")}
      >
        <Stack spacing={1.2}>
          <Typography>{content.name}</Typography>
          <Typography color="text.secondary">{content.address}</Typography>
          <Typography>Site contact: {content.manager}</Typography>
          <Typography>Hours: {content.hours}</Typography>
        </Stack>
      </ActionDrawer>

      <ActionDrawer open={open === "scope"} title="Scope of work" onClose={() => setOpen("")}>
        <Stack spacing={1.2} component="ul" sx={{ pl: 2, m: 0 }}>
          {(content.scope || []).map((item) => (
            <Typography key={item} component="li">
              {item}
            </Typography>
          ))}
        </Stack>
      </ActionDrawer>

      <ActionDrawer open={open === "punch"} title="Punch list" onClose={() => setOpen("")}>
        <Stack>
          {(content.punchList || []).map((item) => (
            <FormControlLabel
              key={item.id}
              control={<Checkbox checked={Boolean(item.done)} readOnly />}
              label={item.text}
            />
          ))}
        </Stack>
      </ActionDrawer>

      <ActionDrawer
        open={open === "notes"}
        title="Add notes"
        onClose={() => setOpen("")}
        actions={
          <Button variant="contained" onClick={saveNote} disabled={saving}>
            {saving ? "Saving…" : "Save note"}
          </Button>
        }
      >
        <TextField
          label="Note"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          multiline
          minRows={4}
          fullWidth
        />
      </ActionDrawer>

      <ActionDrawer
        open={open === "nameplate"}
        title="Nameplate"
        onClose={() => setOpen("")}
      >
        <NameplateCapture projectId={projectId} active={open === "nameplate"} />
      </ActionDrawer>

      <ActionDrawer
        open={open === "checkout"}
        title="Check out"
        onClose={() => setOpen("")}
        actions={
          <Button variant="contained" color="secondary" onClick={checkOut} disabled={saving}>
            {saving ? "Checking out…" : "Confirm check out"}
          </Button>
        }
      >
        <Typography>
          This records the time you left {content.name}. You can check in again later from your
          project list.
        </Typography>
      </ActionDrawer>
    </>
  );
}
