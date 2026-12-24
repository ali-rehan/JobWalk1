"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import CloseIcon from "@mui/icons-material/Close";

export default function ActionDrawer({ open, title, onClose, children, actions }) {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"), { noSsr: true });
  const anchor = "right"; //isDesktop ? "right" : "bottom";

  return (
    <Drawer
      anchor={anchor}
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          sx: isDesktop
            ? {
                width: "min(480px, 100vw)",
                px: 2.5,
                pt: 2,
                pb: 3,
                height: "100%",
                overflowY: "auto",
              }
            : {
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
                maxWidth: 560,
                mx: "auto",
                px: 2.5,
                pt: 1.5,
                pb: 3,
                maxHeight: "88vh",
                overflowY: "auto",
              },
        },
      }}
    >
      {isDesktop ? null : (
        <Box sx={{ width: 48, height: 4, bgcolor: "divider", borderRadius: 2, mx: "auto", mb: 1.5 }} />
      )}
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
        <Typography variant="h6">{title}</Typography>
        <IconButton aria-label="Close" onClick={onClose} size="large">
          <CloseIcon />
        </IconButton>
      </Box>
      {children}
      {actions ? <Box sx={{ mt: 3 }}>{actions}</Box> : null}
      {!actions ? (
        <Button fullWidth variant="outlined" onClick={onClose} sx={{ mt: 3 }}>
          Close
        </Button>
      ) : null}
    </Drawer>
  );
}
