"use client";

import { useEffect, useRef, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import MyLocationIcon from "@mui/icons-material/MyLocation";
import { importGoogleMapsLibrary, loadGoogleMapsJavaScript } from "@/lib/googleMapsBrowser";
import { useResolvedGoogleMapsApiKey } from "@/lib/useGoogleMapsApiKey";

export default function MobileMarkLocationPanel() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"), { noSsr: true });
  const { apiKey, resolved } = useResolvedGoogleMapsApiKey();
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);

  const [locating, setLocating] = useState(false);
  const [mapsReady, setMapsReady] = useState(false);
  const [coords, setCoords] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!apiKey) return undefined;
    let cancelled = false;
    loadGoogleMapsJavaScript(apiKey)
      .then(() => importGoogleMapsLibrary(apiKey, "maps"))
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
    if (!coords || !mapsReady || !mapContainerRef.current || !window.google?.maps) {
      return undefined;
    }

    const center = { lat: coords.lat, lng: coords.lng };
    if (!mapInstanceRef.current) {
      mapInstanceRef.current = new window.google.maps.Map(mapContainerRef.current, {
        center,
        zoom: 17,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
      });
    } else {
      mapInstanceRef.current.setCenter(center);
      mapInstanceRef.current.setZoom(17);
    }

    if (!markerRef.current) {
      markerRef.current = new window.google.maps.Marker({
        map: mapInstanceRef.current,
        position: center,
      });
    } else {
      markerRef.current.setPosition(center);
      markerRef.current.setMap(mapInstanceRef.current);
    }

    return undefined;
  }, [coords, mapsReady]);

  if (!isMobile) {
    return null;
  }

  function markLocation() {
    setMessage("");
    if (!resolved) return;
    if (!apiKey) {
      setMessage("Add GOOGLE_MAPS_API_KEY to .env.local to use maps.");
      return;
    }
    if (!navigator.geolocation) {
      setMessage("This device does not support GPS location.");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
        setLocating(false);
        setMessage("");
      },
      (geoError) => {
        setLocating(false);
        if (geoError.code === geoError.PERMISSION_DENIED) {
          setMessage("Location permission was denied. Allow location access and try again.");
        } else {
          setMessage("Could not read GPS coordinates. Try again outdoors with location enabled.");
        }
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    );
  }

  return (
    <Box sx={{ width: "100%" }}>
      <Button
        type="button"
        variant="outlined"
        fullWidth
        startIcon={locating ? <CircularProgress size={18} color="inherit" /> : <MyLocationIcon />}
        onClick={markLocation}
        disabled={locating}
        sx={{ borderRadius: "14px", textTransform: "none", fontWeight: 600 }}
      >
        {locating ? "Getting location…" : "Mark Location"}
      </Button>

      {message ? (
        <Alert severity="warning" sx={{ mt: 1.25 }}>
          {message}
        </Alert>
      ) : null}

      {coords ? (
        <Box sx={{ mt: 1.5 }}>
          <Typography sx={{ fontSize: "0.85rem", color: "#7B8494", mb: 1 }}>
            {coords.lat.toFixed(6)}, {coords.lng.toFixed(6)}
            {Number.isFinite(coords.accuracy)
              ? ` · ±${Math.round(coords.accuracy)} m`
              : ""}
          </Typography>
          <Box
            ref={mapContainerRef}
            sx={{
              width: "100%",
              height: 220,
              borderRadius: "16px",
              overflow: "hidden",
              bgcolor: "#E8ECF0",
            }}
          />
        </Box>
      ) : null}
    </Box>
  );
}