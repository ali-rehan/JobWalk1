"use client";

import { useEffect, useRef, useState } from "react";
import IconButton from "@mui/material/IconButton";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import CardHeader from "@mui/material/CardHeader";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import FlagIcon from "@mui/icons-material/Flag";
import { resizeToJpeg } from "@/lib/nameplateImage";
import { recognizeNameplate, warmOcrAssets } from "@/lib/nameplateOcr";
import { saveSurveyLinePhoto } from "@/lib/surveyPhotoQueue";
import CheckBoxIcon from "@mui/icons-material/CheckBox";
import CheckBoxOutlineBlankIcon from "@mui/icons-material/CheckBoxOutlineBlank";
import ToggleOffIcon from '@mui/icons-material/ToggleOff';

function LineTextField({
  label,
  name,
  value,
  onDraft,
  onCommit,
  sx,
  disabled,
}) {
  const [draft, setDraft] = useState(value || "");
  const focused = useRef(false);
  const draftRef = useRef(value || "");

  useEffect(() => {
    const next = value || "";
    if (focused.current && next === draftRef.current) return;
    if (
      focused.current &&
      draftRef.current &&
      !next.startsWith(draftRef.current)
    )
      return;
    draftRef.current = next;
    setDraft(next);
  }, [value]);

  return (
    <TextField
      label={label}
      name={name}
      value={draft}
      fullWidth
      disabled={disabled}
      multiline
      rows={2}
      variant="outlined"
      sx={sx}
      onFocus={() => {
        focused.current = true;
      }}
      onChange={(event) => {
        draftRef.current = event.target.value;
        setDraft(event.target.value);
        onDraft?.(event.target.value);
      }}
      onBlur={() => {
        focused.current = false;
        onCommit(draftRef.current);
      }}
    />
  );
}

