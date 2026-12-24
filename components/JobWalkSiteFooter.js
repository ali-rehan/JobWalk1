"use client";

import Image from "next/image";
import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
const SITE_URL = "https://app.jobwalkapp.com/";
const NAVY = "#1B2430";
const BLUE = "#2F6FED";
const MUTED = "#8B93A1";

export default function JobWalkSiteFooter({ sx }) {
  return (
    <Box
      component="footer"
      sx={{
        pt: 3,
        mt: "auto",
        ...sx,
      }}
    >
      <Link
        href={SITE_URL}
        target="_blank"
        rel="noopener noreferrer"
        underline="none"
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 1.25,
          color: NAVY,
          "&:hover": { color: BLUE },
        }}
      >
        <Box
          sx={{
            width: 40,
            height: 40,
            borderRadius: "10px",
            overflow: "hidden",
            flexShrink: 0,
            boxShadow: "0 4px 12px rgba(27,36,48,0.1)",
          }}
        >
          <Image
            src="/icons/apple-touch-icon.png"
            alt=""
            width={40}
            height={40}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        </Box>
        <Box>
          <Typography sx={{ fontWeight: 800, fontSize: "0.95rem", lineHeight: 1.2 }}>
            Job Walk App
          </Typography>
          <Typography
            sx={{
              fontSize: "0.72rem",
              fontWeight: 500,
              color: MUTED,
              lineHeight: 1.3,
              mt: 0.25,
            }}
          >
            Get your Free Account
          </Typography>
        </Box>
      </Link>
    </Box>
  );
}