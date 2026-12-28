"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ActionDrawer from "@/components/ActionDrawer";
import { ONSITE } from "@/components/OnSiteShell";

export default function GeneratedProposals({ projectNumber, subProjectId }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [group, setGroup] = useState(null);
  const [proposals, setProposals] = useState([]);
  const [viewProposal, setViewProposal] = useState(null);

  const generateHref = `/job-walk/generate-proposal?project=${encodeURIComponent(projectNumber)}&group=${encodeURIComponent(subProjectId)}`;

  
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({
        project: projectNumber,
        group: subProjectId,
      });
      try {
        const response = await fetch(`/api/proposals/generated?${params.toString()}`);
        const data = await response.json().catch(() => ({}));
        if (cancelled) return;
        if (!response.ok) {
          setError(data.error || "Could not load proposals for this group.");
          return;
        }
        setGroup(data.group || null);
        setProposals(Array.isArray(data.proposals) ? data.proposals : []);
      } catch {
        if (!cancelled) setError("Network error. Try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [projectNumber, subProjectId]);

  if (loading) {
    return <Typography sx={{ color: ONSITE.MUTED }}>Loading proposals…</Typography>;
  }

  return (
    <Stack spacing={2}>
      {error ? <Alert severity="error">{error}</Alert> : null}
      {group ? (
        <Box>
          <Typography sx={{ fontWeight: 800, fontSize: "1.35rem", color: ONSITE.NAVY }}>
            {group.groupName || "Group"}
          </Typography>
          {group.project?.name ? (
            <Typography sx={{ color: ONSITE.MUTED, mt: 0.5, fontSize: "0.9rem" }}>
              {[group.project.name, group.project.customerName, group.project.address]
                .filter(Boolean)
                .join(" · ")}
            </Typography>
          ) : null}
          <Typography sx={{ color: ONSITE.MUTED, mt: 0.5, fontSize: "0.85rem" }}>
            {(group.surveys || []).length} survey
            {(group.surveys || []).length === 1 ? "" : "s"} in this group
          </Typography>
        </Box>
      ) : null}

      <Button
        component={Link}
        href={generateHref}
        variant="contained"
        sx={{
          borderRadius: "14px",
          bgcolor: ONSITE.ORANGE,
          "&:hover": { bgcolor: "#DC7A16" },
          minHeight: 48,
        }}
      >
        Generate Proposal with AI
      </Button>

      <Typography sx={{ fontWeight: 700, color: ONSITE.NAVY }}>Saved proposals</Typography>
      {proposals.length === 0 ? (
        <Typography sx={{ color: ONSITE.MUTED }}>
          No AI proposals saved for this group yet.
        </Typography>
      ) : (
        <Stack spacing={1}>
          {proposals.map((row) => (
            <Box
              key={row.generatedId}
              sx={{
                bgcolor: "#fff",
                borderRadius: "16px",
                px: 2,
                py: 1.5,
                boxShadow: "0 8px 24px rgba(27,36,48,0.06)",
              }}
            >
              <Typography sx={{ fontWeight: 700, color: ONSITE.NAVY, fontSize: "0.95rem" }}>
                {row.groupName || "Proposal"}
              </Typography>
              <Typography sx={{ color: ONSITE.MUTED, fontSize: "0.8rem", mt: 0.5 }}>
                {row.createdAt ? new Date(row.createdAt).toLocaleString() : "—"}
              </Typography>
              <Button
                size="small"
                sx={{ mt: 1, textTransform: "none" }}
                onClick={() => setViewProposal(row)}
              >
                View proposal
              </Button>
            </Box>
          ))}
        </Stack>
      )}

      <ActionDrawer
        open={Boolean(viewProposal)}
        title={viewProposal?.groupName || "Proposal"}
        onClose={() => setViewProposal(null)}
      >
        {viewProposal ? (
          <Stack spacing={2}>
            <Typography sx={{ whiteSpace: "pre-wrap", fontSize: "0.9rem" }}>
              {viewProposal.body}
            </Typography>
          </Stack>
        ) : null}
      </ActionDrawer>
    </Stack>
  );
}