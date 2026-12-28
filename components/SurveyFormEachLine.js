"use client";

import { useEffect, useRef, useState } from "react";
import IconButton from "@mui/material/IconButton";
import FormControlLabel from "@mui/material/FormControlLabel"; 
import Switch from "@mui/material/Switch";
import CardHeader from "@mui/material/CardHeader";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography"; 
import FormGroup from "@mui/material/FormGroup";
import Stack from "@mui/material/Stack";
import FormControl from "@mui/material/FormControl";
import TextField from "@mui/material/TextField";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import CardActions from "@mui/material/CardActions";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import FlagIcon from "@mui/icons-material/Flag";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import PhotoCameraIcon from "@mui/icons-material/PhotoCamera";
import PhotoMarkup from "@/components/PhotoMarkup";
import { resizeToJpeg } from "@/lib/nameplateImage";
import { recognizeNameplate, warmOcrAssets } from "@/lib/nameplateOcr";
import { saveSurveyLinePhoto } from "@/lib/surveyPhotoQueue";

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
  const [PhotoNotess, ShowPhotoNotess] = useState(false);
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

  const ProcessTitleBox = (selection) => {
    let FormLines = props.FormLines;
    FormLines[props.index].field1 = selection;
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

  const ProcessShareBox = (index, selection) => {
    let FormLines = props.FormLines;
    FormLines[index].ShareBox = selection;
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
      // const readwords = await recognizeNameplate(edited);
      // console.log("Read words", readwords);
      const words = "";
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
      // const notesMessage = words
      //   ? "Text from the picture was added to photo notes."
      //   : "No words found in this picture.";
      // setPhotoMessage(queueMessage || notesMessage);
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

  return (
    <div key={`ppage${props.index}`}>
      <Card
        sx={{ mt: 1, border: 1 }}
        key={`ssss${props.index}`}
      >

<CardHeader
          title={
            <Stack direction={{ xs: "row" }}>
                    {props.FormLine.SelectionMade &&
                    props.FormLine.SelectionMade ? (
                      <IconButton aria-label="Open">
                        <CheckCircleIcon color="error" />
                      </IconButton>
                    ) : null}
                  {props.FormLine.field1 !== "" && props.FormLine.field1 !== null ? (
                    <Typography
                      variant="h5"
                      component="div"
                      sx={{ mt: 1, mb: 1 }}
                    >
                      {props.FormLine.field1}
                    </Typography>
) : (<LineTextField
                      label="Title"
                      name="Title"
                      value={props.FormLine.field1 || ""}
                      onCommit={ProcessTitleBox} />
                      )}
                  </Stack>
          }
          subheader={`Item # ${props.index + 1}`}
          action={props.ShareBox && (
              
            
<FormGroup>
  <FormControlLabel control={<Switch  
             // defaultChecked 
              checked={props.FormLine.ShareBox || false}
              onChange={(e) => ProcessShareBox(props.index, e.target.checked)}
              size="small" />} label="Share" />
  
</FormGroup>


            )}
            
        />

        <CardContent>
          <Grid
            container
            spacing={2}
          >
            
            <Grid size={12}>
              <FormControl>
                <RadioGroup
                  row
                  aria-labelledby="demo-row-radio-buttons-group-label"
                  value={
                    props.FormLine.CheckValue == null
                      ? ""
                      : String(props.FormLine.CheckValue)
                  }
                  name={`row-radio-buttons-group-${props.index}`}
                  onChange={(ee) => ProcessRadio(ee.target.value)}
                >
                  {(props.FormLine.Options || []).map((each, ind) => (
                    <FormControlLabel
                      value={String(ind)}
                      control={
                        <Radio key={`${each.key || each.label}${ind}m`} />
                      }
                      key={`${each.key || each.label}${ind}mm`}
                      label={each.label}
                    />
                  ))}
                </RadioGroup>
              </FormControl>
            </Grid>
            <Grid size={12}>
              <LineTextField
                label="Notes"
                name="Notes"
                value={props.FormLines?.[props.index]?.VariableInput || ""}
                onCommit={ProcessText}
              />
            </Grid>
            {/* <Grid size={12}>
              <FormControlLabel
                control={
                  <IconButton
                    onClick={() => ShowPhotoNotess(!PhotoNotess)}
                    disabled={!props.FormLines?.[props.index]?.PhotoNotes}
                    aria-label="Show Text on Picture"
                  >
                    <PhotoCameraIcon />
                  </IconButton>
                }
                label="Show Text on Picture"
              />
              {PhotoNotess ? (
                <Card sx={{ m: 1, border: 1 }}>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ m: 1 }}
                  >
                    {props.FormLines?.[props.index]?.PhotoNotes || ""}
                  </Typography>
                </Card>
              ) : null}
              
            </Grid> */}
          </Grid>

          <CardActions>
            <Stack direction={{ xs: "column" }}>
              {/* {props.FormLine.SelectionMade && props.FormLine.SelectionMade ? (
              <IconButton aria-label="Open">
                <CheckCircleIcon color="error" />
              </IconButton>
            ) : null} */}

              <FormControlLabel
                control={
                  <IconButton
                    onClick={() => ProcessFlag(!Flag)}
                    color={Flag ? "error" : "default"}
                    aria-label="flag"
                  >
                    <FlagIcon />
                  </IconButton>
                }
                label={Flag ? "Remove Flag" : "Add Flag"}
              />

              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                hidden
                onChange={onPickPhoto}
              />
              <FormControlLabel
                control={
                  <IconButton
                    onClick={AddMessage}
                    disabled={readingPhoto || Boolean(markupImage)}
                    aria-label="Take picture"
                  >
                    <PhotoCameraIcon />
                  </IconButton>
                }
                label={readingPhoto ? " Reading…" : " Pictures"}
              />

              {photoMessage ? (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mt: 1 }}
                >
                  {photoMessage}
                </Typography>
              ) : null}
            </Stack>
          </CardActions>
          <Grid
            container
            spacing={2}
          >
            {props.FormLine.Documents && props.FormLine.Documents.length > 0 ? (
              <>
                <Grid size={12}>
                  <Typography color="error">Documents:</Typography>
                </Grid>
                <Grid size={12}>
                  <Grid
                    container
                    spacing={2}
                  >
                    {props.FormLine.Documents.map((each, indd) => (
                      <Grid
                        container
                        spacing={2}
                        key={indd + "imgtype"}
                        size={12}
                      >
                        <Grid size={12}>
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
                <Grid size={12}>
                  <Typography color="error">Pictures:</Typography>
                </Grid>
                <Grid size={12}>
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

      <PhotoMarkup
        image={markupImage}
        open={Boolean(markupImage)}
        onDone={(blob) => finishMarkup(blob)}
        onCancel={() => finishMarkup(null)}
      />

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
