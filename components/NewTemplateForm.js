"use client";

import Alert from "@mui/material/Alert";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { buildTemplateFromInformation } from "@/lib/buildTemplateFromInformation";

export const TEMPLATE_KIND_OPTIONS = [
  { value: "Job_Walk", label: "Job Walk for Estimate" },
  { value: "Inspection", label: "Survey / Inspection" },
];

export default function NewTemplateForm({
  formError,
  name,
  setName,
  templateKind,
  setTemplateKind,
  information,
  setInformation,
  onSave,
}) {
  function handleSubmit(event) {
    event.preventDefault();
    onSave(buildTemplateFromInformation(name, information, templateKind));
  }

  return (
    <form id="new-template-form" onSubmit={handleSubmit}>
      <Stack spacing={2}>
        {formError ? <Alert severity="error">{formError}</Alert> : null}
        <TextField label="Template name" value={name} onChange={(event) => setName(event.target.value)} required />
        <FormControl fullWidth required>
          <InputLabel id="new-template-kind-label">Template type</InputLabel>
          <Select
            labelId="new-template-kind-label"
            label="Template type"
            value={templateKind}
            onChange={(event) => setTemplateKind(event.target.value)}
          >
            {TEMPLATE_KIND_OPTIONS.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <TextField
          label="Job Walk Steps"
          value={information}
          onChange={(event) => setInformation(event.target.value)}
          required
          multiline
          minRows={6}
        />
        <Typography color="text.secondary" variant="body2">
          Please enter each required step on a separate line. Do not add empty lines.
        </Typography>
      </Stack>
    </form>
  );
}