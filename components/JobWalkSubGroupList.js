"use client";

import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import IosShareIcon from "@mui/icons-material/IosShare";
import ActionDrawer from "@/components/ActionDrawer";
import {
  groupDisplayName,
  surveyLabelsForGroup,
} from "@/lib/jobWalkSubGroupDisplay";
import { formCardSx, formFieldSx } from "@/lib/onSiteFormSx";

export default function JobWalkSubGroupList({
  groups,
  projectSurveys,
  projectNumber,
  sharingGroupId,
  onShare,
  onGenerateProposal,
  onGroupSaved,
  onError,
}) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const fieldSx = formFieldSx(theme);
  const groupCardSx = {
    ...formCardSx(theme),
    borderRadius: "16px",
    px: 2,
    py: 1.5,
    border: isDark ? 1 : 0,
    borderColor: "divider",
  };
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [menuGroup, setMenuGroup] = useState(null);
  const [editGroup, setEditGroup] = useState(null);
  const [editName, setEditName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState("");

  useEffect(() => {
    if (!editGroup) {
      setEditName("");
      setNameError("");
      return;
    }
    setEditName(groupDisplayName(editGroup, { projectSurveys }));
  }, [editGroup, projectSurveys]);

  function openGroupMenu(event, group) {
    event.stopPropagation();
    setMenuAnchor(event.currentTarget);
    setMenuGroup(group);
  }

  function closeGroupMenu() {
    setMenuAnchor(null);
    setMenuGroup(null);
  }

  function openEdit(group) {
    setEditGroup(group);
  }

  function closeEdit() {
    setEditGroup(null);
    setNameError("");
  }

  async function saveGroupName() {
    const subId = String(editGroup?.subProjectId || "").trim();
    const number = String(projectNumber || "").trim();
    const trimmed = editName.trim();
    if (!number || !subId) return;
    if (!trimmed) {
      setNameError("Enter a group name.");
      return;
    }
    const current = groupDisplayName(editGroup, { projectSurveys });
    if (trimmed === current) {
      closeEdit();
      return;
    }
    setSavingName(true);
    setNameError("");
    try {
      const response = await fetch(
        `/api/job-walk-projects/${encodeURIComponent(number)}/sub-groups/${encodeURIComponent(subId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: trimmed }),
        },
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || "Could not save the group name.");
      }
      closeEdit();
      await onGroupSaved?.();
    } catch (saveError) {
      const message = saveError.message || "Could not save the group name.";
      setNameError(message);
      onError?.(message);
    } finally {
      setSavingName(false);
    }
  }

  const list = Array.isArray(groups) ? groups : [];

  return (
    <>
      <Stack spacing={1} sx={{ mt: 1.5 }}>
        <Typography sx={{ fontWeight: 800, fontSize: "1rem", color: "text.primary", px: 0.25 }}>
          Groups
        </Typography>

        
        {list.length === 0 ? (
          <Typography sx={{ color: "text.secondary", fontSize: "0.9rem", px: 0.25 }}>
            Groups you create from selected surveys will appear here.
          </Typography>
        ) : ( 
          <>
          <Stack spacing={0.75} sx={{ px: 0.25, mb: 0.5 }}>
            <Typography
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 0.75,
                fontSize: "0.9rem",
                color: "text.secondary",
              }}
            >
              <EditOutlinedIcon fontSize="small" sx={{ color: "text.primary" }} />
              Edit Group Name
            </Typography>
            <Typography
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 0.75,
                fontSize: "0.9rem",
                color: "text.secondary",
              }}
            >
              <IosShareIcon fontSize="small" sx={{ color: "primary.main" }} />
              Share Group Link, or Generate Proposal with AI
            </Typography>
          </Stack>
          
          
         { list.map((group) => {
            const title = groupDisplayName(group, { projectSurveys });
            const labels = surveyLabelsForGroup(group, projectSurveys);
            const showId = !String(group.name || "").trim();
            return (
              <Box key={group.id || group.subProjectId} sx={groupCardSx}>
                <Stack direction="row" alignItems="flex-start" spacing={1}>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 700, color: "text.primary", fontSize: "0.95rem" }}>
                      {title}
                    </Typography>
                    {showId ? (
                      <Typography sx={{ color: "text.secondary", fontSize: "0.75rem", mt: 0.25 }}>
                        {group.subProjectId}
                      </Typography>
                    ) : null}
                    <Typography sx={{ color: "text.secondary", fontSize: "0.82rem", mt: 0.5 }}>
                      {group.surveyIds?.length || 0} survey
                      {(group.surveyIds?.length || 0) === 1 ? "" : "s"}
                    </Typography>
                    {labels ? (
                      <Typography sx={{ color: "text.primary", fontSize: "0.85rem", mt: 0.75 }}>
                        {labels}
                      </Typography>
                    ) : null}
                  </Box>
                  <Stack direction="row" spacing={0.25} sx={{ flexShrink: 0, mt: -0.25 }}>
                    <IconButton
                      type="button"
                      aria-label="Edit group name"
                      onClick={() => openEdit(group)}
                      sx={{ color: "text.primary" }}
                    >
                      <EditOutlinedIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                      type="button"
                      aria-label="Group share options"
                      aria-haspopup="menu"
                      aria-expanded={menuGroup?.subProjectId === group.subProjectId && Boolean(menuAnchor)}
                      onClick={(event) => openGroupMenu(event, group)}
                      sx={{ color: "primary.main" }}
                    >
                      <IosShareIcon fontSize="small" />
                    </IconButton>
                  </Stack>
                </Stack>
              </Box>
            );
          })}
        </>)}
      </Stack>

      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={closeGroupMenu}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <MenuItem
          disabled={sharingGroupId === menuGroup?.subProjectId}
          onClick={() => {
            const group = menuGroup;
            closeGroupMenu();
            if (group) onShare?.(group);
          }}
        >
          Share group as link
        </MenuItem>
        <MenuItem
          onClick={() => {
            const group = menuGroup;
            closeGroupMenu();
            if (group) onGenerateProposal?.(group);
          }}
        >
          Generate Proposal with AI
        </MenuItem>
      </Menu>

      <ActionDrawer
        open={Boolean(editGroup)}
        title="Group name"
        onClose={closeEdit}
        actions={
          <Button
            variant="contained"
            fullWidth
            disabled={
              savingName || !editName.trim() || editName.trim() === groupDisplayName(editGroup, { projectSurveys })
            }
            onClick={saveGroupName}
          >
            {savingName ? "Saving…" : "Save"}
          </Button>
        }
      >
        <Stack spacing={1.5}>
          <TextField
            label="Group name"
            value={editName}
            onChange={(event) => setEditName(event.target.value)}
            autoFocus
            fullWidth
            error={Boolean(nameError)}
            helperText={nameError || "Shown on this project and shared group links."}
            sx={fieldSx}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                saveGroupName();
              }
            }}
          />
        </Stack>
      </ActionDrawer>
    </>
  );
}