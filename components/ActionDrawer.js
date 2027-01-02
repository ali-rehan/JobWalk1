"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import CloseIcon from "@mui/icons-material/Close";

export default function ActionDrawer({
  open,
  title,
  onClose,
  children,
  actions,
  stacked = false,
  stackLevel: stackLevelProp,
}) {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"), { noSsr: true });
  const anchor = isDesktop ? "right" : "bottom";
  const stackLevel =
    typeof stackLevelProp === "number"
      ? stackLevelProp
      : stacked
        ? 1
        : 0;
  const stackedZ =
    stackLevel > 0 ? theme.zIndex.modal + stackLevel : undefined;

  const paperSx = isDesktop
    ? {
        width: "min(480px, 100vw)",
        maxWidth: "100vw",
        boxSizing: "border-box",
        px: 2.5,
        pt: 2,
        pb: 3,
        height: "100%",
        overflowY: "auto",
        overflowX: "hidden",
      }
    : {
        width: "100%",
        maxWidth: "100vw",
        boxSizing: "border-box",
        left: 0,
        right: 0,
        mx: "auto",
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        px: 2,
        pt: 1.5,
        pb: 3,
        maxHeight: "min(88vh, 100dvh)",
        overflowY: "auto",
        overflowX: "hidden",
      };

  return (
    <Drawer
      anchor={anchor}
      open={open}
      onClose={onClose}
      sx={stackLevel > 0 ? { zIndex: stackedZ } : undefined}
      ModalProps={
        stackLevel > 0
          ? { disableEnforceFocus: true, sx: { zIndex: stackedZ } }
          : undefined
      }
      slotProps={{
        paper: {
          sx: stackLevel > 0 ? { ...paperSx, zIndex: stackedZ } : paperSx,
        },
      }}
    >
      {isDesktop ? null : (
        <Box sx={{ width: 48, height: 4, bgcolor: "divider", borderRadius: 2, mx: "auto", mb: 1.5 }} />
      )}
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2, minWidth: 0 }}>
        <Typography variant="h6" sx={{ minWidth: 0, pr: 1, overflow: "hidden", textOverflow: "ellipsis" }}>
          {title}
        </Typography>
        <IconButton aria-label="Close" onClick={onClose} size="large" sx={{ flexShrink: 0 }}>
          <CloseIcon />
        </IconButton>
      </Box>
      <Box sx={{ minWidth: 0, width: "100%", maxWidth: "100%" }}>{children}</Box>
      {actions ? <Box sx={{ mt: 3 }}>{actions}</Box> : null}
      {!actions ? (
        <Button fullWidth variant="outlined" onClick={onClose} sx={{ mt: 3 }}>
          Close
        </Button>
      ) : null}
    </Drawer>
  );
}
