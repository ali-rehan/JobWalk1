"use client";

import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import FormHelperText from "@mui/material/FormHelperText";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import { importGoogleMapsLibrary, loadGoogleMapsJavaScript } from "@/lib/googleMapsBrowser";
import { useResolvedGoogleMapsApiKey } from "@/lib/useGoogleMapsApiKey";

async function addressFromPlacePrediction(placePrediction) {
  const place = placePrediction.toPlace();
  await place.fetchFields({ fields: ["formattedAddress", "displayName"] });
  return String(place.formattedAddress || place.displayName || "").trim();
}

export default function GoogleAddressTextField({
  value,
  onValueChange,
  multiline = true,
  minRows = 2,
  label = "Address",
  helperText,
  fullWidth = true,
  sx,
  ...textFieldProps
}) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const { apiKey, resolved: keyResolved } = useResolvedGoogleMapsApiKey();
  const hostRef = useRef(null);
  const widgetRef = useRef(null);
  const onValueChangeRef = useRef(onValueChange);
  const [mapsReady, setMapsReady] = useState(false);

  useEffect(() => {
    onValueChangeRef.current = onValueChange;
  }, [onValueChange]);

  useEffect(() => {
    if (!apiKey) return undefined;
    let cancelled = false;
    loadGoogleMapsJavaScript(apiKey)
      .then(() => importGoogleMapsLibrary(apiKey, "places"))
      .then(() => {
        if (!cancelled) setMapsReady(true);
      })
      .catch(() => {
        if (!cancelled) setMapsReady(false);
      });
    return () => {
      cancelled = true;
    };
  }, [apiKey]);

  useEffect(() => {
    if (!apiKey || !mapsReady || !hostRef.current) return undefined;

    let cancelled = false;
    let selectHandler;

    (async () => {
      const { PlaceAutocompleteElement } = await importGoogleMapsLibrary(apiKey, "places");
      if (cancelled || !hostRef.current) return;

      const widget = new PlaceAutocompleteElement({
        includedPrimaryTypes: ["street_address", "premise", "subpremise", "route"],
      });
      widget.style.width = "100%";
      widget.classList.add("jobwalk-place-autocomplete");

      selectHandler = async (event) => {
        try {
          const prediction = event.placePrediction;
          if (!prediction) return;
          const next = await addressFromPlacePrediction(prediction);
          if (next && typeof onValueChangeRef.current === "function") {
            onValueChangeRef.current(next);
          }
        } catch {
          /* ignore place fetch errors */
        }
      };

      widget.addEventListener("gmp-select", selectHandler);
      hostRef.current.replaceChildren(widget);
      widgetRef.current = widget;
    })();

    return () => {
      cancelled = true;
      if (widgetRef.current && selectHandler) {
        widgetRef.current.removeEventListener("gmp-select", selectHandler);
      }
      widgetRef.current = null;
      hostRef.current?.replaceChildren();
    };
  }, [apiKey, mapsReady]);

  const resolvedHelper =
    helperText ||
    textFieldProps.helperText ||
    (keyResolved && !apiKey
      ? "Add GOOGLE_MAPS_API_KAY or GOOGLE_MAPS_API_KEY to .env.local and restart the dev server."
      : undefined);

  const usePlaceWidget = Boolean(apiKey && mapsReady);

  if (!usePlaceWidget) {
    return (
      <TextField
        {...textFieldProps}
        label={label}
        value={value}
        onChange={(event) => onValueChange?.(event.target.value)}
        multiline={multiline}
        minRows={minRows}
        fullWidth={fullWidth}
        helperText={resolvedHelper}
        sx={sx}
      />
    );
  }

  return (
    <Box sx={{ width: fullWidth ? "100%" : undefined, ...sx }}>
      <Typography
        component="label"
        variant="body2"
        sx={{
          display: "block",
          color: "text.secondary",
          fontSize: "0.75rem",
          mb: 0.5,
          ml: 1.75,
        }}
      >
        {label}
      </Typography>
      <Box
        ref={hostRef}
        className="jobwalk-place-autocomplete-host"
        sx={{
          width: "100%",
          minHeight: 56,
          display: "flex",
          alignItems: "center",
          border: 1,
          borderColor: "divider",
          borderRadius: "14px",
          bgcolor: isDark ? theme.palette.background.default : "#fff",
          colorScheme: isDark ? "dark" : "light",
          px: 0.5,
          "&:focus-within": {
            borderColor: "primary.main",
            boxShadow: (t) => `0 0 0 1px ${t.palette.primary.main}`,
          },
        }}
      />
      {resolvedHelper ? (
        <FormHelperText sx={{ ml: 1.75, mt: 0.5 }}>{resolvedHelper}</FormHelperText>
      ) : null}
    </Box>
  );
}