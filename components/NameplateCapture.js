"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import PhotoCameraOutlinedIcon from "@mui/icons-material/PhotoCameraOutlined";
import PhotoMarkup from "@/components/PhotoMarkup";
import { resizeToJpeg } from "@/lib/nameplateImage";
import { recognizeNameplate, warmOcrAssets } from "@/lib/nameplateOcr";
import {
  enqueueNameplate,
  flushNameplateQueue,
  listPendingNameplates,
  uploadNameplate,
} from "@/lib/nameplateQueue";

function formatWhen(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function NameplateCapture({ projectId, active }) {
  const inputRef = useRef(null);
  const requestId = useRef(0);
  const markupResolveRef = useRef(null);
  const localUrls = useRef([]);
  const previewRef = useRef("");
  const [photo, setPhoto] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [text, setText] = useState("");
  const [reading, setReading] = useState(false);
  const [markupImage, setMarkupImage] = useState(null);
  const [saving, setSaving] = useState(false);
  const [hint, setHint] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState([]);
  const [saved, setSaved] = useState([]);

  const loadList = useCallback(async () => {
    const waiting = await listPendingNameplates(projectId);
    localUrls.current.forEach((url) => URL.revokeObjectURL(url));
    const local = waiting.map((item) => ({
      id: item.id,
      text: item.text,
      createdAt: item.createdAt,
      pending: true,
      imageUrl: URL.createObjectURL(item.blob),
    }));
    localUrls.current = local.map((item) => item.imageUrl);
    setPending(local);

    if (typeof navigator !== "undefined" && !navigator.onLine) return;
    const response = await fetch(
      `/api/nameplates?projectId=${encodeURIComponent(projectId)}`,
    );
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || "Could not load nameplates.");
    }
    setSaved(data.captures || []);
  }, [projectId]);

  function showPhoto(blob) {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = blob ? URL.createObjectURL(blob) : "";
    setPreviewUrl(previewRef.current);
    setPhoto(blob);
  }

  useEffect(() => {
    if (!active) return undefined;
    let cancelled = false;
    function refresh() {
      loadList().catch((loadError) => {
        if (!cancelled) setError(loadError.message || "Could not load nameplates.");
      });
    }
    window.addEventListener("nameplates-changed", refresh);
    const timer = window.setTimeout(refresh, 0);
    warmOcrAssets().catch(() => {});
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.removeEventListener("nameplates-changed", refresh);
    };
  }, [active, loadList]);

  useEffect(() => {
    return () => {
      localUrls.current.forEach((url) => URL.revokeObjectURL(url));
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    };
  }, []);

  function editPhoto(blob) {
    return new Promise((resolve) => {
      if (markupResolveRef.current) markupResolveRef.current(null);
      markupResolveRef.current = resolve;
      setMarkupImage(blob);
    });
  }

  function finishMarkup(blob) {
    const resolve = markupResolveRef.current;
    markupResolveRef.current = null;
    setMarkupImage(null);
    resolve?.(blob);
  }

  async function onPick(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const id = requestId.current + 1;
    requestId.current = id;
    setError("");
    setMessage("");
    setHint("");
    setText("");
    try {
      const jpeg = await resizeToJpeg(file);
      if (id !== requestId.current) return;
      const edited = await editPhoto(jpeg);
      if (!edited || id !== requestId.current) return;
      setReading(true);
      showPhoto(edited);
      const words = await recognizeNameplate(edited);
      if (id !== requestId.current) return;
      setText(words);
      if (!words) setHint("No words found. Type them in, then save.");
    } catch (readError) {
      if (id !== requestId.current) return;
      setError(readError.message || "Could not read the words in this photo.");
    } finally {
      if (id === requestId.current) setReading(false);
    }
  }

  async function save() {
    const trimmed = text.trim();
    if (!photo || !trimmed) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const online = typeof navigator === "undefined" || navigator.onLine;
      if (!online) {
        await enqueueNameplate({ projectId, text: trimmed, blob: photo });
        showPhoto(null);
        setText("");
        setHint("");
        setMessage("Saved on this phone. It will upload when you're back online.");
        await loadList();
        return;
      }
      const result = await uploadNameplate({ projectId, text: trimmed, blob: photo });
      if (result.network) {
        await enqueueNameplate({ projectId, text: trimmed, blob: photo });
        const flushed = await flushNameplateQueue();
        showPhoto(null);
        setText("");
        setHint("");
        setMessage(
          flushed.uploaded
            ? "Nameplate saved."
            : "Saved on this phone. It will upload when you're back online.",
        );
        await loadList();
        return;
      }
      if (!result.ok) {
        setError(result.error || "Could not save nameplate.");
        return;
      }
      showPhoto(null);
      setText("");
      setHint("");
      setMessage("Nameplate saved.");
      await loadList();
    } catch {
      setError("Could not save nameplate.");
    } finally {
      setSaving(false);
    }
  }

  const captures = [...pending, ...saved];

  return (
    <Stack spacing={2}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={onPick}
      />
      <PhotoMarkup
        image={markupImage}
        open={Boolean(markupImage)}
        onDone={(blob) => finishMarkup(blob)}
        onCancel={() => finishMarkup(null)}
      />
      <Button
        variant="outlined"
        startIcon={<PhotoCameraOutlinedIcon />}
        onClick={() => inputRef.current?.click()}
        disabled={reading || saving || Boolean(markupImage)}
      >
        {photo ? "Retake photo" : "Take photo"}
      </Button>
      {previewUrl ? (
        <Box
          component="img"
          src={previewUrl}
          alt="Nameplate photo"
          sx={{ width: "100%", maxHeight: 240, objectFit: "contain", borderRadius: 1 }}
        />
      ) : null}
      {reading ? <Typography color="text.secondary">Reading text…</Typography> : null}
      {hint ? <Typography color="text.secondary">{hint}</Typography> : null}
      <TextField
        label="Words on the nameplate"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setHint("");
        }}
        multiline
        minRows={3}
        fullWidth
        disabled={reading}
      />
      {error ? <Alert severity="error">{error}</Alert> : null}
      {message ? <Alert severity="success">{message}</Alert> : null}
      <Button
        variant="contained"
        onClick={save}
        disabled={saving || reading || !photo || !text.trim()}
      >
        {saving ? "Saving…" : "Save nameplate"}
      </Button>
      {captures.length ? (
        <Stack spacing={1.5}>
          <Typography variant="subtitle1">Saved on this project</Typography>
          {captures.map((item) => (
            <Stack key={item.id || item.sk1} direction="row" spacing={1.5} alignItems="flex-start">
              <Box
                component="img"
                src={item.imageUrl}
                alt=""
                sx={{ width: 72, height: 72, objectFit: "cover", borderRadius: 1, flex: "0 0 auto" }}
              />
              <Box>
                <Typography variant="body2" sx={{ whiteSpace: "pre-wrap" }}>
                  {item.text}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {item.pending ? "Waiting to upload" : formatWhen(item.createdAt)}
                </Typography>
              </Box>
            </Stack>
          ))}
        </Stack>
      ) : null}
    </Stack>
  );
}