export default function InteractiveList(props) {
  const [Flag, SetFlag] = useState(false);
  const [DeawerOpen, SetDeawerOpen] = useState(false);
  const [NewLine, SetNewLine] = useState("");
  const photoInputRef = useRef(null);
  const markupResolveRef = useRef(null);
  const [readingPhoto, setReadingPhoto] = useState(false);
  const [markupImage, setMarkupImage] = useState(null);
  const [photoMessage, setPhotoMessage] = useState("");
  const photoNotesDraftRef = useRef(
    props.FormLines?.[props.index]?.PhotoNotes || "",
  );

  const [open, setOpen] = useState(false);
  const [imageshow, Setimageshow] = useState(false);
  const [Videoshow, SetVideoshow] = useState(false);
  const [DisplayVideo, SetDisplayVideo] = useState(false);

  const initialState = {
    CheckSelects: [],
  };

  const [state, setState] = useState(initialState);

  useEffect(() => {
    if (props.NewOptions) {
      setState((prevState) => ({
        ...prevState,
        CheckSelects: props.NewOptions,
      }));
    }
  }, []);

  useEffect(() => {
    warmOcrAssets().catch(() => {});
  }, []);

  const SavetoState = (FormLines) => {
    console.log("SafetyFormsEachLine.item", FormLines);
    props.NewFormLines(FormLines);
  };

  const ProcessRadio = (FindIndexx) => {
    let FormLines = props.FormLines; //
    FormLines[props.index].CheckValue = String(FindIndexx);
    FormLines[props.index].SelectionMade = true;
    if (props.AddNewLine && NewLine !== "") {
      FormLines[props.index].field1 = NewLine;
    }

    let NewOptions = [];
    let Optoon = {};
    let newArr = FormLines[props.index].Options;
    newArr.map((each, ind) => {
      if (ind == FindIndexx) {
        console.log("CreateReportEach.3.yes", FindIndexx, ind);
        //  FormLines[props.index].CheckValue = each.value;
        Optoon = {
          ...each,
          Checked: true,
        };
      } else {
        console.log("CreateReportEach.3.no", FindIndexx, ind);
        Optoon = {
          ...each,
          Checked: false,
        };
      }
      NewOptions.push(Optoon);
    });

    FormLines[props.index].Options = NewOptions;

    console.log("CreateReportEach.2.UpdateItem", FindIndexx, FormLines);

    props.NewFormLines(FormLines);
  };

  const ProcessText = (selection) => {
    let FormLines = props.FormLines;
    FormLines[props.index].VariableInput = selection;
    FormLines[props.index].Notes = selection;
    if (props.AddNewLine && NewLine !== "") {
      FormLines[props.index].field1 = NewLine;
    }
    FormLines[props.index].SelectionMade = true;
    console.log("CreateReportEach.2.UpdateItem", FormLines);

    props.NewFormLines(FormLines);
  };

  const ProcessImages = (selection) => {
    let FormLines = props.FormLines;
    let NewList = {
      ...FormLines[props.index],
      ...selection,
    };
    FormLines[props.index] = NewList;
    // FormLines[props.index][cat] = selection;
    // FormLines[props.index].Notes = selection;
    // if (props.AddNewLine && NewLine !== "") {
    //   FormLines[props.index].field1 = NewLine;
    // }
    FormLines[props.index].SelectionMade = true;
    console.log("CreateReportEach.2.selection", selection);

    props.NewFormLines(FormLines);
  };

  // const ProcessCheck = (selection, indd) => {
  //   let FormLines = props.FormLines;
  //   FormLines[props.index].Options[indd].Checked = selection;
  //   if (props.AddNewLine && NewLine !== "") {
  //     FormLines[props.index].field1 = NewLine;
  //   }
  //   FormLines[props.index].SelectionMade = true;
  //   props.NewFormLines(FormLines);

  //   console.log("CreateReportEach.2.UpdateItem", FormLines);
  // };

  //

  // const ProcessInput = (selection, indd) => {
  //   let FormLines = props.FormLines;
  //   FormLines[props.index].Options[indd].VariableInput = selection;
  //   if (props.AddNewLine && NewLine !== "") {
  //     FormLines[props.index].field1 = NewLine;
  //   }
  //   FormLines[props.index].SelectionMade = true;
  //   props.NewFormLines(FormLines);

  //   console.log("CreateReportEach.2.UpdateItem", FormLines);
  // };

  const SelectPick = (selection) => {
    let FormLines = props.FormLines;
    FormLines[props.index].PickSelected = selection;
    // FormLines[props.index].Notes = selection;
    // if (props.AddNewLine && NewLine !== "") {
    //   FormLines[props.index].field1 = NewLine;
    // }
    //FormLines[props.index].SelectionMade = true;
    console.log("CreateReportEach.2.UpdateItem", FormLines);

    props.NewFormLines(FormLines);
  };

  const ProcessFlag = (fff) => {
    SetFlag(fff);
    let FormLines = props.FormLines;
    FormLines[props.index].Flag = fff;

    if (props.AddNewLine && NewLine !== "") {
      FormLines[props.index].field1 = NewLine;
    }

    props.NewFormLines(FormLines);
    // props.LineFlag(fff);
  };

  function editPhoto(blob) {
    return new Promise((resolve) => {
      if (markupResolveRef.current) markupResolveRef.current(null);
      markupResolveRef.current = resolve;
      setMarkupImage(blob);
    });
  }

  function finishMarkup(blob) {
    const resolve = markupResolveRef.current;
    markupResolveRef.current = null;
    setMarkupImage(null);
    resolve?.(blob);
  }

  async function onPickPhoto(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setPhotoMessage("");
    try {
      const jpeg = await resizeToJpeg(file);
      const edited = await editPhoto(jpeg);
      if (!edited) return;
      setReadingPhoto(true);
      const words = await recognizeNameplate(edited);
      const current = props.FormLines?.[props.index] || props.FormLine || {};
      const existing = String(photoNotesDraftRef.current || "").trim();
      const nextText = [existing, words].filter(Boolean).join("\n");
      const photos = Array.isArray(current.PhotoService)
        ? current.PhotoService
        : [];
      const { photo, message: queueMessage } = await saveSurveyLinePhoto({
        projectNumber: props.projectNumber,
        surveyId: props.surveyId,
        lineIndex: props.index,
        blob: edited,
      });
      ProcessImages({
        PhotoService: [...photos, photo],
        PhotoNotes: nextText,
      });
      photoNotesDraftRef.current = nextText;
      const notesMessage = words
        ? "Text from the picture was added to photo notes."
        : "No words found in this picture.";
      setPhotoMessage(queueMessage || notesMessage);
    } catch (error) {
      setPhotoMessage(
        error.message || "Could not read the words in this picture.",
      );
    } finally {
      setReadingPhoto(false);
    }
  }

  const ProcessPhotoNotes = (selection) => {
    const FormLines = props.FormLines;
    FormLines[props.index].PhotoNotes = selection;
    props.NewFormLines(FormLines);
  };

  const AddMessage = () => {
    photoInputRef.current?.click();
  };

  const CloseDrawer = () => {
    SetDeawerOpen(false);
  };

  const ShowImage = (image, MediaContentType = "") => {
    // console.log("ShowScopeofworkLines.image", image)

    if (MediaContentType && MediaContentType.includes("video")) {
      SetDisplayVideo(true);
      SetVideoshow(image);
    } else {
      SetDisplayVideo(false);
      Setimageshow(image);
    }

    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
  };

  // const SaveImage = (name, e) => {
  //   console.log("CreateReportEach.2", name, e);

  //   setState((prevState) => ({
  //     ...prevState,
  //     [name]: e,
  //   }));
  // }; 

  console.log("DisplaySurveyfor.props", props);

  return (
    <div key={`ppage${props.index}`}>
      <Card
        sx={{ mt: 1, border: 1 }}
        key={`ssss${props.index}`}
      >
        <CardHeader
          title={props.FormLine.field1}
          subheader={`Item # ${props.index + 1}`}
          action={
            <>            
            
            {props.FormLine.Flag && (
              <IconButton aria-label="settings">
                <FlagIcon color="error" />
              </IconButton>
            )}
            </>
          }
        />
        <CardContent>
          <Grid
            container
            spacing={2}
          >
            {props.FormLine.Options && props.FormLine.Options.length > 0 ? (
              <Grid
                size={12}
                item
              >
                <Stack
                  direction="row"
                  spacing={2}
                >
                  {props.FormLine.Options.map((each, indd) => {
                    if (each.Checked) {
                      return (
                        <Stack key={indd + "checkbox"} direction={"row"}>
                          <CheckBoxIcon /> <Typography>{each.label}</Typography>
                        </Stack>
                      );
                    } else {
                      return (
                        <Stack key={indd + "checkbox"} direction={"row"}>
                          <CheckBoxOutlineBlankIcon />{" "}
                          <Typography>{each.label}</Typography>
                        </Stack>
                      );
                    }
                  })}
                </Stack>
              </Grid>
            ) : null}

            {props.FormLine.Notes && props.FormLine.Notes !== "" ? (
              <Grid
                size={12}
                item
              >
                <Typography color="error">Notes:</Typography>
                <Typography>{props.FormLine.Notes}</Typography>
              </Grid>
            ) : null}

            {props.FormLine.Documents && props.FormLine.Documents.length > 0 ? (
              <>
                <Grid
                  size={12}
                  item
                >
                  <Typography color="error">Documents:</Typography>
                </Grid>
                <Grid
                  size={12}
                  item
                >
                  <Grid
                    container
                    spacing={2}
                  >
                    {props.FormLine.Documents.map((each, indd) => (
                      <Grid
                        container
                        spacing={2}
                        key={indd + "imgtype"}
                      >
                        <Grid item>
                          <Typography>
                            <a
                              href={each.ImageFullPath}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {each.name}
                            </a>
                          </Typography>
                        </Grid>
                      </Grid>
                    ))}
                  </Grid>
                </Grid>
              </>
            ) : null}

            {props.FormLine.PhotoService &&
            props.FormLine.PhotoService.length > 0 ? (
              <>
                <Grid
                  size={12}
                  item
                >
                  <Typography color="error">Pictures:</Typography>
                </Grid>
                <Grid
                  size={12}
                  item
                >
                  <Grid
                    container
                    justifyContent="flex-start"
                    spacing={2}
                  >
                    {props.FormLine.PhotoService.map((post, index) => (
                      <Grid key={"grdd" + index}>
                        <Grid
                          container
                          justifyContent="center"
                          spacing={1}
                        >
                          <Grid>
                            <IconButton
                              edge="end"
                              aria-label="Show Image"
                              onClick={() =>
                                ShowImage(
                                  post.ImageFullPath,
                                  post.MediaContentType,
                                )
                              }
                            >
                              <img
                                key={"img" + index}
                                style={{
                                  maxWidth: "250px",
                                  maxHeight: "100%",
                                  objectFit: "contain",
                                  borderRadius: 10,
                                }}
                                // width="150"
                                alt="complex"
                                src={post.ImageFullPath}
                              />
                            </IconButton>
                          </Grid>
                        </Grid>
                      </Grid>
                    ))}
                  </Grid>
                </Grid>
              </>
            ) : null}
          </Grid>
        </CardContent>
      </Card>

      <Dialog
        open={open}
        onClose={handleClose}
        fullWidth
        maxWidth="md"
      >
        <DialogContent>
          {DisplayVideo ? (
            <video
              src={Videoshow}
              controls
              style={{ width: "100%" }}
            />
          ) : (
            <img
              src={imageshow}
              alt=""
              style={{ width: "100%", height: "auto" }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
