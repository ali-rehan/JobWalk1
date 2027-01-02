"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { Suspense } from "react";
import AppShell from "@/components/AppShell";

function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const channel = params.get("channel") === "email" ? "email" : "phone";
  const identifier = params.get("identifier") || "";
  const [form, setForm] = useState({
    name: "",
    email: channel === "email" ? identifier : "",
    mobile: channel === "phone" ? identifier : "",
    companyName: "",
    companyAddress: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function update(field) {
    return (event) =>
      setForm((current) => ({ ...current, [field]: event.target.value }));
  }

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, channel }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Could not create this account.");
        return;
      }
      const next = new URLSearchParams({
        channel: data.channel,
        identifier: data.identifier,
      });
      router.push(`/confirm?${next.toString()}`);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell title="New contractor">
      <Card
        elevation={0}
        sx={{ boxShadow: "0 10px 40px rgba(15,18,24,0.08)" }}
      >
        <CardContent sx={{ p: 3 }}>
          <form onSubmit={onSubmit}>
            <Stack spacing={2}>
              {error ? <Alert severity="error">{error}</Alert> : null}
              <TextField
                label="Name"
                value={form.name}
                onChange={update("name")}
                required
              />
              <TextField
                label="Email"
                type="email"
                value={form.email}
                onChange={update("email")}
                required
              />
              <TextField
                label="Mobile"
                type="tel"
                value={form.mobile}
                onChange={update("mobile")}
                required
              />
              <TextField
                label="Company name"
                value={form.companyName}
                onChange={update("companyName")}
                required
              />
              <TextField
                label="Company address"
                value={form.companyAddress}
                onChange={update("companyAddress")}
                required
                multiline
                minRows={2}
              />
              <Button
                type="submit"
                variant="contained"
                disabled={loading}
              >
                {loading ? "Saving…" : "Save and send code"}
              </Button>
            </Stack>
          </form>
        </CardContent>
      </Card>
    </AppShell>
  );
}

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  );
}
