"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import CardHeader from "@mui/material/CardHeader";
import { listPendingJobWalks } from "@/lib/offlineDb";
import ActionDrawer from "@/components/ActionDrawer";
import { DisplayProject } from "@/app/job-walk/DisplayProject/page";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import IconButton from "@mui/material/IconButton";

function dateInputValue(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function defaultDates() {
  const to = new Date();
  const from = new Date();
  from.setDate(to.getDate() - 30);
  to.setDate(to.getDate() + 1);
  return { from: dateInputValue(from), to: dateInputValue(to) };
}

function formatDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value || "—";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function openJobWalkEditor(router, walk) {
  const number = String(walk?.projectNumber || "").trim();
  if (number) {
    router.push(`/job-walk/new?project=${encodeURIComponent(number)}`);
    return;
  }
  router.push("/job-walk/new");
}

export default function JobWalkTab() {
  const router = useRouter();
  const initial = defaultDates();
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [search, setSearch] = useState("");
  const [walks, setWalks] = useState([]);
  const [pending, setPending] = useState([]);
  const [syncNote, setSyncNote] = useState("");
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [drawerWalk, setDrawerWalk] = useState(null);
  const person = useSelector((state) => state.checkin.person);

  const datesInvalid = !from || !to || from > to;

  useEffect(() => {
    let cancelled = false;
    async function refreshPending() {
      const items = person ? await listPendingJobWalks(person) : [];
      if (!cancelled) setPending(items);
    }
    refreshPending();
    function onChanged() {
      refreshPending();
      setRevision((value) => value + 1);
    }
    function onSync(event) {
      if (event.detail?.needsSignIn) {
        setSyncNote("Sign in again to upload saved job walks.");
      }
      refreshPending();
    }
    window.addEventListener("jobwalks-changed", onChanged);
    window.addEventListener("jobwalks-sync", onSync);
    return () => {
      cancelled = true;
      window.removeEventListener("jobwalks-changed", onChanged);
      window.removeEventListener("jobwalks-sync", onSync);
    };
  }, [person]);

  useEffect(() => {
    if (datesInvalid) return undefined;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({ from, to });
        const response = await fetch(`/api/job-walks?${params.toString()}`);
        const data = await response.json();
        if (cancelled) return;
        if (!response.ok) {
          setError(data.error || "Could not load job walks.");
          setWalks([]);
          return;
        }
        setWalks(data.jobWalks || []);
      } catch {
        if (!cancelled) {
          setWalks([]);
          setError(
            "No signal. Job walks saved on this phone are listed above.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [from, to, datesInvalid, revision]);

  const visiblePending = useMemo(() => {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length === 0) return pending;
    return pending.filter((item) => {
      const haystack = [
        item.body?.name,
        item.body?.customerName,
        item.body?.address,
      ]
        .join(" ")
        .toLowerCase();
      return words.every((word) => haystack.includes(word));
    });
  }, [pending, search]);

  const visible = useMemo(() => {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length === 0) return walks;
    return walks.filter((walk) => {
      const haystack = [
        walk.name,
        walk.customerName,
        walk.address,
        walk.conductedBy,
      ]
        .join(" ")
        .toLowerCase();
      return words.every((word) => haystack.includes(word));
    });
  }, [walks, search]);

  console.log("drawerWalk11", drawerWalk);
  return (
    <Stack spacing={2}>
      <Box
        sx={{
          display: "grid",
          gap: 2,
          gridTemplateColumns: {
            xs: "1fr",
            sm: "1fr 1fr",
            md: "180px 180px 1fr",
          },
        }}
      >
        <TextField
          label="From date"
          type="date"
          value={from}
          onChange={(event) => setFrom(event.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <TextField
          label="To date"
          type="date"
          value={to}
          onChange={(event) => setTo(event.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <TextField
          label="Search words"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Name, customer, or person"
        />
      </Box>

      {datesInvalid ? (
        <Alert severity="warning">The from date is after the to date.</Alert>
      ) : null}
      {syncNote ? <Alert severity="warning">{syncNote}</Alert> : null}
      {visiblePending.length > 0 ? (
        <Stack spacing={1}>
          {visiblePending.map((item) => (
            <Alert
              key={item.id}
              severity="info"
            >
              Waiting to upload: {item.body?.name || "Job walk"}
              {item.body?.customerName ? ` — ${item.body.customerName}` : ""}
              {item.createdAt ? ` — ${formatDateTime(item.createdAt)}` : ""}
            </Alert>
          ))}
        </Stack>
      ) : null}
      {error ? <Alert severity="error">{error}</Alert> : null}
      {loading && !datesInvalid ? (
        <Typography sx={{ color: "#7B8494" }}>Loading job walks…</Typography>
      ) : null}
      {!loading && !datesInvalid && !error && visible.length === 0 ? (
        <Typography sx={{ color: "#7B8494" }}>
          No job walks in this date range.
        </Typography>
      ) : null}

      {visible.length > 0 ? (
        <>
          <TableContainer sx={{ display: { xs: "none", md: "block" } }}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Job walk name</TableCell>
                  {/* <TableCell>Project</TableCell> */}
                  <TableCell>Location / customer</TableCell>
                  <TableCell>Date and time</TableCell>
                  <TableCell>Person who conducted the job walk</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {visible.map((walk) => (
                  <TableRow
                    key={walk.id}
                    hover
                    //  onClick={() => openJobWalkEditor(router, walk)}
                    onClick={(event) => {
                      event.stopPropagation();
                      setDrawerWalk(walk);
                    }}
                    sx={{ cursor: "pointer" }}
                  >
                    <TableCell>{walk.name}</TableCell>
                    {/* <TableCell>{walk.projectNumber || "—"}</TableCell> */}
                    <TableCell>{walk.locationCustomer || "—"}</TableCell>
                    <TableCell>{formatDateTime(walk.dateTime)}</TableCell>
                    <TableCell>{walk.conductedBy || "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          <Stack
            spacing={1.5}
            sx={{ display: { xs: "flex", md: "none" } }}
          >
            {visible.map((walk) => (
              <Card
                key={walk.id}
                elevation={0}
              >
                <CardHeader
                  title={
                    <Typography variant="subtitle1">{walk.name}</Typography>
                  }
                  action={
                    <IconButton
                      aria-label="Job walk options"
                      onClick={(event) => {
                        event.stopPropagation();
                        setDrawerWalk(walk);
                      }}
                    >
                      <MoreVertIcon />
                    </IconButton>
                  }
                />
                <CardContent>
                  {/* <Typography color="text.secondary" variant="body2">
                    {walk.projectNumber ? `Project ${walk.projectNumber}` : "No project number"}
                  </Typography> */}
                  <Typography
                    color="text.secondary"
                    variant="body2"
                  >
                    {walk.locationCustomer || "—"}
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{ mt: 1 }}
                  >
                    {formatDateTime(walk.dateTime)}
                  </Typography>
                  <Typography variant="body2">
                    {walk.conductedBy || "—"}
                  </Typography>
                </CardContent>
              </Card>
            ))}
          </Stack>
        </>
      ) : null}

      <ActionDrawer
        open={Boolean(drawerWalk)}
        title={drawerWalk?.name || "Job walk"}
        onClose={() => setDrawerWalk(null)}
      >
        {drawerWalk && drawerWalk.projectNumber ? (
          <Suspense
            fallback={
              <Typography sx={{ color: "#7B8494" }}>
                Loading job walk…
              </Typography>
            }
          >
            <DisplayProject
              key={drawerWalk.projectNumber}
              projectNumber={drawerWalk.projectNumber}
            />
          </Suspense>
        ) : null}
      </ActionDrawer>
    </Stack>
  );
}
