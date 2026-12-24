import React, { useState, useEffect } from 'react';
import {
    TextField,
    Box,
    Button,
    Grid,
    Backdrop,
    CircularProgress,
    Stack,
    Card,
    CardContent,
    Step, StepLabel, StepContent, Stepper,
    IconButton, Avatar, CardHeader, Paper, Snackbar,
    FormControl, InputLabel, Select, OutlinedInput, Chip, MenuItem,
    Typography,
} from '@mui/material';
import {    
    NewPageId,
    FindCategoryIcon
} from '../utils/CommonGraphql';
import DrawerShow from '../utils/DrawerModule';
import QRCodeCompanyAdd from '../components/QRCodeCompanyAdd';


function formatPhoneNumber(phoneNumberString) {
    var cleaned = ('' + phoneNumberString).replace(/\D/g, '');
    var match = cleaned.match(/^(1|)?(\d{3})(\d{3})(\d{4})$/);
    if (match) {
        var intlCode = (match[1] ? '+1 ' : '');
        return [intlCode, '(', match[2], ') ', match[3], '-', match[4]].join('');
    }
    return null;
}

export default function SimpleCard(props) {
    const [DeawerOpen, SetDeawerOpen] = React.useState(false);
    const [loading, SetLoading] = useState(false);
    const [open, setOpen] = React.useState(false);

    const initialState = {
        Description: "Please use the QR code or the website address to sign up your company in the system",
        Title: "Add Your Company",        
    }
    const [state, setState] = useState(initialState);


    useEffect(() => {
        console.log("ContractorAddPrintHandout.props", props)

        let Description = "Please use the QR code or the website address to sign up your company in the system. ";
        let Title = "Add Your Company"

        if (props.Category === "Person") {
            Description = `The following QR code can be used to sign up ${props.Activefield1} personnel in to the system. `;
            Title = `Add ${props.Activefield1} Personnel`
        }

        if (props.SMSList && props.SMSList.length > 0) {
            Description += "Use Text/SMS Number(s): "
            props.SMSList.map(each => {
                Description += formatPhoneNumber(each) + ", ";
            });
        }

        if (props.Category === "QRCheckIn") {
            Description = `Please use following QR code to access the system `;
            Title = `QR Code`
        }

        //ProjectQR
        if (props.Category === "ProjectQR") {
            Description = `Please use following QR code to access the system `;
            Title = props.ProjectName ? props.ProjectName : "Project QR Code"
        }

        if (props.Title && props.Title !== "") {
            Title = props.Title
        }

            setState(prevState => ({
                ...prevState,
                Description: Description,
                Title: Title,
            }))
    

    }, [props.Category])



    const SavetoState = (item, name) => {

        setState({
            ...state,
            [name]: item,
        });
    };

   
    const SnackbarhandleClose = () => {
        setState((prevState) => ({
            ...prevState,
            AlartMessage: "",
            Snackbaropen: false
        }))
    };

   
    const PrintPreview = () => {

        let Goforward = true;
        let AlartMessage = "";
        let Snackbaropen = false;

        if (state.Title === "") {
            Goforward = false;
            AlartMessage = "Please enter Title";
            Snackbaropen = true;
        }

        if (Goforward) {

        setState(prevState => ({
            ...prevState,
            DetailComponent: "CreateCustomerReportPrint",
            DrawerTitle: "Print Preview",
        }))

        SetDeawerOpen(true)

    } else {

        SetLoading(false);

    setState((prevState) => ({
        ...prevState,
        AlartMessage: AlartMessage,
        Snackbaropen: Snackbaropen
    }))
}
    }
       
    const CloseDrawer = () => {
        console.log("SRDetails.CloseDrawer")
        SetDeawerOpen(false)
    }

    console.log("ContractorAddPersonSetup.state", state)
    console.log("ContractorAddPersonSetup.props", props)

    return (
        <div >


            <Grid container
                spacing={1}
                direction="row"
                justifyContent="center"
                alignItems="stretch"
            >


                <Grid item xs={12}>
                    <Typography >
                    Please edit the instructions for the handout
                    </Typography>
                </Grid>

                <Grid item xs={12}>                    

                    <Box sx={{ m: 2 }}>
                        <Stack
                            direction={{ xs: 'column' }}
                            spacing={2}
                        >
                            <Button
                                variant="contained"
                                color="primary"
                                onClick={() => PrintPreview()}
                            //  className={classes.button}
                            >
                                Print Preview
                            </Button>

                        </Stack>
                    </Box>

                </Grid>

                <Grid item xs={12}>
                    <TextField
                        value={state.Title}
                        disabled={props.disabled}
                        label="Title"
                        fullWidth
                        onChange={(e) => SavetoState(e.target.value, "Title")}
                        variant="outlined"
                    />
                </Grid>
                <Grid item xs={12}>
                    <TextField
                        value={state.Description}
                        disabled={props.disabled}
                        label="Description"
                        multiline
                        rows={2}
                        fullWidth
                        onChange={(e) => SavetoState(e.target.value, "Description")}
                        variant="outlined"
                    />
                </Grid>
                
                <Grid item xs={12}>
                    <QRCodeCompanyAdd
                        CompanyLink={props.CompanyLink}
                    />
                </Grid>
                                   

                <Grid item xs={12}>

                    <Box sx={{ m: 2 }}>
                        <Stack
                            direction={{ xs: 'column' }}
                            spacing={2}
                        >
                            <Button
                                variant="contained"
                                color="primary"
                                onClick={() => PrintPreview()}
                            //  className={classes.button}
                            >
                                Print Preview
                            </Button>

                        </Stack>
                    </Box>

                </Grid>

            </Grid>


            {/* <Backdrop open={loading}>
                <CircularProgress color="inherit" />
            </Backdrop>

            <Snackbar
                anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
                open={state.Snackbaropen}
                onClose={SnackbarhandleClose}
                message={state.AlartMessage}
                key="w87482ows"
            />

          

            <DrawerShow
                LoadComponenet="ContractorAddPrintPreview"
                CloseDrawer={() => CloseDrawer()}
                DrawerTitle={props.DrawerTitle}
                //LoadComponenet="ItemAddPage"
                propss={{
                    CloseDrawer: () => CloseDrawer(),
                    CompanyLink: props.CompanyLink,
                    Title: state.Title,
                    Description: state.Description,
                    SMSList: props.SMSList,
                    Category: props.Category,
                    key: NewPageId("srdet"),
                    id: NewPageId("srdetil"),
                }}
                DrawerStatus={DeawerOpen}
                // CloseDrawer={(e) => SetDeawerOpen(false)}
                OpenDrawer={(e) => SetDeawerOpen(false)}
                anchor="left"
            /> */}


        </div >
    );
}
