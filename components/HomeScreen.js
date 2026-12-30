"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AddIcon from "@mui/icons-material/Add";
import BoltOutlinedIcon from "@mui/icons-material/BoltOutlined";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import MoreHorizIcon from "@mui/icons-material/MoreHoriz";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import {
  listPendingJobWalkProjects,
  listPendingJobWalks,
} from "@/lib/offlineDb";
import { usePageDebug } from "@/lib/usePageDebug";
import {
  WEEKDAY_LABELS,
  addDays,
  addMonths,
  dateKey,
  dayHeading,
  firstName,
  formatHeaderDate,
  formatMonthYear,
  formatWalkTime,
  greetingForHour,
  localDateKeyFromValue,
  startOfWeekMonday,
  visibleRange,
} from "@/lib/homeCalendar";
import {
  signOutAndLeave,
  useSignedInPerson,
} from "@/components/useSignedInPerson";
import JobWalkSiteFooter from "@/components/JobWalkSiteFooter";

const NAVY = "#1B2430";
const PAGE = "#F3F5F8";
const ORANGE = "#F08A24";
const BLUE = "#2F6FED";

function pendingToWalk(item) {
  return {
    id: item.id,
    name: item.body?.name || "Job walk",
    customerName: item.body?.customerName || "",
    address: item.body?.address || "",
    locationCustomer: [item.body?.address, item.body?.customerName]
      .filter(Boolean)
      .join(" / "),
    conductedBy: "",
    dateTime: item.createdAt || item.body?.createdAt || "",
    projectNumber: item.body?.projectNumber || "",
    pending: true,
  };
}

function pendingProjectToWalk(item) {
  return {
    id: `pending-project-${item.id}`,
    name: item.body?.name || "Job walk",
    customerName: item.body?.customerName || "",
    address: item.body?.address || "",
    locationCustomer: [item.body?.address, item.body?.customerName]
      .filter(Boolean)
      .join(" / "),
    conductedBy: "",
    dateTime: item.createdAt || item.body?.createdAt || "",
    projectNumber: item.body?.projectNumber || "",
    clientProjectId: item.body?.clientProjectId || "",
    pending: true,
  };
}

function SummaryCard({ icon, iconBg, iconColor, title, detail }) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  return (
    <Box
      sx={{
        flex: 1,
        bgcolor: isDark ? theme.palette.background.default : "#fff",
        borderRadius: "18px",
        px: 1.5,
        py: 1.25,
        boxShadow: isDark ? "none" : "0 8px 24px rgba(27,36,48,0.06)",
        display: "flex",
        alignItems: "center",
        gap: 1.25,
        minWidth: 0,
      }}
    >
      <Box
        sx={{
          width: 36,
          height: 36,
          borderRadius: "12px",
          bgcolor: iconBg,
          color: iconColor,
          display: "grid",
          placeItems: "center",
          flexShrink: 0,
        }}
      >
        {icon}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography
          sx={{
            fontWeight: 700,
            fontSize: "0.95rem",
            lineHeight: 1.2,
            color: "text.primary",
          }}
        >
          {title}
        </Typography>
        <Typography sx={{ color: "text.secondary", fontSize: "0.78rem" }}>
          {detail}
        </Typography>
      </Box>
    </Box>
  );
}

function DayCell({
  day,
  selectedKey,
  todayKey,
  month,
  counts,
  onSelect,
  compact,
}) {
  const key = dateKey(day);
  const selected = key === selectedKey;
  const today = key === todayKey;
  const outside = month != null && day.getMonth() !== month;
  const count = counts[key] || 0;
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const dayAccent = isDark ? theme.palette.primary.main : NAVY;

  return (
    <Box
      component="button"
      type="button"
      onClick={() => onSelect(day)}
      aria-pressed={selected}
      aria-label={`${formatHeaderDate(day)}${count ? `, ${count} job ${count === 1 ? "walk" : "walks"}` : ""}`}
      sx={{
        appearance: "none",
        border: 0,
        background: "transparent",
        p: 0,
        cursor: "pointer",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 0.4,
        minWidth: 0,
      }}
    >
      <Box
        sx={{
          width: compact ? 36 : 40,
          height: compact ? 36 : 40,
          borderRadius: "12px",
          display: "grid",
          placeItems: "center",
          bgcolor: selected ? dayAccent : "transparent",
          color: selected
            ? "#fff"
            : outside
              ? "text.disabled"
              : "text.primary",
          fontWeight: selected || today ? 700 : 600,
          fontSize: "0.95rem",
          outline: today && !selected ? `1.5px solid ${dayAccent}` : "none",
        }}
      >
        {day.getDate()}
      </Box>
      <Box
        sx={{
          width: 5,
          height: 5,
          borderRadius: "50%",
          bgcolor: count ? (selected ? ORANGE : BLUE) : "transparent",
        }}
      />
    </Box>
  );
}

