"use client";

import Alert from "@mui/material/Alert";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { NewPageId } from "@/lib/utils";

export default function NewTemplateForm({ formError, name, setName, information, setInformation, onSave }) {
  const eachline = (multiLineString) => {
    const linesArray = multiLineString.split(/\r?\n/);
    return linesArray;
  };

  const CreateLines = (details) => {
    const Lines = eachline(details);
    const NewLines = Lines.map((each, ind) => ({
      field1: each.trim(),
      Documents: [],
      PhotoService: [],
      VariableInput: "",
      Options: [
        {
          value: "Include",
          label: "Include",
        },
        {
          value: "Exclude",
          label: "Exclude",
        },
        {
          value: "N/A",
          label: "N/A",
        },
      ],
      SearchWords: "-",
      key: `Survey::${NewPageId("Survey")}::${ind}`,
    }));

    return {
      name,
      information: details,
      Lines: NewLines,
    };
  };

  function handleSubmit(event) {
    event.preventDefault();
    onSave(CreateLines(information));
  }

  return (
    <form id="new-template-form" onSubmit={handleSubmit}>
      <Stack spacing={2}>
        {formError ? <Alert severity="error">{formError}</Alert> : null}
        <TextField label="Template name" value={name} onChange={(event) => setName(event.target.value)} required />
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
