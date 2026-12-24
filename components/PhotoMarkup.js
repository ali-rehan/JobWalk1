"use client";

import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { JPEG_QUALITY } from "@/lib/nameplateImage";

function toolButtonSx(selected) {
  return {
    color: selected ? undefined : "common.white",
    borderColor: "common.white",
    whiteSpace: "nowrap",
    flexShrink: 0,
  };
}

const COLORS = [
  { id: "white", value: "#ffffff" },
  { id: "yellow", value: "#ffe14a" },
  { id: "red", value: "#ff3b30" },
];

function canvasPoint(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

function drawMark(context, mark, strokeWidth, fontSize) {
  if (mark.type === "stroke") {
    const points = mark.points || [];
    if (points.length === 0) return;
    context.strokeStyle = mark.color;
    context.lineWidth = strokeWidth;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    context.moveTo(points[0].x, points[0].y);
    if (points.length === 1) {
      context.lineTo(points[0].x + 0.01, points[0].y);
    } else {
      for (const point of points.slice(1)) context.lineTo(point.x, point.y);
    }
    context.stroke();
    return;
  }
  if (!mark.text) return;
  context.font = `700 ${fontSize}px sans-serif`;
  context.lineWidth = Math.max(1, fontSize / 10);
  context.lineJoin = "round";
  context.strokeStyle = "rgba(0,0,0,0.9)";
  context.fillStyle = mark.color;
  context.textBaseline = "top";
  context.strokeText(mark.text, mark.x, mark.y);
  context.fillText(mark.text, mark.x, mark.y);
}

export default function PhotoMarkup({ image, open, onDone, onCancel }) {
  const canvasRef = useRef(null);
  const imageRef = useRef(null);
  const marksRef = useRef([]);
  const drawingRef = useRef(null);
  const textInputRef = useRef(null);
  const strokeWidthRef = useRef(9);
  const fontSizeRef = useRef(48);
  const colorRef = useRef(COLORS[1].value);
  const modeRef = useRef("draw");
  const [mode, setMode] = useState("draw");
  const [color, setColor] = useState(COLORS[1].value);
  const [markCount, setMarkCount] = useState(0);
  const [draft, setDraft] = useState("");
  const [anchor, setAnchor] = useState(null);
  const [exporting, setExporting] = useState(false);

  colorRef.current = color;
  modeRef.current = mode;

  function fitCanvas() {
    const canvas = canvasRef.current;
    const box = canvas?.parentElement;
    if (!canvas || !box || !canvas.width || !canvas.height) return;
    const scale = Math.min(
      box.clientWidth / canvas.width,
      box.clientHeight / canvas.height,
    );
    canvas.style.width = `${Math.max(1, canvas.width * scale)}px`;
    canvas.style.height = `${Math.max(1, canvas.height * scale)}px`;
  }

  function redraw(extra) {
    const canvas = canvasRef.current;
    const photo = imageRef.current;
    if (!canvas || !photo) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(photo, 0, 0, canvas.width, canvas.height);
    for (const mark of marksRef.current) {
      drawMark(context, mark, strokeWidthRef.current, fontSizeRef.current);
    }
    if (extra)
      drawMark(context, extra, strokeWidthRef.current, fontSizeRef.current);
  }

  const redrawRef = useRef(redraw);
  redrawRef.current = redraw;

  useEffect(() => {
    if (!open || !image) return undefined;
    let cancelled = false;
    const url = URL.createObjectURL(image);
    const photo = new Image();
    photo.onload = () => {
      if (cancelled) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = photo.naturalWidth;
      canvas.height = photo.naturalHeight;
      imageRef.current = photo;
      marksRef.current = [];
      drawingRef.current = null;
      strokeWidthRef.current = Math.max(9, photo.naturalWidth / 72);
      fontSizeRef.current = Math.max(40, photo.naturalWidth / 14);
      setMarkCount(0);
      setDraft("");
      setAnchor(null);
      setMode("draw");
      setColor(COLORS[1].value);
      fitCanvas();
      redrawRef.current();
    };
    photo.src = url;
    return () => {
      cancelled = true;
      URL.revokeObjectURL(url);
      imageRef.current = null;
    };
  }, [open, image]);

  useEffect(() => {
    if (!open) return undefined;
    const box = canvasRef.current?.parentElement;
    if (!box) return undefined;
    const observer = new ResizeObserver(() => fitCanvas());
    observer.observe(box);
    return () => observer.disconnect();
  }, [open, image]);

  useEffect(() => {
    if (!open || !imageRef.current) return;
    const text = draft.trim();
    redrawRef.current(
      mode === "text" && anchor && text
        ? { type: "text", color, x: anchor.x, y: anchor.y, text }
        : drawingRef.current,
    );
  }, [open, mode, anchor, draft, color]);

  function commitCount() {
    setMarkCount(marksRef.current.length);
    redraw();
  }

  function onPointerDown(event) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const point = canvasPoint(event, canvas);
    if (modeRef.current === "text") {
      setAnchor(point);
      textInputRef.current?.focus();
      return;
    }
    canvas.setPointerCapture(event.pointerId);
    drawingRef.current = {
      type: "stroke",
      color: colorRef.current,
      points: [point],
    };
    redraw(drawingRef.current);
  }

  function onPointerMove(event) {
    const stroke = drawingRef.current;
    const canvas = canvasRef.current;
    if (!stroke || !canvas) return;
    stroke.points.push(canvasPoint(event, canvas));
    redraw(stroke);
  }

  function onPointerUp() {
    const stroke = drawingRef.current;
    drawingRef.current = null;
    if (!stroke || stroke.points.length === 0) return;
    marksRef.current = [...marksRef.current, stroke];
    commitCount();
  }

  function placeText() {
    const text = draft.trim();
    if (!text || !anchor) return;
    marksRef.current = [
      ...marksRef.current,
      { type: "text", color, x: anchor.x, y: anchor.y, text },
    ];
    setDraft("");
    setAnchor(null);
    commitCount();
  }

  function undo() {
    marksRef.current = marksRef.current.slice(0, -1);
    commitCount();
  }

  function done() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setExporting(true);
    redraw();
    canvas.toBlob(
      (blob) => {
        setExporting(false);
        if (blob) onDone(blob);
        else onCancel();
      },
      "image/jpeg",
      JPEG_QUALITY,
    );
  }

  return (
    <Dialog
      fullScreen
      open={open}
      onClose={onCancel}
    >
      <Stack sx={{ height: "100%", bgcolor: "#111" }}>
        <Typography
          color="common.white"
          sx={{ px: 2, pt: "calc(12px + env(safe-area-inset-top, 0px))" }}
        >
          {mode === "draw"
            ? "Draw on the photo."
            : "Tap the photo, type, then place the letters."}
        </Typography>
        <Box
          sx={{
            flex: 1,
            minHeight: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            p: 1,
          }}
        >
          <canvas
            ref={canvasRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            style={{ touchAction: "none", cursor: "crosshair" }}
          />
        </Box>
        {mode === "text" ? (
          <Stack
            direction="row"
            spacing={1}
            sx={{ px: 2, pb: 1 }}
          >
            <TextField
              inputRef={textInputRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  placeText();
                }
              }}
              placeholder={anchor ? "Letters" : "Tap the photo first"}
              size="small"
              fullWidth
              sx={{ bgcolor: "background.paper", borderRadius: 1 }}
            />
            <Button
              variant="contained"
              onClick={placeText}
              disabled={!anchor || !draft.trim()}
            >
              Place
            </Button>
          </Stack>
        ) : null}
        <Stack
          direction="row"
          spacing={1}
          useFlexGap
          sx={{
            flexWrap: "wrap",
            alignItems: "center",
            px: 2,
            pt: 1,
            pb: "calc(12px + env(safe-area-inset-bottom, 0px))",
          }}
        >
          <Button
            variant={mode === "draw" ? "contained" : "outlined"}
            onClick={() => setMode("draw")}
            sx={toolButtonSx(mode === "draw")}
          >
            Draw
          </Button>
          <Button
            variant={mode === "text" ? "contained" : "outlined"}
            onClick={() => setMode("text")}
            sx={toolButtonSx(mode === "text")}
          >
            Type
          </Button>
          {COLORS.map((item) => (
            <Box
              key={item.id}
              component="button"
              type="button"
              aria-label={`${item.id} ink`}
              onClick={() => setColor(item.value)}
              sx={{
                width: 32,
                height: 32,
                borderRadius: "50%",
                bgcolor: item.value,
                border: "3px solid",
                borderColor:
                  color === item.value ? "primary.main" : "common.white",
                p: 0,
                cursor: "pointer",
              }}
            />
          ))}
          <Button
            variant="outlined"
            onClick={undo}
            disabled={markCount === 0}
            sx={toolButtonSx(false)}
          >
            Undo
          </Button>
          <Box sx={{ flex: 1 }} />
          <Button
            variant="text"
            onClick={onCancel}
            sx={{ color: "common.white", whiteSpace: "nowrap", flexShrink: 0 }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={done}
            disabled={exporting}
            sx={{ whiteSpace: "nowrap", flexShrink: 0 }}
          >
            {exporting ? "Saving…" : "Done"}
          </Button>
        </Stack>
      </Stack>
    </Dialog>
  );
}
