"use client";

import { useEffect, useMemo, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import ActionDrawer from "@/components/ActionDrawer";
import ClipboardCopy from "@/components/ClipboardCopy";
import { buildPersonnelInvitePath } from "@/lib/personnelInvitePath";


export default function PersonnelTab({ companyId = "", companyName = "" }) {
  const [people, setPeople] = useState([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [inviteKind, setInviteKind] = useState("");
  const [inviteUrl, setInviteUrl] = useState("");

  const inviterId = String(companyId || "").trim();
  const inviterName = String(companyName || "").trim();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch("/api/personnel");
        const data = await response.json();
        if (cancelled) return;
        if (!response.ok) {
          setError(data.error || "Could not load personnel.");
          return;
        }
        setPeople(data.personnel || []);
      } catch {
        if (!cancelled) setError("Network error. Try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const visible = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length === 0) return people;
    return people.filter((person) => {
      const name = person.name.toLowerCase();
      const email = person.email.toLowerCase();
      return words.every((word) => name.includes(word) || email.includes(word));
    });
  }, [people, query]);

  function openInvite(position) {
    if (!inviterId) {
      setError("Company information is missing. Sign in again or open Setup.");
      return;
    }
    if (typeof window === "undefined") return;
    const url = buildPersonnelInvitePath({
      companyId: inviterId,
      companyName: inviterName,
      position,
      origin: window.location.origin,
    });
    setInviteUrl(url);
    setInviteKind(position);
  }

  const inviteDrawerTitle =
    inviteKind === "Admin"
      ? "Invite Admin"
      : inviteKind === "Field"
        ? "Invite Field"
        : "Invite link";

  return (
    <Stack spacing={2}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} flexWrap="wrap">
        <TextField
          label="Search name or email"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          sx={{ flex: 1, minWidth: 200 }}
        />
        <Button
          variant="contained"
          onClick={() => openInvite("Admin")}
          sx={{ flexShrink: 0, alignSelf: { sm: "flex-start" } }}
        >
          Invite Admin
        </Button>
        <Button
          variant="contained"
          onClick={() => openInvite("Field")}
          sx={{ flexShrink: 0, alignSelf: { sm: "flex-start" } }}
        >
          Invite Field
        </Button>
      </Stack>

      {!inviterId ? (
        <Alert severity="warning">
          Company ID is not available. Invite links cannot be created until your account is linked
          to a company.
        </Alert>
      ) : null}
      {error ? <Alert severity="error">{error}</Alert> : null}
      {loading ? <Typography sx={{ color: "#7B8494" }}>Loading personnel…</Typography> : null}
      {!loading && !error && people.length === 0 ? (
        <Typography sx={{ color: "#7B8494" }}>No personnel yet.</Typography>
      ) : null}
      {!loading && !error && people.length > 0 && visible.length === 0 ? (
        <Typography sx={{ color: "#7B8494" }}>No personnel match this search.</Typography>
      ) : null}

      <Box
        sx={{
          display: "grid",
          gap: 1.5,
          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
        }}
      >
        {visible.map((person) => (
          <Card key={`${person.email}-${person.id}`} elevation={0}>
            <CardContent>
              <Typography variant="subtitle1">{person.name || "Unnamed"}</Typography>
              <Typography color="text.secondary" variant="body2">
                {person.position || "No position"}
              </Typography>
              <Typography variant="body2" sx={{ mt: 1 }}>
                {person.email}
              </Typography>
              <Typography variant="body2">{person.mobile}</Typography>
            </CardContent>
          </Card>
        ))}
      </Box>

      <ActionDrawer
        open={Boolean(inviteKind)}
        title={inviteDrawerTitle}
        onClose={() => {
          setInviteKind("");
          setInviteUrl("");
        }}
      >
        <ClipboardCopy
          copyText={inviteUrl}
          newtitle={inviterName || inviteDrawerTitle}
        />
      </ActionDrawer>
    </Stack>
  );
}