"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useDispatch } from "react-redux";
import { setPerson } from "@/store/checkinSlice";
import { savePerson } from "@/lib/offlineDb";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AppShell from "@/components/AppShell";

function ConfirmForm() {
  const router = useRouter();
  const dispatch = useDispatch();
  const params = useSearchParams();
  const channel = params.get("channel") === "email" ? "email" : "phone";
  const identifier = params.get("identifier") || "";
  const rememberLogin = params.get("remember") === "1";
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, identifier, code, rememberLogin }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Could not verify that code.");
        return;
      }
      if (data.person) {
        dispatch(setPerson(data.person));
        await savePerson(data.person);
      }
      router.push("/home");
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell title="Verify">
      <Card elevation={0} sx={{ boxShadow: "0 10px 40px rgba(15,18,24,0.08)" }}>
        <CardContent sx={{ p: 3 }}>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            Enter the 6-digit code sent to your {channel === "email" ? "email" : "mobile number"}.
          </Typography>
          <form onSubmit={onSubmit}>
            <Stack spacing={2}>
              {error ? <Alert severity="error">{error}</Alert> : null}
              <TextField
                label="Verification code"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                slotProps={{
                  htmlInput: {
                    inputMode: "numeric",
                    maxLength: 6,
                    style: { fontSize: 24, letterSpacing: 8 },
                  },
                }}
                required
              />
              <Button type="submit" variant="contained" disabled={loading}>
                {loading ? "Verifying…" : "Verify and continue"}
              </Button>
            </Stack>
          </form>
        </CardContent>
      </Card>
    </AppShell>
  );
}

export default function ConfirmPage() {
  return (
    <Suspense>
      <ConfirmForm />
    </Suspense>
  );
}
