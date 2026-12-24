import { createTheme } from "@mui/material/styles";

export function buildTheme(mode) {
  const isDark = mode === "dark";
  return createTheme({
    palette: {
      mode,
      primary: { main: isDark ? "#7C9CFF" : "#2F5BFF" },
      secondary: { main: isDark ? "#9AD7C8" : "#1F7A66" },
      background: {
        default: isDark ? "#0F1218" : "#F4F6FB",
        paper: isDark ? "#171C26" : "#FFFFFF",
      },
    },
    shape: { borderRadius: 18 },
    typography: {
      fontFamily: '"Segoe UI", "Helvetica Neue", Arial, sans-serif',
      h4: { fontWeight: 700 },
      h5: { fontWeight: 700 },
      button: { textTransform: "none", fontWeight: 600 },
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            minHeight: 52,
            borderRadius: 16,
            fontSize: "1rem",
          },
        },
      },
      MuiTextField: {
        defaultProps: { fullWidth: true },
      },
      MuiCard: {
        styleOverrides: {
          root: { borderRadius: 24 },
        },
      },
    },
  });
}
