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

const emptyForm = { name: "", email: "", position: "", mobile: "" };

export default function PersonnelTab() {
  const [people, setPeople] = useState([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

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

  function update(field) {
    return (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  }

  async function onSave(event) {
    event.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      const response = await fetch("/api/personnel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) {
        setFormError(data.error || "Could not add this person.");
        return;
      }
      setPeople((current) =>
        [...current, data.person].sort((a, b) => a.name.localeCompare(b.name)),
      );
      setForm(emptyForm);
      setOpen(false);
    } catch {
      setFormError("Network error. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Stack spacing={2}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
        <TextField
          label="Search name or email"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <Button
          variant="contained"
          onClick={() => {
            setFormError("");
            setOpen(true);
          }}
          sx={{ flexShrink: 0, alignSelf: { sm: "flex-start" } }}
        >
          Add person
        </Button>
      </Stack>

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
          <Card key={person.id} elevation={0}>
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
        open={open}
        title="Add person"
        onClose={() => setOpen(false)}
        actions={
          <Button type="submit" form="add-person-form" variant="contained" fullWidth disabled={saving}>
            {saving ? "Saving…" : "Save person"}
          </Button>
        }
      >
        <form id="add-person-form" onSubmit={onSave}>
          <Stack spacing={2}>
            {formError ? <Alert severity="error">{formError}</Alert> : null}
            <TextField label="Name" value={form.name} onChange={update("name")} required />
            <TextField label="Email" type="email" value={form.email} onChange={update("email")} required />
            <TextField label="Position" value={form.position} onChange={update("position")} required />
            <TextField label="Mobile number" type="tel" value={form.mobile} onChange={update("mobile")} required />
          </Stack>
        </form>
      </ActionDrawer>
    </Stack>
  );
}
