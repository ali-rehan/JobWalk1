"use client";

import { useState } from "react";
import MoreHorizIcon from "@mui/icons-material/MoreHoriz";
import Box from "@mui/material/Box";
import Checkbox from "@mui/material/Checkbox";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import { ONSITE } from "@/components/OnSiteShell";
import MoreVertIcon from '@mui/icons-material/MoreVert';

const BADGE = {
  Open: { bg: "#E8F1FF", color: ONSITE.BLUE },
  "In progress": { bg: "#E8F1FF", color: ONSITE.BLUE },
  Saved: { bg: "#E7F7EE", color: "#1F9D55" },
  Survey: { bg: "#F3E8FF", color: "#7C3AED" },
};

export default function SurveyVisitCard({
  title,
  subtitle,
  badge = "Survey",
  leading,
  selectable = false,
  selected = false,
  onSelectedChange,
  onClick,
  onEdit,
  onShare,
}) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const colors = BADGE[badge] || BADGE.Survey;
  const [menuAnchor, setMenuAnchor] = useState(null);
  const editSurvey = onEdit || onClick;

  function openMenu(event) {
    event.stopPropagation();
    setMenuAnchor(event.currentTarget);
  }

  function closeMenu() {
    setMenuAnchor(null);
  }

  function choose(action) {
    closeMenu();
    action?.();
  }

  return (
    <Box
      onClick={editSurvey}
      sx={{
        width: "100%",
        bgcolor: isDark ? theme.palette.background.default : "#fff",
        borderRadius: "18px",
        px: 1.75,
        py: 1.4,
        display: "flex",
        alignItems: "center",
        gap: 1.25,
        textAlign: "left",
        cursor: "pointer",
        boxShadow: isDark ? "none" : "0 8px 24px rgba(27,36,48,0.06)",
        border: isDark ? 1 : 0,
        borderColor: "divider",
      }}
    >
      {selectable ? (
        <Checkbox
          checked={selected}
          onClick={(event) => event.stopPropagation()}
          onChange={(event) => onSelectedChange?.(event.target.checked)}
          sx={{ flexShrink: 0, ml: -0.5 }}
          inputProps={{ "aria-label": `Select ${title}` }}
        />
      ) : leading ? (
        <Box sx={{ width: 52, flexShrink: 0 }}>
          <Typography
            sx={{
              fontWeight: 700,
              fontSize: "0.82rem",
              color: "text.primary",
              lineHeight: 1.15,
            }}
          >
            {leading}
          </Typography>
        </Box>
      ) : null}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontWeight: 700, color: "text.primary" }} noWrap>
          {title}
        </Typography>
        <Typography sx={{ color: "text.secondary", fontSize: "0.8rem" }} noWrap>
          {subtitle}
        </Typography>
      </Box>
      <Box
        sx={{
          px: 1,
          py: 0.35,
          borderRadius: 999,
          bgcolor: colors.bg,
          color: colors.color,
          fontSize: "0.72rem",
          fontWeight: 700,
          flexShrink: 0,
        }}
      >
        {badge}
      </Box>
      <IconButton
        aria-label={`More options for ${title}`}
        onClick={openMenu}
        size="small"
        sx={{ color: "text.secondary", mr: -0.75 }}
      >
        <MoreVertIcon sx={{ fontSize: 22 }} />
      </IconButton>
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={closeMenu}
        onClick={(event) => event.stopPropagation()}
      >
        <MenuItem onClick={() => choose(editSurvey)}>Edit</MenuItem>
        <MenuItem onClick={() => choose(onShare)}>Share</MenuItem>
      </Menu>
    </Box>
  );
}
