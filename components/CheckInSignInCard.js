"use client";

import { useEffect, useState } from "react";
import { readRememberLoginClient } from "@/lib/rememberLogin";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import FormControlLabel from "@mui/material/FormControlLabel";
import Checkbox from "@mui/material/Checkbox";

export default function CheckInSignInCard() {
  const router = useRouter();
  const { project, isOnline, projectStatus, projectError } = useSelector(
    (state) => state.checkin,
  );
  const [channel, setChannel] = useState("phone");
  const [identifier, setIdentifier] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [rememberLogin, setRememberLogin] = useState(false);

  useEffect(() => {
    const remembered = readRememberLoginClient();
    if (!remembered) return;
    setChannel(remembered.channel);
    setIdentifier(remembered.identifier);
    setRememberLogin(true);
  }, []);

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/auth/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, identifier }),
      });

      const data = await response.json();

      console.log("[AWS auth/lookup - data]", data);

      if (data.debug?.length) {
        console.log("[AWS auth/lookup]", data.debug);
      }

      // if (response.status === 404) {
      //   const params = new URLSearchParams({
      //     channel,
      //     identifier,
      //   });
      //   router.push(`/register?${params.toString()}`);
      //   return;
      // }

      if (!response.ok || data.status === 404 || response.status === 404) {
        setError(data.error || data.status === 404 ? "Could not find this account." : "Could not look up this account.");
        return;
      }

      const params = new URLSearchParams({
        channel: data.channel,
        identifier: data.identifier,
      });
      if (rememberLogin) params.set("remember", "1");
      router.push(`/confirm?${params.toString()}`);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card elevation={0} sx={{ boxShadow: "0 10px 40px rgba(15,18,24,0.08)" }}>
      <CardContent sx={{ p: 3 }}>
        {project?.name ? (
          <Typography variant="subtitle1" sx={{ mb: 1 }}>
            {project.name}
          </Typography>
        ) : null}
        {project?.address ? (
          <Typography color="text.secondary" variant="body2" sx={{ mb: 2 }}>
            {project.address}
          </Typography>
        ) : null}
        {!isOnline ? (
          <Alert severity="info" sx={{ mb: 2 }}>
            You are offline. Showing saved project details from this device.
          </Alert>
        ) : null}
        {projectStatus === "loading" ? (
          <Typography color="text.secondary" sx={{ mb: 2 }}>
            Loading job site…
          </Typography>
        ) : null}
        {projectError && isOnline ? (
          <Alert severity="warning" sx={{ mb: 2 }}>
            {projectError}
          </Alert>
        ) : null}
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Sign in with mobile number or email.
        </Typography>
        <form onSubmit={onSubmit}>
          <Stack spacing={2}>
            {error ? <Alert severity="error">{error}</Alert> : null}
            <TextField
              label={channel === "phone" ? "Mobile number" : "Email"}
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              type={channel === "phone" ? "tel" : "email"}
              autoComplete={channel === "phone" ? "tel" : "email"}
              required
              slotProps={{ htmlInput: { style: { fontSize: 18, minHeight: 28 } } }}
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={rememberLogin}
                  onChange={(event) => setRememberLogin(event.target.checked)}
                />
              }
              label="save login for 30 days"
            />
            <Button type="submit" variant="contained" disabled={loading}>
              {loading ? "Checking…" : "Continue"}
            </Button>
            <Button
              type="button"
              variant="text"
              onClick={() => {
                setChannel((current) => (current === "phone" ? "email" : "phone"));
                setIdentifier("");
                setError("");
              }}
            >
              {channel === "phone" ? "Sign in with email" : "Sign in with mobile number"}
            </Button>
          </Stack>
        </form>
      </CardContent>
    </Card>
  );
}
