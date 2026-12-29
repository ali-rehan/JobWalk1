import { ONSITE } from "@/components/OnSiteShell";

export function formFieldSx(theme) {
  const isDark = theme.palette.mode === "dark";
  return {
    "& .MuiOutlinedInput-root": {
      bgcolor: isDark ? theme.palette.background.default : "#fff",
      borderRadius: "14px",
      color: theme.palette.text.primary,
      "& fieldset": { borderColor: theme.palette.divider },
    },
    "& .MuiInputLabel-root": { color: theme.palette.text.secondary },
    "& .MuiFormHelperText-root": { color: theme.palette.text.secondary },
  };
}

export function formCardSx(theme) {
  const isDark = theme.palette.mode === "dark";
  return {
    bgcolor: isDark ? theme.palette.background.default : "#fff",
    borderRadius: "20px",
    p: 2,
    boxShadow: isDark ? "none" : "0 8px 24px rgba(27,36,48,0.06)",
  };
}

export function outlineButtonSx(theme) {
  const isDark = theme.palette.mode === "dark";
  return {
    borderRadius: "14px",
    borderColor: isDark ? theme.palette.divider : ONSITE.NAVY,
    color: isDark ? theme.palette.text.primary : ONSITE.NAVY,
  };
}