export default function HomeScreen() {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const router = useRouter();
  const { person, ready, offline } = useSignedInPerson();
  const today = useMemo(() => new Date(), []);
  const todayKey = dateKey(today);
  const [selected, setSelected] = useState(() => new Date());
  const [view, setView] = useState("week");
  const [walks, setWalks] = useState([]);
  const [pending, setPending] = useState([]);
  const [pendingProjects, setPendingProjects] = useState([]);
  const [peopleCount, setPeopleCount] = useState(null);
  const [error, setError] = useState("");
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [revision, setRevision] = useState(0);

  const selectedKey = dateKey(selected);
  const range = useMemo(() => visibleRange(selected, view), [selected, view]);
  const name = firstName(person);
  const greeting = `${greetingForHour(new Date().getHours())}${name ? `, ${name}` : ""}`;

  usePageDebug(
    "home",
    {},
    {
      ready,
      offline,
      greeting,
      view,
      selectedKey,
      range,
      walks,
      pending,
      peopleCount,
      error,
      menuOpen: Boolean(menuAnchor),
      revision,
    },
    [
      ready,
      offline,
      greeting,
      view,
      selectedKey,
      range,
      walks,
      pending,
      peopleCount,
      error,
      menuAnchor,
      revision,
    ],
  );

  useEffect(() => {
    if (!person) return undefined;
    let cancelled = false;
    async function refreshPending() {
      const [items, projects] = await Promise.all([
        listPendingJobWalks(person),
        listPendingJobWalkProjects(person),
      ]);
      if (!cancelled) {
        setPending(items);
        setPendingProjects(projects);
      }
    }
    refreshPending();
    function onChanged() {
      refreshPending();
      setRevision((value) => value + 1);
    }
    window.addEventListener("jobwalks-changed", onChanged);
    window.addEventListener("jobwalks-sync", onChanged);
    window.addEventListener("projects-changed", onChanged);
    return () => {
      cancelled = true;
      window.removeEventListener("jobwalks-changed", onChanged);
      window.removeEventListener("jobwalks-sync", onChanged);
      window.removeEventListener("projects-changed", onChanged);
    };
  }, [person]);

  useEffect(() => {
    if (!ready) return undefined;
    let cancelled = false;
    (async () => {
      setError("");
      try {
        const params = new URLSearchParams({ from: range.from, to: range.to });
        const response = await fetch(`/api/job-walks?${params.toString()}`);
        const data = await response.json();
        if (cancelled) return;
        if (!response.ok) {
          setWalks([]);
          setError(data.error || "Could not load job walks.");
          return;
        }
        setWalks(data.jobWalks || []);
      } catch {
        if (!cancelled) {
          setWalks([]);
          setError(
            "No signal. Saved job walks on this phone still appear below.",
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, range.from, range.to, revision]);

  useEffect(() => {
    if (!ready) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch("/api/personnel");
        const data = await response.json();
        if (cancelled || !response.ok) return;
        setPeopleCount(
          Array.isArray(data.personnel) ? data.personnel.length : 0,
        );
      } catch {
        if (!cancelled) setPeopleCount(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ready]);

  const allWalks = useMemo(() => {
    const pendingWalks = pending.map(pendingToWalk);
    const syncedProjectNumbers = new Set(
      walks
        .map((walk) => String(walk.projectNumber || "").trim())
        .filter(Boolean),
    );
    const syncedClientIds = new Set(
      walks
        .map((walk) => String(walk.clientProjectId || "").trim())
        .filter(Boolean),
    );
    const pendingProjectWalks = pendingProjects
      .map(pendingProjectToWalk)
      .filter((walk) => {
        if (walk.projectNumber && syncedProjectNumbers.has(walk.projectNumber))
          return false;
        if (walk.clientProjectId && syncedClientIds.has(walk.clientProjectId))
          return false;
        return true;
      });
    return [...pendingWalks, ...pendingProjectWalks, ...walks];
  }, [pending, pendingProjects, walks]);

  const counts = useMemo(() => {
    const next = {};
    for (const walk of allWalks) {
      const key = localDateKeyFromValue(walk.dateTime);
      if (!key) continue;
      next[key] = (next[key] || 0) + 1;
    }
    return next;
  }, [allWalks]);

  const dayWalks = useMemo(() => {
    return allWalks
      .filter((walk) => localDateKeyFromValue(walk.dateTime) === selectedKey)
      .sort((a, b) => String(a.dateTime).localeCompare(String(b.dateTime)));
  }, [allWalks, selectedKey]);

  const syncedLabel = offline
    ? "Offline"
    : pending.length
      ? "Pending"
      : "Synced";
  const syncedColor = offline || pending.length ? "#C47B12" : "#1F9D55";
  const month = selected.getMonth();

  function shiftPeriod(direction) {
    if (view === "week") {
      setSelected((current) =>
        addDays(startOfWeekMonday(current), direction * 7),
      );
      return;
    }
    setSelected((current) => addMonths(current, direction));
  }

  async function onSignOut() {
    setMenuAnchor(null);
    await signOutAndLeave(router);
  }

  return (
    <Box
      sx={{
        minHeight: "100vh",
        width: "100%",
        bgcolor: isDark ? theme.palette.background.default : NAVY,
      }}
    >
      <Box
        sx={{
          width: "100%",
          maxWidth: 750,
          mx: "auto",
          minHeight: "100vh",
          bgcolor: isDark ? theme.palette.background.default : NAVY,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          sx={{
            px: 1.5,
            pt: "calc(10px + env(safe-area-inset-top, 0px))",
            pb: 1.5,
            color: "#fff",
          }}
        >
          <Button
            onClick={() => router.push("/dashboard")}
            sx={{ color: "#fff", minHeight: 40, px: 1, fontWeight: 500 }}
          >
            ‹ Office
          </Button>
          <Typography
            sx={{ fontWeight: 700, fontSize: "1.05rem", whiteSpace: "nowrap" }}
          >
            Job Walk App
          </Typography>
          <IconButton
            aria-label="More options"
            onClick={(event) => setMenuAnchor(event.currentTarget)}
            sx={{ color: "#fff" }}
          >
            <MoreHorizIcon />
          </IconButton>
        </Stack>

        <Box
          sx={{
            flex: 1,
            bgcolor: isDark ? theme.palette.background.paper : PAGE,
            color: theme.palette.text.primary,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            px: 2,
            pt: 2.25,
            pb: "calc(20px + env(safe-area-inset-bottom, 0px))",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <Box sx={{ flex: 1 }}>
            {!ready ? (
              <Typography sx={{ color: "text.secondary" }}>Loading…</Typography>
            ) : (
              <Stack spacing={2}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="flex-start"
                >
                  <Box>
                    <Typography sx={{ color: "text.secondary", fontSize: "0.82rem" }}>
                      {formatHeaderDate(today)}
                    </Typography>
                    <Typography
                      sx={{
                        fontWeight: 800,
                        fontSize: "1.7rem",
                        color: "text.primary",
                        lineHeight: 1.15,
                      }}
                    >
                      {greeting}
                    </Typography>
                  </Box>
                  <Stack
                    alignItems="flex-end"
                    spacing={0.5}
                    sx={{ mt: 0.5 }}
                  >
                    <Box
                      sx={{
                        px: 1.1,
                        py: 0.45,
                        borderRadius: 999,
                        bgcolor: isDark ? theme.palette.background.default : "#fff",
                        boxShadow: isDark ? "none" : "0 4px 14px rgba(27,36,48,0.06)",
                        display: "flex",
                        alignItems: "center",
                        gap: 0.7,
                      }}
                    >
                      <Box
                        sx={{
                          width: 8,
                          height: 8,
                          borderRadius: "50%",
                          bgcolor: syncedColor,
                        }}
                      />
                      <Typography
                        sx={{
                          fontSize: "0.78rem",
                          fontWeight: 600,
                          color: "text.primary",
                        }}
                      >
                        {syncedLabel}
                      </Typography>
                    </Box>
                    <Button
                      onClick={onSignOut}
                      sx={{
                        minHeight: 32,
                        px: 0.5,
                        py: 0,
                        color: "text.primary",
                        fontWeight: 700,
                        fontSize: "0.82rem",
                        textTransform: "none",
                      }}
                    >
                      Sign out
                    </Button>
                  </Stack>
                </Stack>

                <Stack
                  direction="row"
                  spacing={1.25}
                >
                  <SummaryCard
                    icon={<BoltOutlinedIcon sx={{ fontSize: 20 }} />}
                    iconBg="#EEE8FF"
                    iconColor="#6D5AE6"
                    title="Job Walk"
                    detail={`${counts[selectedKey] || 0} ${(counts[selectedKey] || 0) === 1 ? "walk" : "walks"}`}
                  />
                  <SummaryCard
                    icon={<DashboardOutlinedIcon sx={{ fontSize: 20 }} />}
                    iconBg="#FFF1DE"
                    iconColor="#E08A1E"
                    title="Dashboard"
                    detail={
                      peopleCount == null ? "Review" : `${peopleCount} people`
                    }
                  />
                </Stack>

                <Stack
                  direction="row"
                  spacing={1.25}
                >
                  <Button
                    component={Link}
                    href="/job-walk/new?fresh=1"
                    startIcon={<AddIcon />}
                    sx={{
                      flex: 1,
                      minHeight: 46,
                      borderRadius: "14px",
                      bgcolor: ORANGE,
                      color: "#fff",
                      fontWeight: 700,
                      "&:hover": { bgcolor: "#DC7A16" },
                    }}
                  >
                    New Job Walk
                  </Button>
                  <Button
                    component={Link}
                    href="/dashboard"
                    startIcon={<AddIcon />}
                    sx={{
                      flex: 1,
                      minHeight: 46,
                      borderRadius: "14px",
                      bgcolor: BLUE,
                      color: "#fff",
                      fontWeight: 700,
                      "&:hover": { bgcolor: "#245CD1" },
                    }}
                  >
                    Dashboard
                  </Button>
                </Stack>

                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                >
                  <Stack
                    direction="row"
                    alignItems="center"
                    spacing={0.25}
                  >
                    <IconButton
                      aria-label="Previous"
                      onClick={() => shiftPeriod(-1)}
                      size="small"
                      sx={{ color: "text.primary" }}
                    >
                      <ChevronLeftIcon />
                    </IconButton>
                    <Typography
                      sx={{
                        fontWeight: 700,
                        color: "text.primary",
                        minWidth: 132,
                        textAlign: "center",
                      }}
                    >
                      {formatMonthYear(selected)}
                    </Typography>
                    <IconButton
                      aria-label="Next"
                      onClick={() => shiftPeriod(1)}
                      size="small"
                      sx={{ color: "text.primary" }}
                    >
                      <ChevronRightIcon />
                    </IconButton>
                  </Stack>
                  <Box
                    sx={{
                      display: "flex",
                      bgcolor: isDark ? theme.palette.action.hover : "#E7EBF1",
                      borderRadius: 999,
                      p: 0.35,
                    }}
                  >
                    {["week", "month"].map((option) => (
                      <Button
                        key={option}
                        onClick={() => setView(option)}
                        sx={{
                          minHeight: 30,
                          px: 1.4,
                          borderRadius: 999,
                          fontSize: "0.78rem",
                          fontWeight: 700,
                          bgcolor:
                            view === option
                              ? isDark
                                ? theme.palette.primary.main
                                : NAVY
                              : "transparent",
                          color: view === option ? "#fff" : "text.secondary",
                          "&:hover": {
                            bgcolor:
                              view === option
                                ? isDark
                                  ? theme.palette.primary.dark
                                  : NAVY
                                : theme.palette.action.selected,
                          },
                        }}
                      >
                        {option === "week" ? "Week" : "Month"}
                      </Button>
                    ))}
                  </Box>
                </Stack>

                <Box>
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: "repeat(7, 1fr)",
                      mb: 0.75,
                    }}
                  >
                    {WEEKDAY_LABELS.map((label, index) => (
                      <Typography
                        key={`${label}-${index}`}
                        sx={{
                          textAlign: "center",
                          color: "text.secondary",
                          fontSize: "0.75rem",
                          fontWeight: 700,
                        }}
                      >
                        {label}
                      </Typography>
                    ))}
                  </Box>
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: "repeat(7, 1fr)",
                      rowGap: view === "month" ? 1 : 0,
                    }}
                  >
                    {range.days.map((day) => (
                      <DayCell
                        key={dateKey(day)}
                        day={day}
                        selectedKey={selectedKey}
                        todayKey={todayKey}
                        month={view === "month" ? month : null}
                        counts={counts}
                        compact={view === "month"}
                        onSelect={setSelected}
                      />
                    ))}
                  </Box>
                </Box>

                {error ? (
                  <Typography sx={{ color: "#B45309", fontSize: "0.85rem" }}>
                    {error}
                  </Typography>
                ) : null}

                <Box
                  sx={{
                    bgcolor: isDark ? theme.palette.background.default : "#fff",
                    borderRadius: "20px",
                    overflow: "hidden",
                    boxShadow: isDark ? "none" : "0 8px 24px rgba(27,36,48,0.06)",
                  }}
                >
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    sx={{ px: 2, py: 1.4, borderBottom: 1, borderColor: "divider" }}
                  >
                    <Typography sx={{ fontWeight: 800, color: "text.primary" }}>
                      {dayHeading(selected, todayKey)}
                    </Typography>
                    <Typography sx={{ color: "text.secondary", fontSize: "0.82rem" }}>
                      {dayWalks.length}{" "}
                      {dayWalks.length === 1 ? "walk" : "walks"}
                    </Typography>
                  </Stack>
                  {dayWalks.length === 0 ? (
                    <Typography sx={{ px: 2, py: 2.25, color: "text.secondary" }}>
                      No job walks on this day.
                    </Typography>
                  ) : (
                    dayWalks.map((walk, index) => (
                      <Box
                        key={walk.id}
                        component={Link}
                        href={
                          walk.projectNumber
                            ? `/job-walk/DisplayProject?project=${encodeURIComponent(walk.projectNumber)}`
                            : "/dashboard"
                        }
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          gap: 1.5,
                          px: 2,
                          py: 1.4,
                          textDecoration: "none",
                          color: "inherit",
                          borderTop: index === 0 ? 0 : 1,
                          borderColor: "divider",
                        }}
                      >
                        <Box sx={{ width: 74, flexShrink: 0 }}>
                          <Typography
                            sx={{
                              fontWeight: 700,
                              fontSize: "0.82rem",
                              color: "text.primary",
                              lineHeight: 1.15,
                              whiteSpace: "nowrap",
                            }}
                          >
                            {formatWalkTime(walk.dateTime)}
                          </Typography>
                        </Box>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography sx={{ fontWeight: 700, color: "text.primary" }} noWrap>
                            {walk.name}
                          </Typography>
                          <Typography sx={{ color: "text.secondary", fontSize: "0.8rem" }} noWrap>
                            {walk.locationCustomer ||
                              walk.conductedBy ||
                              "Job walk"}
                          </Typography>
                        </Box>
                        <Box
                          sx={{
                            px: 1,
                            py: 0.35,
                            borderRadius: 999,
                            bgcolor: walk.pending ? "#FFF1DE" : "#E8F1FF",
                            color: walk.pending ? "#C47B12" : BLUE,
                            fontSize: "0.72rem",
                            fontWeight: 700,
                            flexShrink: 0,
                          }}
                        >
                          {walk.pending ? "Pending" : "Done"}
                        </Box>
                        <ChevronRightIcon sx={{ color: "text.disabled", fontSize: 20 }} />
                      </Box>
                    ))
                  )}
                </Box>
              </Stack>
            )}
          </Box>
          <JobWalkSiteFooter />
        </Box>
      </Box>

      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={() => setMenuAnchor(null)}
      >
        <MenuItem
          onClick={() => {
            setMenuAnchor(null);
            router.push("/dashboard");
          }}
        >
          Dashboard
        </MenuItem>
        <MenuItem onClick={onSignOut}>Sign out</MenuItem>
      </Menu>
    </Box>
  );
}
