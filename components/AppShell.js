"use client";

import Image from "next/image";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ColorModeToggle from "./ColorModeToggle";
import JobWalkSiteFooter from "./JobWalkSiteFooter";

export default function AppShell({ title, action, children, wide = false }) {
  return (
    <Box
      sx={{
        minHeight: "100vh",
        maxWidth: wide ? 1040 : 560,
        mx: "auto",
        pt: "calc(24px + env(safe-area-inset-top, 0px))",
        pb: "calc(24px + env(safe-area-inset-bottom, 0px))",
        pl: "calc(16px + env(safe-area-inset-left, 0px))",
        pr: "calc(16px + env(safe-area-inset-right, 0px))",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ mb: 3 }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box
            sx={{
              width: 52,
              height: 52,
              borderRadius: "14px",
              overflow: "hidden",
              flexShrink: 0,
              boxShadow: "0 6px 18px rgba(0,0,0,0.12)",
            }}
          >
            <Image
              src="/logo.png"
              alt="Job Walk"
              width={52}
              height={52}
              priority
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </Box>
          <Box>
            <Typography variant="overline" color="primary" sx={{ letterSpacing: 1.4, lineHeight: 1.2 }}>
              Job Walk
            </Typography>
            <Typography variant="h5" sx={{ lineHeight: 1.15 }}>
              {title}
            </Typography>
          </Box>
        </Stack>
        <Stack
          direction="row"
          spacing={0.5}
          alignItems="center"
        >
          {action}
          <ColorModeToggle />
        </Stack>
      </Stack>
      <Box sx={{ flex: 1 }}>{children}</Box>
      <JobWalkSiteFooter sx={{ pb: 0 }} />
    </Box>
  );
}
