"use client";

import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import IconButton from "@mui/material/IconButton";
import { useColorMode } from "./ThemeRegistry";

export default function ColorModeToggle() {
  const { mode, ready, toggleColorMode } = useColorMode();
  return (
    <IconButton
      aria-label="Toggle light and dark mode"
      onClick={toggleColorMode}
      size="large"
      suppressHydrationWarning
    >
      {ready && mode === "dark" ? <LightModeOutlinedIcon /> : <DarkModeOutlinedIcon />}
    </IconButton>
  );
}
