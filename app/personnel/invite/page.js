"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import OnSiteShell, { ONSITE } from "@/components/OnSiteShell";

const emptyForm = {
  name: "",
  personCompanyName: "",
  email: "",
  mobile: "",
  zipCode: "",
};

function fieldSx() {
  return {
    "& .MuiOutlinedInput-root": {
      bgcolor: "#fff",
      borderRadius: "14px",
    },
  };
}

function PersonnelInvitePage() {
  const searchParams = useSearchParams();
  const inviterCompanyId = String(searchParams.get("companyId") || "").trim();
  const inviterCompanyName = String(searchParams.get("companyName") || "").trim();
  const positionParam = String(searchParams.get("position") || "").trim();
  const position = positionParam === "Admin" || positionParam === "Field" ? positionParam : "";

  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [validated, setValidated] = useState(false);

  const linkInvalid = useMemo(
    () => !inviterCompanyId || !position,
    [inviterCompanyId, position],
  );

  const title = useMemo(() => {
    if (!position) return "Personnel invite";
    return position === "Admin" ? "Join as Admin" : "Join as Field";
  }, [position]);

  useEffect(() => {
    if (linkInvalid) return;
    let cancelled = false;
    (async () => {
      try {
        const params = new URLSearchParams({
          companyId: inviterCompanyId,
          companyName: inviterCompanyName,
          position,
        });
        const response = await fetch(`/api/public/personnel-invite?${params.toString()}`);
        if (cancelled) return;
        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          setError(data.error || "This invite link is not valid.");
          return;
        }
        setValidated(true);
      } catch {
        if (!cancelled) setError("Network error. Try again.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [inviterCompanyId, inviterCompanyName, position, linkInvalid]);

  function update(field) {
    return (event) =>
      setForm((current) => ({ ...current, [field]: event.target.value }));
  }


  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    try {
      const params = new URLSearchParams({
        companyId: inviterCompanyId,
        companyName: inviterCompanyName,
        position,
      });
      const response = await fetch(
        `/api/public/personnel-invite?${params.toString()}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        },
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "Could not complete signup.");
        return;
      }
      setNotice(
        "You are set up. You can sign in with the email and mobile number you provided.",
      );
      setForm(emptyForm);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <OnSiteShell
      backLabel="Home"
      title={title}
      onBack={() => {
        window.location.href = "/";
      }}
    >
      {linkInvalid ? (
        <Alert severity="error">This invite link is missing company or role information.</Alert>
      ) : null}
      {!linkInvalid && inviterCompanyName ? (
        <Typography sx={{ color: ONSITE.MUTED, mb: 2 }}>
          Invited to <strong>{inviterCompanyName}</strong> · {position}
        </Typography>
      ) : null}
      {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}
      {notice ? <Alert severity="success" sx={{ mb: 2 }}>{notice}</Alert> : null}
      {!linkInvalid && validated && !notice ? (
        <Stack
          component="form"
          spacing={2}
          onSubmit={onSubmit}
          sx={{
            bgcolor: "#fff",
            borderRadius: "20px",
            p: 2,
            boxShadow: "0 8px 24px rgba(27,36,48,0.06)",
          }}
        >
          <TextField
            label="Your name"
            value={form.name}
            onChange={update("name")}
            required
            sx={fieldSx()}
          />
          <TextField
            label="Your company name"
            value={form.personCompanyName}
            onChange={update("personCompanyName")}
            required
            sx={fieldSx()}
          />
          <TextField
            label="Company Email"
            type="email"
            value={form.email}
            onChange={update("email")}
            required
            sx={fieldSx()}
          />
          <TextField
            label="Mobile number"
            type="tel"
            value={form.mobile}
            onChange={update("mobile")}
            required
            sx={fieldSx()}
          />
          <TextField
            label="Office Zip code"
            value={form.zipCode}
            onChange={update("zipCode")}
            required
            inputProps={{ inputMode: "numeric" }}
            sx={fieldSx()}
          />
          <Button
            type="submit"
            variant="contained"
            disabled={saving}
            sx={{
              minHeight: 46,
              borderRadius: "14px",
              bgcolor: ONSITE.ORANGE,
              fontWeight: 700,
              boxShadow: "none",
              "&:hover": { bgcolor: "#DC7A16", boxShadow: "none" },
            }}
          >
            {saving ? "Saving…" : "Join"}
          </Button>
        </Stack>
      ) : null}
    </OnSiteShell>
  );
}

export default function PersonnelInviteRoute() {
  return (
    <Suspense fallback={null}>
      <PersonnelInvitePage />
    </Suspense>
  );
}