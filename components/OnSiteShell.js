"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import JobWalkSiteFooter from "@/components/JobWalkSiteFooter";

export const ONSITE = {
  NAVY: "#1B2430",
  PAGE: "#F3F5F8",
  ORANGE: "#F08A24",
  BLUE: "#2F6FED",
  MUTED: "#8B93A1",
};

export default function OnSiteShell({ backLabel = "Jobs", onBack, title, action, children }) {
  return (
    <Box sx={{ minHeight: "100vh", width: "100%", bgcolor: ONSITE.NAVY }}>
      <Box
        sx={{
          width: "100%",
          maxWidth: 750,
          mx: "auto",
          minHeight: "100vh",
          bgcolor: ONSITE.NAVY,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          sx={{
            px: 1.5,
            pt: "calc(10px + env(safe-area-inset-top, 0px))",
            pb: 1.5,
            color: "#fff",
          }}
        >
          <Button onClick={onBack} sx={{ color: "#fff", minHeight: 40, px: 1, fontWeight: 500 }}>
            ‹ {backLabel}
          </Button>
          <Typography sx={{ fontWeight: 700, fontSize: "1.05rem" }}>{title}</Typography>
          <Box sx={{ minWidth: 64, display: "flex", justifyContent: "flex-end" }}>{action}</Box>
        </Stack>
        <Box
          sx={{
            flex: 1,
            bgcolor: ONSITE.PAGE,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            px: 2,
            pt: 2.25,
            pb: "calc(20px + env(safe-area-inset-bottom, 0px))",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <Box sx={{ flex: 1 }}>{children}</Box>
          <JobWalkSiteFooter />
        </Box>
      </Box>
    </Box>
  );
}
